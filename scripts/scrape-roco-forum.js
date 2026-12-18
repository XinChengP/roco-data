/**
 * 抓取洛克王国官方论坛的宠物「资料卡」与「技能解析」，生成 src/data/rocoForumData.ts
 *
 * 数据来源：
 * - 导航帖：【天梯助手】天梯宠技能解析快捷导航 https://17roco.gamebbs.qq.com/forum.php?mod=viewthread&tid=159132
 * - 解析帖：【宠物测试】宠物技能&血脉效果解析 https://17roco.gamebbs.qq.com/forum.php?mod=viewthread&tid=152843
 * - 资料卡：导航帖里每个宠物对应的资料卡图片（dp.gtimg.cn），下载后转成 webp 存到 public/roco-cards
 *
 * 使用方法：node scripts/scrape-roco-forum.js [--skip-images]
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const sharp = require('sharp');

const INDEX_URL = 'https://17roco.gamebbs.qq.com/forum.php?mod=viewthread&tid=159132';
const ANALYSIS_TID = 152843;
const ANALYSIS_BASE = `https://17roco.gamebbs.qq.com/forum.php?mod=viewthread&tid=${ANALYSIS_TID}&extra=&page=`;
const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36';

const ROOT = path.join(__dirname, '..');
const ROCO_PETS_PATH = path.join(ROOT, 'src', 'data', 'rocoPets.ts');
const OUTPUT_PATH = path.join(ROOT, 'src', 'data', 'rocoForumData.ts');
const CARDS_DIR = path.join(ROOT, 'public', 'roco-cards');

const SKIP_IMAGES = process.argv.includes('--skip-images');

// 论坛名称与本地数据名称不一致时的映射
const NAME_ALIASES = {
  '倒牛奶柴可': '倒牛奶的柴可',
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchText(url, retries = 3) {
  let lastError;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT },
        redirect: 'follow',
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (error) {
      lastError = error;
      if (attempt < retries) await sleep(800 * attempt);
    }
  }
  throw new Error(`请求失败 ${url}: ${lastError && lastError.message}`);
}

async function fetchBuffer(url, retries = 3) {
  let lastError;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT },
        redirect: 'follow',
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (error) {
      lastError = error;
      if (attempt < retries) await sleep(800 * attempt);
    }
  }
  throw new Error(`下载失败 ${url}: ${lastError && lastError.message}`);
}

function decodeEntities(text) {
  return text
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));
}

/** 将解析帖正文 HTML 转成纯文本（保留换行与段落结构） */
function htmlToText(html) {
  let s = html;
  // 移除“本帖最后由 … 编辑”状态行
  s = s.replace(/<i class="pstatus">[\s\S]*?<\/i>/gi, '');
  s = s.replace(/<script[\s\S]*?<\/script>/gi, '');
  s = s.replace(/<style[\s\S]*?<\/style>/gi, '');
  // 图片（技能图标等）本身无文字信息，去掉标签
  s = s.replace(/<img\b[^>]*>/gi, '');
  // 结构标签转成换行
  s = s.replace(/<br\s*\/?>/gi, '\n');
  s = s.replace(/<\/(p|div|tr|table|h[1-6]|li|td|th)>/gi, '\n');
  // 去掉剩余标签
  s = s.replace(/<[^>]+>/g, '');
  s = decodeEntities(s);
  s = s
    .replace(/\r/g, '')
    .split('\n')
    .map((line) => line.replace(/[ \t\u00a0]+/g, ' ').trim())
    .join('\n');
  s = s.replace(/\n{3,}/g, '\n\n').trim();
  return s;
}

/** 从导航帖 HTML 解析所有宠物条目 */
function parseIndexEntries(html) {
  const blocks = [...html.matchAll(/<div align="center">([\s\S]*?)<\/div>/g)]
    .map((m) => m[1])
    .filter((b) => /<strong>/.test(b) && /解析<\/a>/.test(b));

  const entries = [];
  for (const block of blocks) {
    const strong = ((block.match(/<strong>([\s\S]*?)<\/strong>/) || [])[1] || '')
      .replace(/<[^>]+>/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    // 小字号别名，例如 /吉禄豪炎、/溯夜帕尔
    const aliases = [...block.matchAll(/<font size="2">([\s\S]*?)<\/font>/g)]
      .map((m) => m[1].replace(/<[^>]+>/g, '').trim());
    const cardMatch = block.match(/<a href="([^"]+)"[^>]*>资料<\/a>/);
    const card = cardMatch ? decodeEntities(cardMatch[1]) : undefined;
    const analysisMatch = block.match(/<a href="([^"]+)"[^>]*>解析<\/a>/);
    const analysisUrl = analysisMatch ? decodeEntities(analysisMatch[1]) : undefined;
    const pidMatch = analysisUrl && analysisUrl.match(/pid=(\d+)/);
    const analysisPostId = pidMatch ? Number(pidMatch[1]) : undefined;

    if (!strong || !analysisPostId) continue;

    const names = [strong, ...aliases]
      .flatMap((name) => name.split(/[\s\/／、]+/))
      .map((name) => name.trim())
      .filter(Boolean);

    entries.push({ names, card, analysisPostId });
  }
  return entries;
}

