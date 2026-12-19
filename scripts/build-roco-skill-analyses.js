/**
 * 重新生成站内技能解析里的「小程序部分」：
 *   src/data/rocoMergedSkillAnalyses.ts（论坛解析 + 小程序补缺）、rocoExtraSkillAnalyses.ts、rocoMiniSkillAnalyses.ts
 *
 * 背景：来自 Roco攻略小程序的技能段落（没有论坛解析的宠物，以及论坛解析里缺的技能），
 *       早期取的是技能的官方描述；现在取玩家实测效果（skills.json 的 effect），
 *       没有实测的技能才回退为官方描述，并在段末标注。
 *       命中判定条取 skills.json 的 accuracy（照录实测效果里写明的命中说明，没写说明时用 hit，
 *       两处都没写则没有判定条；规则见 lib/roco-skill-accuracy.js，先跑 import-roco-skill-effects.js 生成）。
 * 输入：.xunlian/knowledge-base/ 下的 skills.json（先跑 import-roco-skill-effects.js）、pets-all.json、pet-skills-all.json；
 *       src/data/rocoForumData.ts（论坛解析，原样保留）
 * 输出：上面三份技能解析数据；并把同样的正文同步到 .xunlian/knowledge-base/pet-analyses.json
 *
 * 用法：
 *   node scripts/build-roco-skill-analyses.js --write                  用实测效果重新生成并写入
 *   node scripts/build-roco-skill-analyses.js --check                  自检：重新生成后必须与现有文件逐字一致，并做解析校验
 *   node scripts/build-roco-skill-analyses.js --check --source=official 用官方描述重算（早期口径，只做解析校验）
 */

const fs = require('fs');
const path = require('path');
const { accuracyText, resolveAccuracy, skillAccuracy } = require('./lib/roco-skill-accuracy');

const ROOT = path.join(__dirname, '..');
const KB_DIR = path.join(ROOT, '.xunlian', 'knowledge-base');
const DATA_DIR = path.join(ROOT, 'src', 'data');
const ts = require(path.join(ROOT, 'node_modules', 'typescript'));

const ARGS = process.argv.slice(2);
const WRITE = ARGS.includes('--write');
const CHECK = ARGS.includes('--check');
const SOURCE = ARGS.includes('--source=tested') ? 'tested' : ARGS.includes('--source=official') ? 'official' : 'tested';
if (WRITE && CHECK) {
  console.error('--write 和 --check 不能同时使用。');
  process.exit(1);
}
if (!WRITE && !CHECK) {
  console.error('请指定 --write（写入）或 --check（只校验）。');
  process.exit(1);
}

/** 技能标题行，如：山止川行 武系变化 PP6 先手值15 / 飞霰流虹 武系物理 威力120 PP12 先手值10（霰，拼音xiàn） */
const SKILL_HEADER_RE = /^(\S+)\s+(\S*(?:物理|魔法|变化))\s+(?:(?:威力|物理)\s*)?(\d*)\s*PP\s*(\d+)\s*先手值\s*(\d+)\s*(.*)$/;
const FALLBACK_NOTE = '（暂无实测效果，以上为官方描述。）';

// ---------------------------------------------------------------- 加载数据模块（仅数据 / 解析器，支持 @/ 别名）
const moduleCache = new Map();
function resolveFile(filePath) {
  return [filePath, `${filePath}.ts`, `${filePath}.tsx`, path.join(filePath, 'index.ts')]
    .find(candidate => fs.existsSync(candidate) && fs.statSync(candidate).isFile());
}
function loadTs(filePath) {
  const file = resolveFile(filePath);
  if (!file) throw new Error(`找不到模块：${filePath}`);
  if (moduleCache.has(file)) return moduleCache.get(file).exports;
  const output = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    fileName: file,
  }).outputText;
  const mod = { exports: {} };
  moduleCache.set(file, mod);
  const localRequire = id => {
    if (id.startsWith('@/')) return loadTs(path.join(ROOT, 'src', id.slice(2)));
    if (id.startsWith('.')) return loadTs(path.resolve(path.dirname(file), id));
    return require(id);
  };
  new Function('exports', 'require', 'module', '__filename', '__dirname', output)(
    mod.exports, localRequire, mod, file, path.dirname(file),
  );
  return mod.exports;
}
const readKb = name => JSON.parse(fs.readFileSync(path.join(KB_DIR, name), 'utf8'));

