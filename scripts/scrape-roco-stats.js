/**
 * 从资料卡图片中提取宠物种族值（精力 / 物攻 / 物防 / 魔攻 / 魔防 / 速度）
 *
 * 资料卡有两种版式：
 * 1. 老版纯文字：`精力 攻击 防御 魔攻 魔抗 速度` + 下一行六个数字
 * 2. 新版色块表格：六个彩色表头格 + 下一行数字格（不同年代卡片配色不同，但列位置一致）
 * 版式的属性顺序可能不同，因此先识别表头顺序，再按顺序映射数字。
 *
 * 用法：node scripts/scrape-roco-stats.js [卡片文件名...]
 * 输出：临时结果 / src/data/rocoPetStats.ts
 */
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { createWorker } = require('tesseract.js');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const CARDS_DIR = path.join(ROOT, 'public', 'roco-cards');

// 人工核对过的特殊卡片（OCR 对表头排版异常/被插画干扰时的兜底）
const CARD_STATS_OVERRIDES = {
  // 精力 100 物攻 100 物防 100 速度 100 魔攻 50 魔防 100
  '974472ef2cf2.webp': {
    order: ['hp', 'atk', 'def', 'speed', 'spAtk', 'spDef'],
    values: [100, 100, 100, 100, 50, 100],
  },
};

const STAT_LABELS = [
  ['精力', 'hp'],
  ['物攻', 'atk'],
  ['攻击', 'atk'],
  ['物防', 'def'],
  ['防御', 'def'],
  ['魔攻', 'spAtk'],
  ['魔防', 'spDef'],
  ['魔抗', 'spDef'],
  ['速度', 'speed'],
];

const ATTACK_LIKE = ['攻', '改', '政', '玫', '放', '故', '收', '敏', '敬', '致', '效'];
const DEFENSE_LIKE = ['防', '抗', '搞', '扩', '康', '杭', '航', '方', '妨', '肪', '访'];
const HP_LIKE = ['精', '稍', '靖', '请', '清', '情', '晴', '静'];

/** 容错解析表头顺序（兼容 OCR 对 攻/防/抗 等字的误识别） */
function parseLabelOrder(text) {
  const s = text.replace(/\s+/g, '').replace(/[^\u4e00-\u9fa5]/g, '');
  const seq = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    const next = s[i + 1] || '';
    if (HP_LIKE.includes(ch) && (next === '力' || next === '刀' || next === '历')) {
      seq.push('hp');
      i += 2;
      continue;
    }
    if (ch === '物') {
      seq.push(DEFENSE_LIKE.includes(next) ? 'def' : 'atk');
      i += 2;
      continue;
    }
    if (ch === '攻') {
      seq.push('atk');
      i += 2;
      continue;
    }
    if (ch === '防') {
      seq.push('def');
      i += 2;
      continue;
    }
    if (ch === '魔') {
      if (DEFENSE_LIKE.includes(next)) seq.push('spDef');
      else seq.push('spAtk');
      i += 2;
      continue;
    }
    if (ch === '速') {
      seq.push('speed');
      i += 2;
      continue;
    }
    i++;
  }
  return seq;
}

function isValidOrder(order) {
  // 所有资料卡表头第一项均为“精力”
  return order.length === 6 && new Set(order).size === 6 && order[0] === 'hp';
}

async function ocrImage(worker, buffer) {
  const { data } = await worker.recognize(buffer);
  return { text: data.text.trim(), confidence: Math.round(data.confidence) };
}

async function scoreOrderFromStrip(workers, imageBuf, box) {
  const { chi7, chi11 } = workers;
  const candidates = [];

  // 裁剪表头区域
  const crop = await sharp(imageBuf)
    .extract({ left: 0, top: Math.max(0, box.top), width: 470, height: Math.max(10, box.height) })
    .resize({ width: 470 * 3, height: Math.max(10, box.height) * 3, kernel: 'lanczos3' })
    .png()
    .toBuffer();
  const gray = await sharp(crop).grayscale().png().toBuffer();
  const norm = await sharp(crop).grayscale().normalise().png().toBuffer();

  const jobs = [
    { worker: chi7, buf: gray },
    { worker: chi7, buf: norm },
    { worker: chi11, buf: gray },
    { worker: chi11, buf: norm },
  ];
  for (const job of jobs) {
    try {
      const res = await ocrImage(job.worker, job.buf);
      const order = parseLabelOrder(res.text);
      candidates.push({ order, text: res.text, confidence: res.confidence });
    } catch {
      // ignore
    }
  }

  const valid = candidates.filter(c => isValidOrder(c.order));
  if (valid.length > 0) {
    valid.sort((a, b) => b.confidence - a.confidence);
    return valid[0];
  }
  return candidates.sort((a, b) => b.order.length - a.order.length)[0] || null;
}