/** 从 10 页解析帖中提取 postId -> 正文纯文本 */
async function fetchAnalyses() {
  const analyses = new Map();
  for (let page = 1; page <= 10; page++) {
    const html = await fetchText(`${ANALYSIS_BASE}${page}`);
    const markers = [...html.matchAll(/<td class="t_f" id="postmessage_(\d+)">/g)];
    for (let i = 0; i < markers.length; i++) {
      const pid = markers[i][1];
      const start = markers[i].index + markers[i][0].length;
      const nextStart = i + 1 < markers.length ? markers[i + 1].index : html.length;
      let chunk = html.slice(start, nextStart);
      const commentIndex = chunk.indexOf(`<div id="comment_${pid}"`);
      if (commentIndex >= 0) chunk = chunk.slice(0, commentIndex);
      const text = htmlToText(chunk);
      if (text) analyses.set(Number(pid), text);
    }
    console.log(`解析帖第 ${page}/10 页：累计 ${analyses.size} 条`);
    await sleep(200);
  }
  return analyses;
}

/** 读取本地宠物数据（id + name） */
function loadLocalPets() {
  const src = fs.readFileSync(ROCO_PETS_PATH, 'utf-8');
  const pets = [...src.matchAll(/\{\s*id:\s*(\d+),\s*name:\s*"([^"]+)"/g)].map((m) => ({
    id: Number(m[1]),
    name: m[2],
  }));
  return pets;
}

async function downloadCardImage(cardUrl) {
  const hash = crypto.createHash('md5').update(cardUrl).digest('hex').slice(0, 12);
  const filename = `${hash}.webp`;
  const filepath = path.join(CARDS_DIR, filename);

  if (!SKIP_IMAGES && !fs.existsSync(filepath)) {
    if (!fs.existsSync(CARDS_DIR)) fs.mkdirSync(CARDS_DIR, { recursive: true });
    const buffer = await fetchBuffer(cardUrl);
    await sharp(buffer).webp({ quality: 80, effort: 6 }).toFile(filepath);
    console.log(`  资料卡已保存: ${filename} (${(fs.statSync(filepath).size / 1024).toFixed(0)} KB)`);
  }

  return `/roco-cards/${filename}`;
}

/** 简单并发池 */
async function mapWithConcurrency(items, concurrency, worker) {
  const results = new Array(items.length);
  let index = 0;
  async function run() {
    while (index < items.length) {
      const current = index++;
      results[current] = await worker(items[current], current);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, run));
  return results;
}