const { parsePetAnalysis } = loadTs(path.join(ROOT, 'src', 'components', 'tools', 'RocoPetSimulator', 'analysis.ts'));
const forumData = loadTs(path.join(DATA_DIR, 'rocoForumData.ts'));
const existing = {
  merged: loadTs(path.join(DATA_DIR, 'rocoMergedSkillAnalyses.ts')).mergedSkillAnalyses,
  extra: loadTs(path.join(DATA_DIR, 'rocoExtraSkillAnalyses.ts')).extraSkillAnalyses,
  mini: loadTs(path.join(DATA_DIR, 'rocoMiniSkillAnalyses.ts')).miniSkillAnalyses,
};

const kbSkills = readKb('skills.json');
const kbPets = readKb('pets-all.json');
const kbPetSkills = readKb('pet-skills-all.json');
const skillById = new Map(kbSkills.skills.map(skill => [skill.id, skill]));
const petById = new Map(kbPets.pets.map(pet => [pet.id, pet]));

// ---------------------------------------------------------------- 单个技能 → 标题行 + 命中 + 效果段落
// 命中判定条只照录数据里写明的：实测效果里的命中说明，或者小程序的 hit 字段（见 lib/roco-skill-accuracy.js）
const hitLine = skill => (skill.hit === '必中' || skill.hit === '非必中' ? `${skill.hit}。` : '');

/** 官方描述口径（早期）：正文开头的「必中 / 非必中」拆成命中说明，其余作为效果 */
function officialParts(skill) {
  const intro = String(skill.introduction || '').trim();
  const match = intro.match(/^(必中|非必中)(?:技能)?[。，,.!！]?\s*/);
  const effect = match ? intro.slice(match[0].length).trim() : intro;
  return { textAccuracy: match ? `${match[1]}。` : '', hitAccuracy: hitLine(skill), paragraphs: effect ? [effect] : [], tested: false };
}

/** 实测效果口径（现用）：写明的命中说明挪进判定条；没有实测时回退官方描述并标注 */
function testedParts(skill) {
  if (skill.effect) {
    const { text, paragraphs } = resolveAccuracy(skill);
    return { accuracy: text, paragraphs, tested: true };
  }
  // 没有实测：回退官方描述并标注；官方描述也为空的技能只有标题行（与旧数据一致）
  const fallback = officialParts(skill);
  return {
    textAccuracy: fallback.textAccuracy,
    hitAccuracy: fallback.hitAccuracy,
    paragraphs: fallback.paragraphs.length ? [...fallback.paragraphs, FALLBACK_NOTE] : [],
    tested: false,
  };
}

const partsOf = skill => (SOURCE === 'tested' ? testedParts(skill) : officialParts(skill));

/** 某一口径下最终写进正文的命中说明。纯小程序宠物（miniStyle）照录 skills.json 的 accuracy；论坛补缺的技能只照录实测文本里写明的命中说明 */
function finalAccuracy(skill, miniStyle) {
  const parts = partsOf(skill);
  if (parts.tested) return miniStyle ? parts.accuracy : accuracyText(skill, { hitFallback: false });
  return miniStyle ? parts.textAccuracy || parts.hitAccuracy : parts.textAccuracy;
}

function skillHeader(skill) {
  const power = skill.power !== null && skill.power !== undefined && skill.power !== '--' ? `威力${skill.power}` : '';
  return [skill.name, `${skill.race}${skill.type}`, power, `PP${skill.pp}`, `先手值${skill.speed}`].filter(Boolean).join(' ');
}

/**
 * 小程序技能的完整段落：标题行 + 命中 + 效果。
 * 命中紧跟标题行：解析器把正文里第一个「必中 / 非必中…」开头的段落当作命中结论，
 * 判定条排在最前面，后面以「必中，…」开头的子效果段落才会留在正文里。
 */
function skillBlocks(skill, miniStyle) {
  const header = skillHeader(skill);
  if (!SKILL_HEADER_RE.test(header)) throw new Error(`技能标题行不符合解析器规则：${header}`);
  const { paragraphs } = partsOf(skill);
  const accuracy = finalAccuracy(skill, miniStyle);
  return [header, accuracy, ...paragraphs].filter(Boolean);
}

// 宠物正文 = 宠物名 + 被动特性 + 各技能段落
function miniPetText(petId) {
  const pet = petById.get(petId);
  const skillRefs = (kbPetSkills.pets[String(petId)] || {}).skills || [];
  if (!pet) throw new Error(`知识库里找不到宠物 ${petId}`);
  if (!skillRefs.length) throw new Error(`宠物 ${petId} 没有技能数据`);
  const blocks = [pet.name];
  // 小程序的免疫异常字段只有状态名，这里补上「免疫」
  if (pet.debuff && pet.debuff.length) blocks.push(`被动特性：免疫${pet.debuff.join('、')}`);
  for (const ref of skillRefs) {
    const skill = skillById.get(ref.id);
    if (!skill) throw new Error(`知识库里找不到技能 ${ref.name}（${ref.id}）`);
    blocks.push(...skillBlocks(skill, true));
  }
  return blocks.join('\n\n');
}