/** 新版色块表格：在表头行附近根据高饱和色块定位六列 */
async function detectBoxLayout(resizedBuf, labelLine) {
  const meta = await sharp(resizedBuf).metadata();
  const w = 600;
  const bandTop = Math.max(0, Math.floor(labelLine.bbox.y0) - 8);
  const bandBottom = Math.min(meta.height - 1, Math.ceil(labelLine.bbox.y1) + 8);
  const bandHeight = bandBottom - bandTop + 1;
  if (bandHeight < 8) return null;

  const { data, info } = await sharp(resizedBuf)
    .extract({ left: 0, top: bandTop, width: 470, height: bandHeight })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const iw = info.width, ih = info.height, ch = info.channels;

  const saturationAt = (x, y) => {
    const i = (y * iw + x) * ch;
    const r = data[i], g = data[i + 1], b = data[i + 2];
    return Math.max(r, g, b) - Math.min(r, g, b);
  };

  const colSat = new Array(iw).fill(0);
  for (let y = 0; y < ih; y++) {
    for (let x = 0; x < iw; x++) {
      if (saturationAt(x, y) > 20) colSat[x]++;
    }
  }

  let segs = [], on = false, st = 0;
  for (let x = 0; x < iw; x++) {
    const ok = colSat[x] >= ih * 0.35;
    if (ok && !on) { st = x; on = true; }
    if (!ok && on) { on = false; segs.push([st, x - 1]); }
  }
  if (on) segs.push([st, iw - 1]);

  // 仅保留色块宽度的段（排除被插画粘连到边缘的长段）
  const good = segs.filter(([l, r]) => {
    const ww = r - l + 1;
    return ww >= 30 && ww <= 70;
  });

  if (good.length < 2) return null;
  good.sort((a, b) => a[0] - b[0]);

  const widths = good.map(([l, r]) => r - l + 1).sort((a, b) => a - b);
  const width = widths[Math.floor(widths.length / 2)];
  const diffs = [];
  for (let i = 1; i < good.length; i++) diffs.push(good[i][0] - good[i - 1][0]);
  diffs.sort((a, b) => a - b);
  const step = diffs[Math.floor(diffs.length / 2)];
  if (step - width < 3 || step - width > 14) return null;

  // 将检测到的色块对齐到 0..5 槽位，缺失的槽位按网格推算
  const cols = new Array(6).fill(null);
  for (const [l, r] of good) {
    const idx = Math.round((l - good[0][0]) / step);
    if (idx >= 0 && idx < 6 && cols[idx] === null) {
      cols[idx] = [l, r];
    }
  }
  const baseStart = good[0][0];
  for (let i = 0; i < 6; i++) {
    if (!cols[i]) {
      const left = baseStart + i * step;
      cols[i] = [left, left + width - 1];
    }
  }
  if (cols[5][1] > iw + 2) return null;

  // 至少 4 列有对应的检测段，才认为是色块表格
  const matched = cols.filter(([l, r]) => good.some(([gl, gr]) => Math.min(r, gr) - Math.max(l, gl) > width * 0.5)).length;
  if (matched < 4) return null;

  return {
    y0: labelLine.bbox.y0,
    y1: labelLine.bbox.y1,
    height: bandHeight,
    segs: cols,
  };
}

