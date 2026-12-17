/**
 * 洛克王国宠物种族值（从官方论坛资料卡图片 OCR 提取，自动生成，请勿手动编辑）
 * 生成脚本：scripts/scrape-roco-stats.js
 * 数据来源：public/roco-cards 资料卡图片
 *
 * hp=精力 atk=物攻 def=物防 spAtk=魔攻 spDef=魔防 speed=速度
 */
export interface PetStats {
  /** 精力 */
  hp: number;
  /** 物攻 */
  atk: number;
  /** 物防 */
  def: number;
  /** 魔攻 */
  spAtk: number;
  /** 魔防 */
  spDef: number;
  /** 速度 */
  speed: number;
}

/** 宠物 ID -> 种族值 */
export const petStats: Record<number, PetStats> = {
  24: { hp: 161, atk: 150, def: 136, spAtk: 85, spDef: 139, speed: 120 },
  2030: { hp: 166, atk: 82, def: 133, spAtk: 151, spDef: 133, speed: 121 },
  2235: { hp: 160, atk: 145, def: 129, spAtk: 145, spDef: 130, speed: 132 },
  2290: { hp: 163, atk: 145, def: 135, spAtk: 125, spDef: 139, speed: 125 },
  2302: { hp: 147, atk: 145, def: 133, spAtk: 85, spDef: 95, speed: 110 },
  2315: { hp: 164, atk: 87, def: 132, spAtk: 132, spDef: 146, speed: 133 },
  2328: { hp: 152, atk: 150, def: 138, spAtk: 102, spDef: 135, speed: 125 },
  2330: { hp: 155, atk: 145, def: 141, spAtk: 78, spDef: 148, speed: 120 },
  2335: { hp: 136, atk: 90, def: 124, spAtk: 124, spDef: 152, speed: 78 },
  2344: { hp: 160, atk: 78, def: 129, spAtk: 132, spDef: 135, speed: 113 },
  2348: { hp: 152, atk: 102, def: 128, spAtk: 142, spDef: 135, speed: 99 },
  2368: { hp: 150, atk: 102, def: 133, spAtk: 138, spDef: 135, speed: 132 },
  2374: { hp: 142, atk: 103, def: 127, spAtk: 139, spDef: 130, speed: 119 },
  2379: { hp: 160, atk: 103, def: 138, spAtk: 158, spDef: 136, speed: 135 },
  2396: { hp: 158, atk: 107, def: 137, spAtk: 150, spDef: 142, speed: 116 },
  2419: { hp: 158, atk: 102, def: 143, spAtk: 152, spDef: 145, speed: 125 },
  2427: { hp: 155, atk: 143, def: 130, spAtk: 102, spDef: 134, speed: 138 },
  2431: { hp: 145, atk: 105, def: 135, spAtk: 126, spDef: 135, speed: 125 },
  2449: { hp: 160, atk: 100, def: 135, spAtk: 148, spDef: 135, speed: 135 },
  2456: { hp: 170, atk: 165, def: 138, spAtk: 119, spDef: 135, speed: 78 },
  2527: { hp: 158, atk: 138, def: 130, spAtk: 120, spDef: 128, speed: 103 },
  2528: { hp: 158, atk: 101, def: 138, spAtk: 136, spDef: 135, speed: 131 },
  2542: { hp: 148, atk: 146, def: 137, spAtk: 88, spDef: 126, speed: 112 },
  2544: { hp: 142, atk: 130, def: 132, spAtk: 101, spDef: 133, speed: 132 },
  2549: { hp: 155, atk: 146, def: 134, spAtk: 100, spDef: 133, speed: 142 },
  2559: { hp: 165, atk: 129, def: 139, spAtk: 99, spDef: 140, speed: 128 },
  2560: { hp: 157, atk: 85, def: 135, spAtk: 152, spDef: 137, speed: 135 },
  2578: { hp: 150, atk: 96, def: 130, spAtk: 140, spDef: 132, speed: 130 },
  2579: { hp: 145, atk: 112, def: 139, spAtk: 155, spDef: 138, speed: 77 },
  2584: { hp: 170, atk: 87, def: 138, spAtk: 150, spDef: 135, speed: 61 },
  2585: { hp: 158, atk: 151, def: 143, spAtk: 100, spDef: 140, speed: 137 },
  2588: { hp: 151, atk: 134, def: 130, spAtk: 108, spDef: 133, speed: 123 },
  2628: { hp: 166, atk: 88, def: 135, spAtk: 132, spDef: 136, speed: 110 },
  2629: { hp: 162, atk: 144, def: 137, spAtk: 101, spDef: 135, speed: 129 },
  2655: { hp: 149, atk: 152, def: 133, spAtk: 92, spDef: 127, speed: 142 },
  2661: { hp: 152, atk: 149, def: 133, spAtk: 73, spDef: 131, speed: 133 },
  2665: { hp: 159, atk: 90, def: 132, spAtk: 150, spDef: 133, speed: 127 },
  2675: { hp: 162, atk: 114, def: 131, spAtk: 148, spDef: 139, speed: 128 },
  2689: { hp: 166, atk: 156, def: 136, spAtk: 76, spDef: 136, speed: 136 },
  2696: { hp: 163, atk: 90, def: 135, spAtk: 151, spDef: 136, speed: 126 },
  2768: { hp: 165, atk: 150, def: 138, spAtk: 77, spDef: 138, speed: 140 },
  2791: { hp: 158, atk: 147, def: 120, spAtk: 100, spDef: 145, speed: 140 },
  2792: { hp: 152, atk: 92, def: 140, spAtk: 146, spDef: 131, speed: 139 },
  2806: { hp: 136, atk: 97, def: 156, spAtk: 157, spDef: 147, speed: 132 },
  2810: { hp: 165, atk: 158, def: 147, spAtk: 101, spDef: 144, speed: 123 },
  2811: { hp: 158, atk: 101, def: 138, spAtk: 136, spDef: 135, speed: 131 },
  2817: { hp: 155, atk: 72, def: 142, spAtk: 148, spDef: 129, speed: 133 },
  2824: { hp: 154, atk: 85, def: 135, spAtk: 152, spDef: 126, speed: 128 },
  2825: { hp: 168, atk: 96, def: 156, spAtk: 142, spDef: 120, speed: 130 },
  2881: { hp: 143, atk: 149, def: 135, spAtk: 87, spDef: 121, speed: 125 },
  2887: { hp: 161, atk: 147, def: 143, spAtk: 82, spDef: 138, speed: 128 },
  2889: { hp: 162, atk: 101, def: 139, spAtk: 148, spDef: 135, speed: 140 },
  2908: { hp: 162, atk: 91, def: 131, spAtk: 151, spDef: 139, speed: 123 },
  2920: { hp: 163, atk: 80, def: 144, spAtk: 146, spDef: 139, speed: 118 },
  2928: { hp: 168, atk: 88, def: 140, spAtk: 151, spDef: 142, speed: 131 },
  2930: { hp: 168, atk: 103, def: 132, spAtk: 151, spDef: 136, speed: 116 },
  2949: { hp: 157, atk: 94, def: 140, spAtk: 157, spDef: 141, speed: 131 },
  2956: { hp: 156, atk: 142, def: 131, spAtk: 142, spDef: 134, speed: 129 },
  2962: { hp: 160, atk: 145, def: 142, spAtk: 145, spDef: 142, speed: 128 },
  2980: { hp: 165, atk: 155, def: 137, spAtk: 100, spDef: 137, speed: 133 },
  2982: { hp: 153, atk: 146, def: 117, spAtk: 83, spDef: 121, speed: 131 },
  2985: { hp: 158, atk: 92, def: 135, spAtk: 150, spDef: 148, speed: 133 },
  2991: { hp: 153, atk: 93, def: 131, spAtk: 138, spDef: 136, speed: 110 },
  3004: { hp: 160, atk: 151, def: 134, spAtk: 88, spDef: 137, speed: 126 },
  3018: { hp: 168, atk: 80, def: 135, spAtk: 150, spDef: 133, speed: 128 },
  3019: { hp: 160, atk: 150, def: 135, spAtk: 80, spDef: 135, speed: 127 },
  3021: { hp: 165, atk: 153, def: 132, spAtk: 94, spDef: 132, speed: 118 },
  3031: { hp: 164, atk: 104, def: 131, spAtk: 150, spDef: 136, speed: 135 },
  3039: { hp: 165, atk: 150, def: 136, spAtk: 100, spDef: 139, speed: 130 },
  3081: { hp: 166, atk: 84, def: 133, spAtk: 151, spDef: 136, speed: 131 },
  3092: { hp: 162, atk: 105, def: 142, spAtk: 146, spDef: 142, speed: 132 },
  3095: { hp: 147, atk: 145, def: 133, spAtk: 85, spDef: 95, speed: 110 },
  3103: { hp: 155, atk: 155, def: 135, spAtk: 99, spDef: 138, speed: 126 },
  3109: { hp: 155, atk: 70, def: 138, spAtk: 145, spDef: 138, speed: 120 },
  3116: { hp: 160, atk: 150, def: 138, spAtk: 80, spDef: 135, speed: 135 },
  3117: { hp: 162, atk: 150, def: 133, spAtk: 93, spDef: 137, speed: 117 },
  3124: { hp: 165, atk: 150, def: 137, spAtk: 99, spDef: 135, speed: 125 },
  3130: { hp: 170, atk: 60, def: 128, spAtk: 145, spDef: 128, speed: 125 },
  3138: { hp: 160, atk: 79, def: 136, spAtk: 150, spDef: 139, speed: 136 },
  3139: { hp: 159, atk: 155, def: 137, spAtk: 82, spDef: 135, speed: 132 },
  3141: { hp: 155, atk: 146, def: 131, spAtk: 80, spDef: 133, speed: 137 },
  3142: { hp: 155, atk: 80, def: 130, spAtk: 148, spDef: 130, speed: 120 },
  3144: { hp: 160, atk: 60, def: 138, spAtk: 150, spDef: 138, speed: 120 },
  3152: { hp: 165, atk: 140, def: 169, spAtk: 70, spDef: 169, speed: 130 },
  3159: { hp: 160, atk: 135, def: 138, spAtk: 150, spDef: 138, speed: 128 },
  3164: { hp: 170, atk: 51, def: 140, spAtk: 155, spDef: 144, speed: 138 },
  3166: { hp: 160, atk: 155, def: 145, spAtk: 50, spDef: 128, speed: 130 },
  3167: { hp: 165, atk: 155, def: 120, spAtk: 51, spDef: 145, speed: 130 },
  3171: { hp: 190, atk: 55, def: 130, spAtk: 170, spDef: 133, speed: 125 },
  3172: { hp: 166, atk: 155, def: 141, spAtk: 100, spDef: 141, speed: 139 },
  3174: { hp: 175, atk: 180, def: 150, spAtk: 70, spDef: 132, speed: 130 },
  3201: { hp: 160, atk: 50, def: 138, spAtk: 150, spDef: 133, speed: 127 },
  3219: { hp: 168, atk: 75, def: 139, spAtk: 150, spDef: 133, speed: 140 },
  3220: { hp: 160, atk: 155, def: 139, spAtk: 70, spDef: 133, speed: 135 },
  3225: { hp: 170, atk: 153, def: 143, spAtk: 100, spDef: 131, speed: 130 },
  3226: { hp: 169, atk: 154, def: 131, spAtk: 89, spDef: 143, speed: 134 },
  3238: { hp: 165, atk: 150, def: 125, spAtk: 66, spDef: 120, speed: 130 },
  3244: { hp: 165, atk: 61, def: 140, spAtk: 148, spDef: 133, speed: 135 },
  3249: { hp: 160, atk: 136, def: 131, spAtk: 145, spDef: 130, speed: 133 },
  3257: { hp: 163, atk: 150, def: 139, spAtk: 90, spDef: 120, speed: 127 },
  3260: { hp: 148, atk: 60, def: 144, spAtk: 151, spDef: 139, speed: 123 },
  3261: { hp: 159, atk: 150, def: 137, spAtk: 61, spDef: 130, speed: 128 },
  3262: { hp: 165, atk: 115, def: 141, spAtk: 150, spDef: 140, speed: 135 },
  3266: { hp: 100, atk: 100, def: 100, spAtk: 50, spDef: 100, speed: 100 },
  3277: { hp: 160, atk: 148, def: 135, spAtk: 66, spDef: 132, speed: 110 },
  3285: { hp: 166, atk: 70, def: 135, spAtk: 150, spDef: 133, speed: 130 },
  3294: { hp: 159, atk: 106, def: 125, spAtk: 151, spDef: 135, speed: 135 },
  3297: { hp: 160, atk: 70, def: 138, spAtk: 151, spDef: 134, speed: 132 },
  3298: { hp: 160, atk: 151, def: 131, spAtk: 35, spDef: 135, speed: 115 },
  3300: { hp: 158, atk: 140, def: 155, spAtk: 65, spDef: 135, speed: 85 },
  3306: { hp: 170, atk: 52, def: 132, spAtk: 150, spDef: 132, speed: 100 },
  3307: { hp: 160, atk: 81, def: 130, spAtk: 150, spDef: 132, speed: 131 },
  3308: { hp: 168, atk: 70, def: 138, spAtk: 140, spDef: 148, speed: 125 },
  3309: { hp: 161, atk: 156, def: 139, spAtk: 66, spDef: 135, speed: 135 },
  3313: { hp: 150, atk: 145, def: 125, spAtk: 50, spDef: 128, speed: 130 },
  3316: { hp: 160, atk: 155, def: 148, spAtk: 77, spDef: 135, speed: 125 },
  3317: { hp: 158, atk: 62, def: 130, spAtk: 158, spDef: 136, speed: 128 },
  3330: { hp: 155, atk: 60, def: 131, spAtk: 164, spDef: 142, speed: 137 },
  3332: { hp: 175, atk: 50, def: 131, spAtk: 145, spDef: 145, speed: 120 },
  3338: { hp: 168, atk: 70, def: 140, spAtk: 142, spDef: 134, speed: 126 },
  3339: { hp: 168, atk: 30, def: 130, spAtk: 145, spDef: 130, speed: 125 },
  3349: { hp: 160, atk: 140, def: 130, spAtk: 80, spDef: 135, speed: 128 },
  3351: { hp: 160, atk: 50, def: 130, spAtk: 145, spDef: 130, speed: 130 },
  3355: { hp: 155, atk: 66, def: 135, spAtk: 145, spDef: 133, speed: 130 },
  3361: { hp: 199, atk: 129, def: 159, spAtk: 59, spDef: 139, speed: 59 },
  3362: { hp: 165, atk: 100, def: 140, spAtk: 150, spDef: 140, speed: 144 },
  3366: { hp: 161, atk: 155, def: 135, spAtk: 101, spDef: 123, speed: 135 },
  3368: { hp: 168, atk: 30, def: 130, spAtk: 145, spDef: 130, speed: 125 },
  3374: { hp: 168, atk: 150, def: 133, spAtk: 60, spDef: 132, speed: 133 },
  3380: { hp: 162, atk: 155, def: 135, spAtk: 55, spDef: 136, speed: 128 },
  3381: { hp: 145, atk: 105, def: 135, spAtk: 126, spDef: 135, speed: 125 },
  3390: { hp: 166, atk: 65, def: 132, spAtk: 150, spDef: 135, speed: 115 },
  3391: { hp: 162, atk: 76, def: 132, spAtk: 146, spDef: 134, speed: 125 },
  3392: { hp: 150, atk: 60, def: 144, spAtk: 151, spDef: 139, speed: 123 },
  3402: { hp: 159, atk: 65, def: 137, spAtk: 151, spDef: 142, speed: 120 },
  3403: { hp: 155, atk: 150, def: 129, spAtk: 50, spDef: 136, speed: 104 },
  3406: { hp: 175, atk: 142, def: 132, spAtk: 128, spDef: 115, speed: 111 },
  3407: { hp: 165, atk: 60, def: 138, spAtk: 155, spDef: 135, speed: 144 },
  3409: { hp: 135, atk: 130, def: 120, spAtk: 120, spDef: 120, speed: 80 },
  3410: { hp: 162, atk: 155, def: 131, spAtk: 60, spDef: 129, speed: 126 },
  3420: { hp: 160, atk: 80, def: 132, spAtk: 151, spDef: 132, speed: 128 },
  3422: { hp: 167, atk: 60, def: 135, spAtk: 155, spDef: 135, speed: 128 },
  3423: { hp: 167, atk: 60, def: 135, spAtk: 155, spDef: 135, speed: 128 },
  3431: { hp: 155, atk: 50, def: 130, spAtk: 145, spDef: 130, speed: 130 },
  3432: { hp: 155, atk: 50, def: 132, spAtk: 150, spDef: 130, speed: 128 },
  3447: { hp: 166, atk: 60, def: 142, spAtk: 150, spDef: 142, speed: 126 },
  3448: { hp: 160, atk: 155, def: 133, spAtk: 50, spDef: 133, speed: 120 },
};

/** 获取某只宠物的种族值 */
export function getPetStats(petId: number): PetStats | undefined {
  return petStats[petId];
}

/** 计算种族值总和 */
export function getPetStatsTotal(petId: number): number | undefined {
  const s = petStats[petId];
  if (!s) return undefined;
  return s.hp + s.atk + s.def + s.spAtk + s.spDef + s.speed;
}
