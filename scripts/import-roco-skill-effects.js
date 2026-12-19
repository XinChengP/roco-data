/**
 * 把 Roco攻略小程序技能库的原始快照导入本地知识库 skills.json：补上「玩家实测效果」等字段
 *
 * 背景：小程序每个技能有两份文本——introduction 是官方描述，cur_best_test 是玩家实测效果；
 *       站内技能解析要的是实测效果，没有实测的技能才回退为官方描述。
 * 输入：小程序技能库原始快照（skill.getList 的原始返回；默认取 .xunlian/raw/<日期>/skills.json）
 * 输出：.xunlian/knowledge-base/skills.json，在原有字段上追加：
 *   effect          实测效果（纯文本，段落之间以空行分隔；段首的「★」统一写作「◆」；null 表示暂无实测）
 *   hit             命中（"必中" / "非必中" / null）
 *   accuracy        命中判定条（站内技能卡片最上方那一行）：照录实测效果里写明的命中说明，
 *                   没写说明时用 hit；两处都没写为 null。只照录不推断，规则见 lib/roco-skill-accuracy.js
 *   effectAuthors   实测者
 *   effectReference 实测出处链接
 *   effectTestedAt  实测时间（ISO 日期）
 *   simpleDesc      小程序的一句话简述（纯文本，可能为 null）
 *
 * 使用方法：node scripts/import-roco-skill-effects.js [原始 skills.json 路径]
 */

const fs = require('fs');
const path = require('path');
const { skillAccuracy } = require('./lib/roco-skill-accuracy');

const ROOT = path.join(__dirname, '..');
const KB_DIR = path.join(ROOT, '.xunlian', 'knowledge-base');
const KB_SKILLS_PATH = path.join(KB_DIR, 'skills.json');
const RAW_CANDIDATES = [
  path.join(ROOT, '.xunlian', 'raw', 'miniapp-20261218', 'skills.json'),
  'C:/Users/ASUS/AppData/Local/Temp/roco_data/skills.json',
];

/** 小程序的富文本转纯文本：<p> / <hr> 视为分段，<br> 视为段内换行，行内样式标签只保留文字 */
function htmlToText(html) {
  let text = String(html || '');
  text = text.replace(/<hr[^>]*>/gi, '\n\n');
  text = text.replace(/<br\s*\/?>/gi, '\n');
  text = text.replace(/<\/?p[^>]*>/gi, '\n\n');
  text = text.replace(/<[^>]+>/g, '');
  const entities = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
  return text
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (whole, key) => {
      if (key[0] === '#') {
        const code = key[1].toLowerCase() === 'x' ? parseInt(key.slice(2), 16) : parseInt(key.slice(1), 10);
        return Number.isFinite(code) ? String.fromCodePoint(code) : whole;
      }
      return key.toLowerCase() in entities ? entities[key.toLowerCase()] : whole;
    })
    .replace(/\r\n?/g, '\n');
}

/** 拆成段落：空行分段，段内每行去掉首尾空白并压缩连续空格 */
function toParagraphs(text) {
  return text
    .split(/\n{2,}/)
    .map(paragraph =>
      paragraph
        .split('\n')
        .map(line => line.replace(/[ \t]+/g, ' ').trim())
        // 段首「★」是和「●」并列的条件标记；解析器会丢弃「★」开头的段落，这里统一写作「◆」
        .map(line => line.replace(/^★\s*/, '◆ '))
        .filter(Boolean)
        .join('\n'),
    )
    .filter(Boolean);
}

function main() {
  const rawPath = process.argv[2]
    ? path.resolve(process.argv[2])
    : RAW_CANDIDATES.find(candidate => fs.existsSync(candidate));
  if (!rawPath || !fs.existsSync(rawPath)) {
    console.error('找不到小程序技能库原始快照（skills.json），请传入它的路径。');
    process.exit(1);
  }

  const kbRaw = fs.readFileSync(KB_SKILLS_PATH, 'utf8');
  const kbDoc = JSON.parse(kbRaw);
  // 无损回写校验：确认知识库文件就是「缩进 2 + LF + 无末尾换行」的标准格式
  if (JSON.stringify(kbDoc, null, 2) !== kbRaw) {
    console.error('skills.json 的格式与预期不符，中止以免产生无关改动。');
    process.exit(1);
  }

  const rawSkills = JSON.parse(fs.readFileSync(rawPath, 'utf8'));
  const rawById = new Map(rawSkills.map(skill => [skill.id, skill]));

  let tested = 0;
  let unmatched = 0;
  for (const skill of kbDoc.skills) {
    const raw = rawById.get(skill.id);
    if (!raw) {
      unmatched++;
      continue;
    }
    const paragraphs = toParagraphs(htmlToText(raw.cur_best_test));
    const testedAt = raw.test_time ? new Date(raw.test_time) : null;
    skill.effect = paragraphs.length ? paragraphs.join('\n\n') : null;
    skill.hit = raw.hit || null;
    skill.accuracy = skillAccuracy(skill) || null;
    skill.effectAuthors = Array.isArray(raw.author) ? raw.author : [];
    skill.effectReference = raw.source || null;
    skill.effectTestedAt = testedAt && !Number.isNaN(testedAt.getTime()) ? testedAt.toISOString().slice(0, 10) : null;
    skill.simpleDesc = toParagraphs(htmlToText(raw.simple_desc)).join('\n') || null;
    if (skill.effect) tested++;
  }

  kbDoc.meta.note =
    'type 为 物理/魔法/变化；power 为 null 表示变化技能；debuff/weather/environment 为技能可施加的异常/可召唤天气/环境。'
    + 'introduction 为官方描述；effect 为玩家实测效果（纯文本，段落以空行分隔；null 表示暂无实测，此时回退官方描述）；'
    + 'hit 为命中（必中/非必中/null）；accuracy 为命中判定条（照录实测效果里写明的命中说明，没有说明时用 hit，都没有为 null）；'
    + 'effectAuthors/effectReference/effectTestedAt 为实测者、出处与日期；simpleDesc 为小程序的一句话简述。';
  kbDoc.meta.effect_count = tested;
  kbDoc.meta.effect_imported = new Date().toISOString().slice(0, 10);

  fs.writeFileSync(KB_SKILLS_PATH, JSON.stringify(kbDoc, null, 2));
  console.log(`已导入 ${path.relative(ROOT, KB_SKILLS_PATH)}：${kbDoc.skills.length} 个技能，${tested} 个有实测效果，`
    + `${kbDoc.skills.length - tested} 个回退官方描述${unmatched ? `，${unmatched} 个在原始快照里找不到` : ''}。`);
}

main();