/** 逐字形切分识别数字（处理 Tesseract 对“115”等数字串丢失前导 1 的情况） */
async function recognizeDigitsByGlyphs(eng, resizedBuffer, x0, x1, top, height) {
  const width = x1 - x0 + 1;
  for (const threshold of [150, 170, 190, 130]) {
    const { data, info } = await sharp(resizedBuffer)
      .extract({ left: x0, top, width, height })
      .grayscale()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const w = info.width, h = info.height;
    const colCount = new Array(w).fill(0);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (data[y * w + x] < threshold) colCount[x]++;
      }
    }
    const segs = [];
    let on = false, st = 0, last = 0;
    for (let x = 0; x < w; x++) {
      if (colCount[x] >= 1) {
        if (!on) { st = x; on = true; }
        last = x;
      } else if (on && x - last > 1) {
        on = false;
        const segW = last - st + 1;
        if (segW >= 2) segs.push([st, last]);
      }
    }
    if (on) {
      const segW = last - st + 1;
      if (segW >= 2) segs.push([st, last]);
    }
    if (segs.length < 1 || segs.length > 3) continue;

    let digits = '';
    let ok = true;
    for (const [sa, sb] of segs) {
      const glyphW = sb - sa + 1;
      // 计算字形实际上下边界
      let gy0 = h, gy1 = -1;
      for (let y = 0; y < h; y++) {
        for (let x = sa; x <= sb; x++) {
          if (data[y * w + x] < threshold) {
            if (y < gy0) gy0 = y;
            if (y > gy1) gy1 = y;
          }
        }
      }
      if (gy1 < gy0) { ok = false; break; }
      const glyphH = gy1 - gy0 + 1;
      // 窄字形判定为 1（宽度明显小于高度）
      if (glyphW <= Math.max(2, Math.round(glyphH * 0.45))) {
        digits += '1';
        continue;
      }
      const left = Math.min(w - 1, Math.max(0, sa - 2));
      const right = Math.min(w - 1, sb + 2);
      const gw = right - left + 1;
      const topY = Math.max(0, gy0 - 2);
      const gh = Math.min(h - 1, gy1 + 2) - topY + 1;
      const glyphBuf = await sharp(resizedBuffer)
        .extract({ left: x0 + left, top: top + topY, width: gw, height: gh })
        .resize({ width: gw * 6, height: gh * 6, kernel: 'lanczos3' })
        .grayscale()
        .threshold(threshold)
        .extend({ top: 24, bottom: 24, left: 24, right: 24, background: '#ffffff' })
        .png()
        .toBuffer();
      const res = await ocrImage(eng, glyphBuf);
      const m = (res.text.match(/\d+/) || [])[0];
      if (m && m.length === 1) digits += m;
      else { ok = false; break; }
    }
    if (ok && digits.length >= 1 && digits.length <= 3) {
      const n = Number(digits);
      if (n >= 20 && n <= 300) return n;
    }
  }
  return null;
}

async function readValueCell(eng, resizedBuffer, x0, x1, top, height) {
  const width = x1 - x0 + 1;
  const candidates = [];
  for (let q = 0; q < 5; q++) {
    let img = sharp(resizedBuffer)
      .extract({ left: x0, top, width, height })
      .resize({ width: width * 4, height: height * 4, kernel: 'lanczos3' })
      .grayscale();
    if (q === 1) img = img.threshold(150);
    if (q === 2) img = img.threshold(180);
    if (q === 3) img = img.threshold(205);
    if (q === 4) img = img.normalise();
    const buf = await img.png().toBuffer();
    const res = await ocrImage(eng, buf);
    const digits = (res.text.match(/\d+/g) || []).join('');
    if (digits) {
      const n = Number(digits);
      if (digits.length <= 3 && n >= 20 && n <= 300 && res.confidence >= 20) {
        candidates.push({ value: n, confidence: res.confidence });
      }
    }
  }
  if (candidates.length > 0) {
    // 多数投票优先，其次置信度
    const counts = new Map();
    for (const c of candidates) counts.set(c.value, (counts.get(c.value) || 0) + 1);
    const best = [...counts.entries()]
      .sort((a, b) => (b[1] - a[1]) || b[0].confidence - a[0].confidence)[0];
    return best[0];
  }
  return recognizeDigitsByGlyphs(eng, resizedBuffer, x0, x1, top, height);
}

async function extractValuesFromLine(eng, resizedBuffer, top, height, width = 470) {
  const candidates = [];
  for (let q = 0; q < 5; q++) {
    let img = sharp(resizedBuffer)
      .extract({ left: 0, top, width, height })
      .resize({ width: width * 4, height: height * 4, kernel: 'lanczos3' })
      .grayscale();
    if (q === 1) img = img.threshold(150);
    if (q === 2) img = img.threshold(180);
    if (q === 3) img = img.threshold(205);
    if (q === 4) img = img.normalise();
    const buf = await img.png().toBuffer();
    const res = await ocrImage(eng, buf);
    const nums = (res.text.match(/\d+/g) || []).map(Number).filter(n => n >= 20 && n <= 300);
    if (nums.length === 6) {
      candidates.push({ nums, confidence: res.confidence });
    }
  }
  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.confidence - a.confidence);
  return candidates[0];
}