const forumTextOf = petId => {
  const link = forumData.petForumLinks[petId];
  return link && link.analysisPostId ? forumData.forumAnalyses[link.analysisPostId] : undefined;
};

/** 论坛解析 + 小程序补缺：论坛里已有的技能原样保留，论坛没写的技能用小程序数据补上 */
function mergedPetText(petId) {
  const forumText = forumTextOf(petId);
  if (!forumText) return miniPetText(petId);
  const pet = petById.get(petId);
  const link = forumData.petForumLinks[petId];
  const parsed = parsePetAnalysis(forumText, pet.name, link.sectionNames);
  const miniSkills = ((kbPetSkills.pets[String(petId)] || {}).skills || [])
    .map(ref => skillById.get(ref.id))
    .filter(Boolean);
  const parsedNames = new Set(parsed.skills.map(skill => skill.name));
  const missing = miniSkills.filter(skill => !parsedNames.has(skill.name));

  const blocks = [pet.name, ...parsed.intro];
  for (const talent of parsed.talents) blocks.push(talent.title, ...talent.blocks);
  for (const skill of parsed.skills) {
    const header = [
      skill.name, skill.category, skill.power ? `威力${skill.power}` : '', `PP${skill.pp}`, `先手值${skill.priority}`, skill.note || '',
    ].filter(Boolean).join(' ');
    blocks.push(header, skill.accuracy || '', ...skill.blocks);
  }
  for (const skill of missing) blocks.push(...skillBlocks(skill, false));
  blocks.push(...parsed.footer);
  return { text: blocks.filter(block => block && block.trim()).join('\n\n'), forumSkills: parsed.skills.length, filled: missing.length };
}

// ---------------------------------------------------------------- 生成 + 校验
const result = { merged: {}, extra: {}, mini: {} };
const problems = [];
let filledSkills = 0;
let fallbackSkills = 0;
let accuracySegments = 0;

// skills.json 的 accuracy 必须是按当前规则算出来的，否则先重跑 import-roco-skill-effects.js
if (SOURCE === 'tested') {
  for (const skill of kbSkills.skills) {
    if ((skill.accuracy ?? null) !== (skillAccuracy(skill) || null)) {
      problems.push(`skills.json 的命中判定条过期：${skill.name}「${skill.accuracy ?? ''}」≠「${skillAccuracy(skill)}」`);
    }
  }
}

for (const [file, data] of Object.entries(existing)) {
  for (const petId of Object.keys(data).map(Number)) {
    try {
      if (file === 'merged' && forumTextOf(petId)) {
        const merged = mergedPetText(petId);
        result[file][petId] = merged.text;
        filledSkills += merged.filled;
      } else {
        result[file][petId] = miniPetText(petId);
      }
    } catch (error) {
      problems.push(`${file} #${petId}: ${error.message}`);
    }
  }
}

// 自检：同一只宠物在各文件里的小程序正文应当一致（merged 里的纯小程序宠物与 mini 重复）
for (const [petId, text] of Object.entries(result.merged)) {
  if (result.mini[petId] && result.mini[petId] !== text) problems.push(`merged 与 mini 的 #${petId} 正文不一致`);
}

