/**
 * 生成 src/data/rocoPetBloodlines.ts：按宠物 ID 汇总小程序血脉解析段落
 *
 * 背景：小程序技能库只提供技能、不含血脉段落，导致部分宠物（尤其 1 魔力宠物）的技能解析缺少血脉；
 *       小程序宠物资料（pets-all.json 的 bloodlines）里带有完整的血脉名称与效果，可补齐这一缺口。
 * 输入：.xunlian/knowledge-base/pets-all.json（QQ 小程序「Roco攻略」宠物资料快照，本地留档）
 * 输出：src/data/rocoPetBloodlines.ts（键为宠物 ID，值为可被 parsePetAnalysis 解析的「血脉：xxx」段落）
 *
 * 使用方法：node scripts/build-roco-bloodlines.js [pets-all.json 路径]
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DEFAULT_INPUT = path.join(ROOT, '.xunlian', 'knowledge-base', 'pets-all.json');
const INPUT_PATH = process.argv[2] ? path.resolve(process.argv[2]) : DEFAULT_INPUT;
const OUTPUT_PATH = path.join(ROOT, 'src', 'data', 'rocoPetBloodlines.ts');

function main() {
  if (!fs.existsSync(INPUT_PATH)) {
    console.error(`找不到输入文件：${INPUT_PATH}`);
    console.error('请传入小程序宠物资料快照（pets-all.json）的路径。');
    process.exit(1);
  }

  const doc = JSON.parse(fs.readFileSync(INPUT_PATH, 'utf8'));
  const entries = [];

  for (const pet of doc.pets || []) {
    const bloodlines = Array.isArray(pet.bloodlines) ? pet.bloodlines : [];
    // 每条血脉拼成一段「血脉：名称\n\n效果」，多条血脉（双血脉 / 三血脉）依次排列
    const blocks = bloodlines
      .map((bloodline) => {
        const name = String(bloodline.name || '').trim();
        const effect = String(bloodline.effect || '').replace(/\r\n/g, '\n').trim();
        if (!name || !effect) return '';
        return `血脉：${name}\n\n${effect}`;
      })
      .filter(Boolean);
    if (blocks.length === 0) continue;
    entries.push([Number(pet.id), blocks.join('\n\n')]);
  }

  entries.sort((a, b) => a[0] - b[0]);

  const lines = [];
  lines.push('/**');
  lines.push(' * 宠物血脉解析补充数据（自动生成，请勿手动编辑）');
  lines.push(' * 生成脚本：scripts/build-roco-bloodlines.js');
  lines.push(' * 数据来源：QQ 小程序「Roco攻略」宠物资料快照（.xunlian/knowledge-base/pets-all.json 的 bloodlines）');
  lines.push(' *');
  lines.push(' * 用途：小程序技能解析正文只含技能、不含血脉；当解析正文缺少「血脉：xxx」段落时，');
  lines.push(' *       由 rocoForumData.ts 的 getPetAnalysisText 把这里的段落补在被动特性之后、第一个技能之前。');
  lines.push(' */');
  lines.push('');
  lines.push('export const petBloodlineAnalyses: Record<number, string> = {');
  for (const [id, text] of entries) {
    lines.push(`  ${id}: ${JSON.stringify(text)},`);
  }
  lines.push('};');
  lines.push('');

  fs.writeFileSync(OUTPUT_PATH, lines.join('\n'), 'utf8');
  console.log(`已生成 ${path.relative(ROOT, OUTPUT_PATH)}：${entries.length} 只宠物的血脉段落（${entries.filter(([, text]) => text.split('血脉：').length > 2).length} 只含多条血脉）`);
}

main();