async function main() {
  const fileArgs = process.argv.slice(2);
  const allFiles = fileArgs.length > 0
    ? fileArgs.map(f => path.join(CARDS_DIR, f))
    : fs.readdirSync(CARDS_DIR).filter(f => /\.(webp|png|jpg|jpeg)$/i.test(f)).map(f => path.join(CARDS_DIR, f)).sort();

  console.log(`处理 ${allFiles.length} 张资料卡...`);
  const chi11 = await createWorker('chi_sim');
  await chi11.setParameters({ tessedit_pageseg_mode: '11' });
  const chi7 = await createWorker('chi_sim');
  await chi7.setParameters({ tessedit_pageseg_mode: '7' });
  const eng = await createWorker('eng');
  await eng.setParameters({ tessedit_char_whitelist: '0123456789 ' });
  const workers = { chi11, chi7 };

  const results = [];
  const failures = [];
  const t0 = Date.now();

  for (let idx = 0; idx < allFiles.length; idx++) {
    const filePath = allFiles[idx];
    const file = path.basename(filePath);
    try {
      if (CARD_STATS_OVERRIDES[file]) {
        const { order, values } = CARD_STATS_OVERRIDES[file];
        const stats = {};
        order.forEach((key, i) => { stats[key] = values[i]; });
        results.push({ file, order, values, stats, source: 'override', box: false, labelY: 0 });
        continue;
      }
      const resizedBuffer = await sharp(filePath).resize({ width: 600 }).png().toBuffer();
      const meta = await sharp(resizedBuffer).metadata();
      const topH = Math.min(750, meta.height);

      // 1) 稀疏文本 OCR 定位表头行
      const topBuf = await sharp(resizedBuffer).extract({ left: 0, top: 0, width: 600, height: topH }).png().toBuffer();
      const { data } = await chi11.recognize(topBuf, {}, { blocks: true });
      const lines = [];
      for (const b of data.blocks || []) {
        for (const p of b.paragraphs || []) {
          for (const l of p.lines || []) {
            lines.push({ text: (l.text || '').trim(), bbox: l.bbox });
          }
        }
      }

      // 表头行定位：优先选包含多个属性名的紧凑行（排除多行合并的大框）
      const compactLines = lines.filter(line =>
        line.bbox && line.bbox.y0 >= 100 && (line.bbox.y1 - line.bbox.y0) <= 40
      );
      const hpLines = compactLines.filter(line => /精力/.test(line.text));
      const nearHp = (line) => {
        const cy = (line.bbox.y0 + line.bbox.y1) / 2;
        return hpLines.some(h => Math.abs((h.bbox.y0 + h.bbox.y1) / 2 - cy) <= 8);
      };
      let labelLine = null;
      let bestScore = -Infinity;
      for (const line of compactLines) {
        const cy = (line.bbox.y0 + line.bbox.y1) / 2;
        const relatedHp = hpLines.filter(h => Math.abs((h.bbox.y0 + h.bbox.y1) / 2 - cy) <= 8);
        const combinedText = [line.text, ...relatedHp.map(h => h.text)].join(' ');
        const order = parseLabelOrder(combinedText);
        const uniqCount = new Set(order).size;
        if (uniqCount < 2) continue;
        const height = line.bbox.y1 - line.bbox.y0;
        const score =
          uniqCount * 10 +
          (/精力/.test(combinedText) ? 5 : 0) +
          (relatedHp.length > 0 ? 20 : 0) -
          height;
        if (score > bestScore || (score === bestScore && labelLine && line.bbox.y0 < labelLine.bbox.y0)) {
          bestScore = score;
          labelLine = line;
        }
      }
      if (!labelLine) {
        // 退而求其次：取最靠前的“精力”文字行（某些卡片表头被拆成多行）
        const sorted = [...hpLines].sort((a, b) => a.bbox.y0 - b.bbox.y0);
        if (sorted.length > 0) labelLine = sorted[0];
      }
      if (!labelLine) {
        failures.push({ file, reason: 'label line not found', lines: lines.filter(l => /\d/.test(l.text)).map(l => l.text.slice(0, 50)).slice(0, 5) });
        continue;
      }

      // 2) 检测是否为色块表格
      const box = await detectBoxLayout(resizedBuffer, labelLine);

      // 3) 识别表头顺序
      const labelBox = {
        top: Math.max(0, labelLine.bbox.y0 - 6),
        height: Math.max(30, (labelLine.bbox.y1 - labelLine.bbox.y0) + 10),
      };
      let orderInfo = await scoreOrderFromStrip(workers, resizedBuffer, labelBox);

      let order = orderInfo && orderInfo.order;
      if (!isValidOrder(order)) {
        // 退回到定位行文本
        const fallbackOrder = parseLabelOrder(labelLine.text);
        if (isValidOrder(fallbackOrder)) order = fallbackOrder;
      }
      if (!isValidOrder(order) && !box) {
        // 老版纯文字资料卡固定为“精力 攻击 防御 魔攻 魔抗 速度”
        order = ['hp', 'atk', 'def', 'spAtk', 'spDef', 'speed'];
      }
      if (!isValidOrder(order)) {
        failures.push({ file, reason: 'label order not recognized', labelText: orderInfo && orderInfo.text, labelLine: labelLine.text });
        continue;
      }

      // 4) 提取数值
      const top = box ? box.y1 + 2 : labelLine.bbox.y1 + 2;
      const height = 34;
      let values = null;
      let source = '';

      if (box) {
        const vals = [];
        for (const [x0, x1] of box.segs) {
          const v = await readValueCell(eng, resizedBuffer, x0, x1, top, height);
          vals.push(v);
        }
        if (vals.every(v => v !== null)) {
          values = vals;
          source = 'cells';
        }
      }

      if (!values) {
        const lineRes = await extractValuesFromLine(eng, resizedBuffer, top, height, box ? 460 : 350);
        if (lineRes) {
          values = lineRes.nums;
          source = 'line';
        }
      }

      if (!values) {
        // 回退：直接取稀疏 OCR 在数值行识别出的六个纯数字行（按 x 排序）
        const valueLines = lines
          .filter(line => {
            const t = line.text.trim();
            if (!/^\d{2,3}$/.test(t)) return false;
            const y = line.bbox.y0;
            return y >= labelLine.bbox.y1 && y <= labelLine.bbox.y1 + 45;
          })
          .sort((a, b) => a.bbox.x0 - b.bbox.x0);
        if (valueLines.length === 6) {
          values = valueLines.map(line => Number(line.text.trim()));
          source = 'psm11-lines';
        }
      }

      if (!values) {
        // 最后尝试把表头行当成文字行
        failures.push({
          file,
          reason: 'values OCR failed',
          order,
          labelLine: labelLine.text.slice(0, 40),
          debug: { labelY: [labelLine.bbox.y0, labelLine.bbox.y1], top, height, box: box ? { y0: box.y0, y1: box.y1, segs: box.segs } : null },
        });
        continue;
      }

      const stats = {};
      order.forEach((key, i) => { stats[key] = values[i]; });
      results.push({ file, order, values, stats, source, box: !!box, labelY: labelLine.bbox.y0 });
      if ((idx + 1) % 10 === 0) {
        console.log(`进度 ${idx + 1}/${allFiles.length}  用时 ${Math.round((Date.now() - t0) / 1000)}s  ok=${results.length} fail=${failures.length}`);
      }
    } catch (error) {
      failures.push({ file, reason: String(error && error.message || error) });
    }
  }

  await chi11.terminate();
  await chi7.terminate();
  await eng.terminate();

  const outPath = process.env.ROCO_STATS_OUT || path.join(process.env.TEMP || ROOT, 'roco_stats_raw.json');
  fs.writeFileSync(outPath, JSON.stringify({ results, failures }, null, 2));

  console.log('\n================ 结果 ================');
  console.log(`成功 ${results.length} / ${allFiles.length}，失败 ${failures.length}，用时 ${Math.round((Date.now() - t0) / 1000)}s`);
  if (failures.length) {
    console.log('失败：');
    failures.slice(0, 30).forEach(f => console.log(' -', f.file, f.reason, f.labelText || f.labelLine || ''));
  }
  console.log('输出：', outPath);
}

main().catch(error => { console.error(error); process.exit(1); });