// 解析校验：重新解析生成结果，技能数量、顺序、命中说明、效果段落都必须和生成时一致
function verifyParsed(file, petId, text) {
  const pet = petById.get(petId);
  const parsed = parsePetAnalysis(text, pet.name);
  const skillRefs = ((kbPetSkills.pets[String(petId)] || {}).skills || []).map(ref => skillById.get(ref.id)).filter(Boolean);
  const isForumPet = file === 'merged' && !!forumTextOf(petId);
  if (!isForumPet) {
    if (parsed.skills.length !== skillRefs.length) {
      problems.push(`${file} #${petId} ${pet.name}: 解析出 ${parsed.skills.length} 个技能，应为 ${skillRefs.length}`);
      return;
    }
    if (parsed.intro.length !== (pet.debuff && pet.debuff.length ? 1 : 0)) {
      problems.push(`${file} #${petId} ${pet.name}: 被动特性段落数不符`);
    }
    skillRefs.forEach((skill, index) => {
      const got = parsed.skills[index];
      const { paragraphs, tested } = partsOf(skill);
      if (!tested) fallbackSkills++;
      if (got.name !== skill.name) problems.push(`${file} #${petId}: 第 ${index + 1} 个技能是 ${got.name}，应为 ${skill.name}`);
      const accuracy = finalAccuracy(skill, true);
      if (accuracy) accuracySegments++;
      if ((got.accuracy || '') !== accuracy) problems.push(`${file} #${petId} ${skill.name}: 命中说明不符「${got.accuracy}」≠「${accuracy}」`);
      if (JSON.stringify(got.blocks) !== JSON.stringify(paragraphs)) {
        problems.push(`${file} #${petId} ${skill.name}: 效果段落不符\n    解析得到：${JSON.stringify(got.blocks).slice(0, 160)}\n    生成的是：${JSON.stringify(paragraphs).slice(0, 160)}`);
      }
    });
    return;
  }
  // 论坛宠物：论坛技能必须原样往返，补缺技能必须等于生成内容
  const link = forumData.petForumLinks[petId];
  const forumParsed = parsePetAnalysis(forumData.forumAnalyses[link.analysisPostId], pet.name, link.sectionNames);
  const parsedNames = new Set(forumParsed.skills.map(skill => skill.name));
  const missing = skillRefs.filter(skill => !parsedNames.has(skill.name));
  if (parsed.skills.length !== forumParsed.skills.length + missing.length) {
    problems.push(`${file} #${petId} ${pet.name}: 技能数 ${parsed.skills.length} ≠ 论坛 ${forumParsed.skills.length} + 补缺 ${missing.length}`);
    return;
  }
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  if (!same(parsed.intro, forumParsed.intro)) problems.push(`${file} #${petId} ${pet.name}: 论坛基础信息往返不一致`);
  if (!same(parsed.footer, forumParsed.footer)) problems.push(`${file} #${petId} ${pet.name}: 论坛结尾往返不一致`);
  if (!same(parsed.talents, forumParsed.talents)) problems.push(`${file} #${petId} ${pet.name}: 论坛血脉往返不一致`);
  forumParsed.skills.forEach((skill, index) => {
    if (!same(parsed.skills[index], skill)) problems.push(`${file} #${petId} ${pet.name}: 论坛技能「${skill.name}」往返不一致`);
  });
  missing.forEach((skill, index) => {
    const got = parsed.skills[forumParsed.skills.length + index];
    const { paragraphs } = partsOf(skill);
    const accuracy = finalAccuracy(skill, false);
    if (got.name !== skill.name || (got.accuracy || '') !== accuracy || !same(got.blocks, paragraphs)) {
      problems.push(`${file} #${petId} ${pet.name}: 补缺技能「${skill.name}」解析结果与生成内容不一致`);
    }
  });
}
for (const [file, data] of Object.entries(result)) {
  for (const [petId, text] of Object.entries(data)) verifyParsed(file, Number(petId), text);
}

console.log(`口径：${SOURCE === 'tested' ? '实测效果' : '官方描述'}｜merged ${Object.keys(result.merged).length} 只，extra ${Object.keys(result.extra).length} 只，mini ${Object.keys(result.mini).length} 只`);
console.log(`论坛解析补缺技能 ${filledSkills} 个；回退为官方描述的技能段落 ${fallbackSkills} 个（仅统计纯小程序宠物）`);
if (SOURCE === 'tested') console.log(`带命中判定条的技能段落 ${accuracySegments} 个（仅统计纯小程序宠物）`);

if (CHECK && SOURCE === 'tested') {
  let same = 0;
  const diffs = [];
  for (const [file, data] of Object.entries(result)) {
    for (const [petId, text] of Object.entries(data)) {
      if (existing[file][petId] === text) same++;
      else diffs.push({ file, petId, name: petById.get(Number(petId))?.name });
    }
  }
  console.log(`与现有文件逐字一致：${same} / ${same + diffs.length}`);
  for (const diff of diffs.slice(0, 12)) {
    const a = existing[diff.file][diff.petId] || '';
    let index = 0;
    while (index < a.length && a[index] === result[diff.file][diff.petId][index]) index++;
    console.log(`  不一致 ${diff.file} #${diff.petId} ${diff.name}：第 ${index} 字起不同\n    现有：${JSON.stringify(a.slice(Math.max(0, index - 30), index + 60))}\n    重算：${JSON.stringify(result[diff.file][diff.petId].slice(Math.max(0, index - 30), index + 60))}`);
  }
  if (diffs.length) problems.push(`有 ${diffs.length} 只宠物的正文与现有文件不一致（--write 后再 --check 应为 0）`);
}