async function main() {
  console.log('拉取导航帖...');
  const indexHtml = await fetchText(INDEX_URL);
  const entries = parseIndexEntries(indexHtml);
  console.log(`解析到 ${entries.length} 个宠物条目`);

  console.log('拉取解析帖（共 10 页）...');
  const analyses = await fetchAnalyses();

  const pets = loadLocalPets();
  const petByName = new Map(pets.map((pet) => [pet.name, pet]));

  // petId -> { card, cardSource, analysisPostId }
  const petData = new Map();
  const unmatchedNames = new Set();

  for (const entry of entries) {
    const matchedIds = new Set();
    for (const rawName of entry.names) {
      const name = NAME_ALIASES[rawName] || rawName;
      const pet = petByName.get(name);
      if (pet) matchedIds.add(pet.id);
      else unmatchedNames.add(rawName);
    }
    if (matchedIds.size === 0) continue;

    for (const petId of matchedIds) {
      const existing = petData.get(petId) || {};
      if (!existing.analysisPostId) existing.analysisPostId = entry.analysisPostId;
      if (!existing.cardSource && entry.card) existing.cardSource = entry.card;
      existing.sectionNames = [...new Set([...(existing.sectionNames || []), ...entry.names])];
      petData.set(petId, existing);
    }
  }

  // 下载资料卡图片并转 webp（同一张卡按 URL hash 去重）
  const uniqueCardUrls = [...new Set([...petData.values()].map((item) => item.cardSource).filter(Boolean))];
  console.log(`需要处理 ${uniqueCardUrls.length} 张资料卡图片...`);
  const cardMap = new Map();
  if (!SKIP_IMAGES) {
    await mapWithConcurrency(uniqueCardUrls, 5, async (url) => {
      try {
        const localPath = await downloadCardImage(url);
        cardMap.set(url, localPath);
      } catch (error) {
        console.warn(`  资料卡下载失败 ${url}: ${error.message}`);
      }
    });
  }

  const sortedPetIds = [...petData.keys()].sort((a, b) => a - b);
  const petLinksLines = [];
  for (const petId of sortedPetIds) {
    const item = petData.get(petId);
    const parts = [];
    if (item.cardSource && cardMap.has(item.cardSource)) {
      parts.push(`card: ${JSON.stringify(cardMap.get(item.cardSource))}`);
      parts.push(`cardSource: ${JSON.stringify(item.cardSource)}`);
    } else if (item.cardSource) {
      parts.push(`cardSource: ${JSON.stringify(item.cardSource)}`);
    }
    if (item.analysisPostId) parts.push(`analysisPostId: ${item.analysisPostId}`);
    if (item.sectionNames && item.sectionNames.length > 0) parts.push(`sectionNames: ${JSON.stringify(item.sectionNames)}`);
    petLinksLines.push(`  ${petId}: { ${parts.join(', ')} },`);
  }

  const usedPids = [...new Set([...petData.values()].map((item) => item.analysisPostId).filter(Boolean))].sort((a, b) => a - b);
  const analysisLines = [];
  for (const pid of usedPids) {
    const text = analyses.get(pid);
    if (!text) {
      console.warn(`  缺少解析帖正文: pid=${pid}`);
      continue;
    }
    analysisLines.push(`  ${pid}: ${JSON.stringify(text)},`);
  }

  const output = `/**
 * 洛克王国官方论坛宠物资料（自动生成，请勿手动编辑）
 * 生成脚本：scripts/scrape-roco-forum.js
 *
 * 数据来源：
 * - 导航帖：https://17roco.gamebbs.qq.com/forum.php?mod=viewthread&tid=159132
 * - 技能解析帖：https://17roco.gamebbs.qq.com/forum.php?mod=viewthread&tid=${ANALYSIS_TID}
 * - 资料卡图片来自导航帖中的「资料」链接，已转为 webp 保存在 public/roco-cards
 */

import { miniSkillAnalyses } from './rocoMiniSkillAnalyses';

export interface PetForumLink {
  /** 本地资料卡图片路径 */
  card?: string;
  /** 论坛原始资料卡地址（原图） */
  cardSource?: string;
  /** 技能解析帖楼层 postId */
  analysisPostId?: number;
  /** 该帖中对应的宠物名（含别名，用于在多宠物合辑楼层中定位对应段落） */
  sectionNames?: string[];
}

/** 宠物 ID -> 论坛资料链接 */
export const petForumLinks: Record<number, PetForumLink> = {
${petLinksLines.join('\n')}
};

/** 解析帖 postId -> 正文纯文本 */
export const forumAnalyses: Record<number, string> = {
${analysisLines.join('\n')}
};

/** 获取某只宠物的论坛资料条目 */
export function getPetForumLink(petId: number): PetForumLink | undefined {
  return petForumLinks[petId];
}

/** 获取某只宠物的技能解析正文 */
export function getPetAnalysisText(petId: number): string | undefined {
  const link = petForumLinks[petId];
  if (link && link.analysisPostId) {
    const text = forumAnalyses[link.analysisPostId];
    if (text) return text;
  }
  return miniSkillAnalyses[petId];
}

/** 技能解析来源：forum = 官方论坛解析帖，miniapp = Roco攻略小程序技能库 */
export type PetAnalysisSource = 'forum' | 'miniapp';

/** 获取某只宠物的技能解析来源 */
export function getPetAnalysisSource(petId: number): PetAnalysisSource | undefined {
  const link = petForumLinks[petId];
  if (link && link.analysisPostId && forumAnalyses[link.analysisPostId]) return 'forum';
  if (miniSkillAnalyses[petId]) return 'miniapp';
  return undefined;
}

/** 获取某只宠物的解析帖地址 */
export function getPetAnalysisUrl(petId: number): string | undefined {
  const link = petForumLinks[petId];
  if (!link || !link.analysisPostId) return undefined;
  return \`https://17roco.gamebbs.qq.com/forum.php?mod=redirect&goto=findpost&ptid=${ANALYSIS_TID}&pid=\${link.analysisPostId}\`;
}
`;

  fs.writeFileSync(OUTPUT_PATH, output, 'utf-8');

  console.log('\n========================');
  console.log(`已映射宠物：${sortedPetIds.length} 只`);
  console.log(`已写入解析正文：${usedPids.length} 篇`);
  console.log(`资料卡去重后：${uniqueCardUrls.length} 张（本地已保存 ${cardMap.size} 张）`);
  if (unmatchedNames.size > 0) {
    console.log(`未匹配到本地宠物（已跳过）：${[...unmatchedNames].join('、')}`);
  }
  console.log(`输出文件：${OUTPUT_PATH}`);
  console.log('========================');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
