/**
 * 技能的命中判定条（技能卡片最上方那一行）怎么来：只照录，不推断。
 *
 * 命中信息只有两个来源，都是数据里写明的：
 *   hit     小程序技能库的命中标记（"必中" / "非必中"）
 *   实测效果 玩家实测文本里写明的命中说明，如「以下效果均在命中后生效，任意环境下必中。」
 *           「所有效果必中。」「威力非必中，效果必中。」「本技能miss无任何效果。」
 * 规则：
 *   1. 实测文本写了命中说明 → 判定条照抄这句话
 *   2. 这句话里没有结论词而 hit 有 → 结论词取 hit，后面照抄这句话（「非必中，若对手有烧伤异常则必中。」）
 *   3. 两处写的不一样（hit=非必中，实测写「所有效果必中」）→ 两个都照写（「非必中，所有效果必中。」）
 *   4. 都没写 → 没有判定条
 * 判定条一律以结论词开头（「威力非必中，效果必中。」写成「非必中，威力非必中，效果必中。」）：
 * 解析器只认以「必中 / 非必中」开头的段落，页面上结论词和后面的说明也是分开显示的。
 */

/** 「以下效果均在命中后生效」是实测者写「非必中」的惯用说法 */
const LEAD_IN = /^以下(的)?效果(均|都|皆)?在?(?:本)?(?:技能)?命中(后)?(才)?生效/;
/** 结论词开头的句子 */
const LABEL_RE = /^(非必中|必中)/;
/** 条件必中：「若对手有烧伤异常则必中。」「在疾风天气下必中。」「自身有印记时此技能必中。」 */
const COND_RE = /^(若|当|如果)?[^，。；,]{1,34}(则|时|，则)本?技能?必中[。.]?$/;
/** 命中说明里会出现的词 */
const ACC_WORD = /非?必中|必定?miss|[Mm]iss|MISS|命中率|未命中|无法命中|必定命中|命中后生效|命中生效/;
/** 出现这些词的句子是在描述技能效果，不是在说本技能命中与否 */
const EFFECT_WORD = /造成|提升|降低|强化|回复|删除|清除|净化|召唤|赋予|获得|给予|吸取|转移|重置|驱散|免疫|护盾|波及|流失|固伤|威力伤害|精力|PP|pp|标记|恐惧|麻痹|麻醉|催眠|冰冻|迷惑|烧伤|中毒|诅咒|束缚|睡眠|异常|负面|正面|反伤|偷取|斩杀|暴击|锁定|闪避/;
/** 作用在对方技能上、或给其它技能加必中：不是本技能的命中 */
const NOT_OWN_ACCURACY = /令(对方|对手|敌方)|使(对方|对手|敌方)|(自身|我方|其它|其他)技能.*(必定)?命中|追加必中的|必中的效果/;
/** 列表项：「①…」「6）…」「（5）…」 */
const LIST_MARKER = /^[（(]?[0-9０-９]+[）).、．]|^[①-⑳㈠-㈩]/;

/** 与 analysis.ts 的 isAccuracyBlock 保持一致：结论词开头的段落、首/末回合必中、对常规宠物必中 */
function isAccuracyBlock(block) {
  const t = block.trim();
  if (/^(必中|非必中)/.test(t)) return true;
  if (/^(首回合|末回合)(必中|非必中)/.test(t)) return true;
  if (/^主动使用时?必中/.test(t)) return true;
  if (t.length <= 80 && /(必中|必定?miss)/.test(t) && /^对(常规宠物|boss|BOSS)/.test(t)) return true;
  return false;
}

/** 整句都在讲命中与否（每个分句都有命中词、没有效果词） */
function isPureAccuracy(line) {
  if (EFFECT_WORD.test(line)) return false;
  const clauses = line.split(/[，,；;。：:]/).map(clause => clause.trim()).filter(Boolean);
  return clauses.length > 0 && clauses.every(clause => ACC_WORD.test(clause));
}

/** 这一行是不是写明的命中说明 */
function accuracyLine(line) {
  if (!line || line.length > 90 || LIST_MARKER.test(line) || NOT_OWN_ACCURACY.test(line)) return false;
  if (LEAD_IN.test(line)) return true;
  const endsWithColon = /[：:]$/.test(line);
  if (COND_RE.test(line) && !endsWithColon) return true;
  // 以冒号结尾的引导句只有明确写了必中才算（「以上效果必中，以下效果非必中:」）
  if (endsWithColon && !/必中/.test(line)) return false;
  return isPureAccuracy(line);
}

const clean = text => String(text || '').replace(/[\u200b\ufeff]/g, '').trim();

/** 判定条里的写法：去掉注释星号和结尾冒号，句末统一成句号 */
function tidy(text) {
  let t = text.replace(/^\s*[＊*]+\s*/, '').replace(/[：:]+$/, '').trim();
  const wrapped = t.match(/^[（(](.+)[）)]$/);
  if (wrapped) t = wrapped[1];
  if (t && !/[。！？!?；;]$/.test(t)) t += '。';
  return t.replace(/[；;]+$/, '。');
}