console.log(`问题：${problems.length}`);
for (const problem of problems.slice(0, 40)) console.log(`  ${problem}`);
if (problems.length) process.exitCode = 1;

// ---------------------------------------------------------------- 写入
const FILE_SPECS = {
  merged: {
    file: 'rocoMergedSkillAnalyses.ts',
    var: 'mergedSkillAnalyses',
    title: '完整技能解析数据（自动生成，请勿手动编辑）',
    notes: [
      '数据来源：洛克王国官方论坛解析 + Roco攻略小程序技能库',
      '小程序部分的技能效果取玩家实测效果；没有实测的技能回退为官方描述并在段末标注。',
      '命中判定条只照录实测效果里写明的命中说明，没写说明时用小程序的命中标记，两处都没写则不标。',
    ],
  },
  extra: {
    file: 'rocoExtraSkillAnalyses.ts',
    var: 'extraSkillAnalyses',
    title: '其余宠物技能解析（自动生成，请勿手动编辑）',
    notes: [
      '数据来源：Roco攻略小程序技能库；技能效果取玩家实测效果，没有实测的技能回退为官方描述并在段末标注。',
      '命中判定条只照录实测效果里写明的命中说明，没写说明时用小程序的命中标记，两处都没写则不标。',
      '这些宠物默认在“隐藏宠物”折叠区中显示。',
    ],
  },
  mini: {
    file: 'rocoMiniSkillAnalyses.ts',
    var: 'miniSkillAnalyses',
    title: '技能解析补充数据（自动生成，请勿手动编辑）',
    notes: [
      '数据来源：Roco攻略小程序技能库；技能效果取玩家实测效果，没有实测的技能回退为官方描述并在段末标注。',
      '命中判定条只照录实测效果里写明的命中说明，没写说明时用小程序的命中标记，两处都没写则不标。',
      '用途：补全官方论坛暂无技能解析的宠物；格式与 rocoForumData.ts 中的论坛解析正文一致，可被 parsePetAnalysis 解析。',
    ],
  },
};

if (WRITE && !problems.length) {
  for (const [key, spec] of Object.entries(FILE_SPECS)) {
    const entries = Object.keys(result[key]).map(Number).sort((a, b) => a - b);
    const lines = [
      '/**',
      ` * ${spec.title}`,
      ` * 生成脚本：scripts/build-roco-skill-analyses.js`,
      ...spec.notes.map(note => ` * ${note}`),
      ' *',
      ' * 键为宠物 ID，值为可被 parsePetAnalysis 解析的完整解析正文。',
      ' */',
      '',
      `export const ${spec.var}: Record<number, string> = {`,
      ...entries.map(petId => `  ${petId}: ${JSON.stringify(result[key][petId])},`),
      '};',
      '',
    ];
    fs.writeFileSync(path.join(DATA_DIR, spec.file), lines.join('\n'), 'utf8');
    console.log(`已写入 src/data/${spec.file}（${entries.length} 只）`);
  }

  // 同步知识库 pet-analyses.json：正文与站内保持一致
  const analysesPath = path.join(KB_DIR, 'pet-analyses.json');
  const analysesRaw = fs.readFileSync(analysesPath, 'utf8');
  const analysesDoc = JSON.parse(analysesRaw);
  if (JSON.stringify(analysesDoc, null, 1) !== analysesRaw) {
    throw new Error('pet-analyses.json 的格式与预期不符，未同步（站内文件已写入）。');
  }
  let changed = 0;
  for (const [file, data] of Object.entries(result)) {
    for (const [petId, text] of Object.entries(data)) {
      const entry = analysesDoc.analyses[petId];
      const source = file === 'merged' && forumTextOf(Number(petId)) ? 'merged' : 'miniapp';
      if (!entry || entry.text !== text || entry.source !== source) {
        analysesDoc.analyses[petId] = { name: entry?.name ?? petById.get(Number(petId))?.name, source, text };
        changed++;
      }
    }
  }
  analysesDoc.meta.updated = new Date().toISOString().slice(0, 10);
  analysesDoc.meta.effect_source = '小程序部分取玩家实测效果（skills.json 的 effect），没有实测的技能回退官方描述并标注';
  const sources = {};
  for (const entry of Object.values(analysesDoc.analyses)) sources[entry.source] = (sources[entry.source] || 0) + 1;
  analysesDoc.meta.sources = sources;
  fs.writeFileSync(analysesPath, JSON.stringify(analysesDoc, null, 1));
  console.log(`已同步知识库 pet-analyses.json（${changed} 只宠物的正文有变化）`);
}
