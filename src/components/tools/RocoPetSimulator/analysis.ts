export interface ParsedSkill {
  name: string;
  /** 系别与类型，如“武系变化”“神水系魔法” */
  category: string;
  /** 威力（变化技能通常为空） */
  power?: string;
  pp: string;
  priority: string;
  /** 技能名后的补充注音等 */
  note?: string;
  /** 命中判定（必中 / 非必中 等），展示在技能卡片最上方 */
  accuracy?: string;
  /** 技能效果段落 */
  blocks: string[];
}

export interface ParsedTalent {
  /** 血脉标题行，如“血脉：彻甲”“双血脉共有效果” */
  title: string;
  /** 是否为“双血脉共有效果”这类共有段落 */
  shared: boolean;
  /** 血脉效果段落 */
  blocks: string[];
}

export interface ParsedAnalysis {
  /** 技能之前的基础信息（被动特性等，不含血脉） */
  intro: string[];
  /** 单独拆分出的血脉解析段落 */
  talents: ParsedTalent[];
  skills: ParsedSkill[];
  /** 末尾的上线时间等 */
  footer: string[];
}

// 技能标题行，如：山止川行 武系变化 PP6 先手值15 / 飞霰流虹 武系物理 威力120 PP12 先手值10（霰，拼音xiàn）
const SKILL_HEADER_RE = /^(\S+)\s+(\S*(?:物理|魔法|变化))\s+(?:(?:威力|物理)\s*)?(\d*)\s*PP\s*(\d+)\s*先手值\s*(\d+)\s*(.*)$/;

// 血脉段落标题：如“血脉：彻甲”“血脉:碧水惊秋”“双血脉共有效果：”
const TALENT_HEADER_RE = /^(双血脉共有效果|血脉[：:])/;

/** 判断段落是否为“必中 / 非必中”命中判定说明 */
function isAccuracyBlock(block: string): boolean {
  const t = block.trim();
  if (/^(必中|非必中)/.test(t)) return true;
  if (/^(首回合|末回合)(必中|非必中)/.test(t)) return true;
  if (/^主动使用时?必中/.test(t)) return true;
  if (t.length <= 80 && /(必中|必定?miss)/.test(t) && /^对(常规宠物|boss|BOSS)/.test(t)) return true;
  return false;
}