/**
 * 从实测效果里找出写明的命中说明。
 * 只看首段的第一行，或者后面各段的第一行里的「以下效果均在命中后生效」引导句；其余段落原样保留在 paragraphs 里。
 * 「以上效果必中，以下效果非必中:」这类分隔正文的句子、带冒号的引导句，留在正文里不挪走。
 */
function splitAccuracy(effect) {
  const paragraphs = String(effect || '').split(/\n{2,}/).map(clean).filter(Boolean);
  let statement = '';
  const rest = [];
  paragraphs.forEach((paragraph, index) => {
    if (statement) {
      rest.push(paragraph);
      return;
    }
    const lines = paragraph.split('\n').map(clean).filter(Boolean);
    const first = lines[0] || '';
    const isLead = index === 0 || lines.length === 1;
    if (!isAccuracyBlock(first) && !(isLead ? accuracyLine(first) : LEAD_IN.test(first))) {
      rest.push(paragraph);
      return;
    }
    statement = first;
    const remaining = lines.slice(1).join('\n');
    if (/以上|上述/.test(first) || /[：:]$/.test(first)) rest.push(paragraph);
    else if (remaining) rest.push(remaining);
  });
  return { statement: tidy(statement), paragraphs: rest };
}

/** 实测文本没有写结论词时，这句话本身写明了哪个结论 */
function statementLabel(statement) {
  if (/非必中|不必中/.test(statement)) return '非必中';
  if (/^(本技能|技能)?(所有|全部|以下)?(的)?效果(均|都|皆)?必中/.test(statement) || /^本技能必中/.test(statement)) return '必中';
  // 「本技能miss无任何效果」：写了会 miss；「miss但不影响效果」两个结论都没写
  const missHarmless = /miss[^。；]{0,12}(不影响|无效|仍然|仍可|能正常|但)/.test(statement);
  if (!missHarmless && /miss|Miss|MISS|未命中|命中率|无法命中/.test(statement)) return '非必中';
  return '';
}

const hitLabel = skill => (skill.hit === '必中' || skill.hit === '非必中' ? skill.hit : '');

/**
 * 没有实测效果时的命中：官方描述开头的「必中 / 非必中」，或者 hit
 * textAccuracy 只算官方描述里写明的；hitAccuracy 是小程序标记
 */
function officialAccuracy(skill) {
  const match = String(skill.introduction || '').trim().match(/^(必中|非必中)(?:技能)?[。，,.!！]?\s*/);
  const hit = hitLabel(skill);
  return { textAccuracy: match ? `${match[1]}。` : '', hitAccuracy: hit ? `${hit}。` : '' };
}

/**
 * 技能的命中判定条；没有写明的返回空字符串
 * hitFallback：实测文本没写命中说明时，要不要用 hit
 */
function accuracyText(skill, { hitFallback = true } = {}) {
  const hit = hitLabel(skill);
  const { statement } = splitAccuracy(skill.effect);
  if (!statement) return hitFallback && hit ? `${hit}。` : '';
  // 结论词开头（「非必中，…」「首回合必中，…」）：原样照抄
  if (LABEL_RE.test(statement)) return statement;
  const leadIn = LEAD_IN.test(statement);
  // 句子里写了「非必中」就用「非必中」；只写了「必中」而 hit 是「非必中」时两个都照写
  const label = leadIn || /非必中|不必中/.test(statement) ? '非必中' : hit || statementLabel(statement);
  if (!label) return '';
  // 「以下效果均在命中后生效」就是「非必中」的另一种写法，不重复写；「本技能必中。」同理
  const bare = statement.replace(/^(?:本)?技能/, '') === `${label}。`;
  const detail = leadIn ? statement.replace(LEAD_IN, '').replace(/^[，,；;。\s]+/, '') : bare ? '' : statement;
  return detail ? `${label}，${detail}` : `${label}。`;
}

/**
 * 实测效果的判定条和正文段落。命中说明挪进判定条后不再出现在正文里；
 * 写了命中说明却定不了结论词（只有「若…则必中」、hit 也没写）时，句子留在正文里。
 */
function resolveAccuracy(skill, { hitFallback = true } = {}) {
  const split = splitAccuracy(skill.effect);
  const text = accuracyText(skill, { hitFallback });
  if (!text && split.statement) return { text: '', statement: '', paragraphs: String(skill.effect || '').split(/\n{2,}/).map(clean).filter(Boolean) };
  return { text, statement: split.statement, paragraphs: split.paragraphs };
}

/**
 * 写进知识库 skills.json 的 accuracy 字段：有实测看实测，没有实测看官方描述开头的结论词和 hit
 */
function skillAccuracy(skill) {
  if (skill.effect) return accuracyText(skill);
  const { textAccuracy, hitAccuracy } = officialAccuracy(skill);
  return textAccuracy || hitAccuracy;
}

module.exports = { splitAccuracy, accuracyText, resolveAccuracy, skillAccuracy, officialAccuracy };
