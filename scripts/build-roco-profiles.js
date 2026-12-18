/**
 * 生成 src/data/rocoPetProfiles.ts：按宠物 ID 汇总小程序宠物资料里的简介与免疫异常
 *
 * 背景：资料卡页右栏需要展示简介、免疫异常等档案信息，站内原先没有这两项数据。
 * 输入：.xunlian/knowledge-base/pets-all.json（QQ 小程序「Roco攻略」宠物资料快照，本地留档）
 * 输出：src/data/rocoPetProfiles.ts
 *
 * 使用方法：node scripts/build-roco-profiles.js [pets-all.json 路径]
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DEFAULT_INPUT = path.join(ROOT, '.xunlian', 'knowledge-base', 'pets-all.json');
const INPUT_PATH = process.argv[2] ? path.resolve(process.argv[2]) : DEFAULT_INPUT;
const OUTPUT_PATH = path.join(ROOT, 'src', 'data', 'rocoPetProfiles.ts');

function main() {
  if (!fs.existsSync(INPUT_PATH)) {
    console.error(`找不到输入文件：${INPUT_PATH}`);
    console.error('请传入小程序宠物资料快照（pets-all.json）的路径。');
    process.exit(1);
  }

  const doc = JSON.parse(fs.readFileSync(INPUT_PATH, 'utf8'));
  const entries = [];

  for (const pet of doc.pets || []) {
    const intro = String(pet.introduction || '').replace(/\r\n/g, '\n').trim();
    const immune = Array.isArray(pet.debuff)
      ? pet.debuff.map((item) => String(item).trim()).filter(Boolean)
      : [];
    if (!intro && immune.length === 0) continue;
    const profile = {};
    if (intro) profile.intro = intro;
    if (immune.length > 0) profile.immune = immune;
    entries.push([Number(pet.id), profile]);
  }

  entries.sort((a, b) => a[0] - b[0]);

  const lines = [];
  lines.push('/**');
  lines.push(' * 宠物档案补充数据（自动生成，请勿手动编辑）');
  lines.push(' * 生成脚本：scripts/build-roco-profiles.js');
  lines.push(' * 数据来源：QQ 小程序「Roco攻略」宠物资料快照（.xunlian/knowledge-base/pets-all.json 的 introduction / debuff）');
  lines.push(' */');
  lines.push('');
  lines.push('export interface PetProfile {');
  lines.push('  /** 宠物简介 */');
  lines.push('  intro?: string;');
  lines.push('  /** 免疫异常（睡眠、麻醉等） */');
  lines.push('  immune?: string[];');
  lines.push('}');
  lines.push('');
  lines.push('export const petProfiles: Record<number, PetProfile> = {');
  for (const [id, profile] of entries) {
    lines.push(`  ${id}: ${JSON.stringify(profile)},`);
  }
  lines.push('};');
  lines.push('');

  fs.writeFileSync(OUTPUT_PATH, lines.join('\n'), 'utf8');
  console.log(`已生成 ${path.relative(ROOT, OUTPUT_PATH)}：${entries.length} 只宠物（含免疫异常 ${entries.filter(([, p]) => p.immune).length} 只）`);
}

main();