/** 判断一行是否为宠物段落标题（用于在多宠物合辑帖子中定位当前宠物） */
function matchesSectionTitle(firstLine: string, names: string[]): boolean {
  for (const name of names) {
    if (!name || !firstLine.startsWith(name)) continue;
    const rest = firstLine.slice(name.length);
    if (rest.trim() === '' || /^[\s（(·]/.test(rest)) return true;
  }
  return false;
}

/**
 * 多宠物合辑的解析楼层中，截取属于当前宠物的段落。
 * 返回去掉宠物标题行后的段落列表与尾部信息（上线时间等）。
 */
function selectPetSection(text: string, petName: string, sectionNames?: string[]): { blocks: string[]; footer: string[] } {
  const allBlocks = text.split(/\n{2,}/).map(b => b.trim()).filter(Boolean);
  const names = [...new Set([petName, ...(sectionNames || [])])].filter(Boolean).sort((a, b) => b.length - a.length);

  let startIndex = -1;
  for (let i = 0; i < allBlocks.length; i++) {
    const firstLine = allBlocks[i].split('\n')[0].trim();
    if (matchesSectionTitle(firstLine, names)) {
      startIndex = i;
      break;
    }
  }

  // 找不到对应段落标题时，取楼层第一只宠物的段落作为降级结果（如别名指向的首段）
  const start = startIndex === -1 ? 0 : startIndex + 1;
  const sectionBlocks: string[] = [];
  const footer: string[] = [];
  for (let i = start; i < allBlocks.length; i++) {
    const firstLine = allBlocks[i].split('\n')[0].trim();
    // 跳过紧挨着的多个宠物名标题行（例如同段开头的“伊里斯 / 伊莉斯”）；技能标题行本身以宠物名开头时不能跳过
    if (startIndex !== -1 && matchesSectionTitle(firstLine, names) && !allBlocks[i].includes('\n') && !SKILL_HEADER_RE.test(firstLine)) continue;
    if (startIndex === -1 && i === 0 && firstLine.length <= 30 && !/[：:]/.test(firstLine) && !/PP\s*\d+/.test(firstLine)) continue;
    if (/^(宠物)?上线时间/.test(firstLine)) {
      footer.push(allBlocks[i]);
      break;
    }
    sectionBlocks.push(allBlocks[i]);
  }
  return { blocks: sectionBlocks, footer };
}

/** 将同一段内以单换行紧邻的标题行（血脉/技能/上线时间）拆成独立段落 */
function splitBlocksAtHeadings(blocks: string[]): string[] {
  const isBoundary = (line: string) =>
    SKILL_HEADER_RE.test(line) ||
    TALENT_HEADER_RE.test(line) ||
    /^(宠物)?上线时间/.test(line) ||
    /^★/.test(line) ||
    /你可能还想看/.test(line);

  const result: string[] = [];
  for (const block of blocks) {
    const lines = block.split('\n');
    let currentLines: string[] = [];
    for (const line of lines) {
      const trimmed = line.trim();
      if (isBoundary(trimmed) && currentLines.some(l => l.trim())) {
        result.push(currentLines.join('\n').trim());
        currentLines = [];
      }
      currentLines.push(line);
    }
    if (currentLines.length > 0) {
      const joined = currentLines.join('\n').trim();
      if (joined) result.push(joined);
    }
  }
  return result;
}

/** 将一篇解析正文解析为“基础信息 + 各血脉独立段落 + 各技能独立段落” */
export function parsePetAnalysis(text: string, petName: string, sectionNames?: string[]): ParsedAnalysis {
  const { blocks: rawBlocks, footer: sectionFooter } = selectPetSection(text, petName, sectionNames);
  const blocks = splitBlocksAtHeadings(rawBlocks);
  const footer: string[] = [...sectionFooter];

  const intro: string[] = [];
  const talents: ParsedTalent[] = [];
  const skills: ParsedSkill[] = [];
  let current: ParsedSkill | null = null;
  let currentTalent: ParsedTalent | null = null;

  for (const block of blocks) {
    const lines = block.split('\n');
    const firstLine = lines[0].trim();

    // 跳过论坛推荐分隔行
    if (/^★/.test(firstLine) || /你可能还想看/.test(firstLine)) continue;

    const headerMatch = firstLine.match(SKILL_HEADER_RE);
    if (headerMatch) {
      currentTalent = null;
      current = {
        name: headerMatch[1],
        category: headerMatch[2],
        power: headerMatch[3] || undefined,
        pp: headerMatch[4],
        priority: headerMatch[5],
        note: headerMatch[6].trim() || undefined,
        blocks: [],
      };
      skills.push(current);
      const rest = lines.slice(1).join('\n').trim();
      if (rest) {
        if (isAccuracyBlock(rest)) current.accuracy = rest;
        else current.blocks.push(rest);
      }
      continue;
    }

    if (/^(宠物)?上线时间/.test(firstLine)) {
      footer.push(block);
      current = null;
      currentTalent = null;
      continue;
    }

    // 血脉标题：单独拆分出“血脉：xxx / 双血脉共有效果”段落
    if (!current) {
      const talentMatch = firstLine.match(TALENT_HEADER_RE);
      if (talentMatch) {
        const isShared = firstLine.startsWith('双血脉共有效果');
        const title = isShared ? '双血脉共有效果' : firstLine.replace(/[：:]\s*$/, '');
        currentTalent = { title, shared: isShared, blocks: [] };
        talents.push(currentTalent);
        const rest = lines.slice(1).join('\n').trim();
        if (rest) currentTalent.blocks.push(rest);
        continue;
      }
    }

    if (current) {
      // 命中判定（必中 / 非必中）提取到技能顶部展示
      if (!current.accuracy && isAccuracyBlock(block)) {
        current.accuracy = block.trim();
        continue;
      }
      // 丢弃重复的命中判定段落
      if (current.accuracy && block.trim() === current.accuracy) continue;
      current.blocks.push(block);
    } else if (currentTalent) {
      currentTalent.blocks.push(block);
    } else {
      intro.push(block);
    }
  }

  return { intro, talents, skills, footer };
}
