/** 解析 BWIKI 食材配方文本，区分「全稀有度通用」「类别任选」「指定稀有度」。 */

export type IngredientRarity = "any" | "purple" | "gold";

export interface IngredientOption {
  label: string;
  base: string;
  rarity: IngredientRarity;
  isCategory: boolean;
}

export interface IngredientSlot {
  options: IngredientOption[];
  qty: string;
  rarity: IngredientRarity;
  allCategories: boolean;
}

const CATEGORY_WORDS = new Set([
  "蔬菜",
  "水果",
  "谷物",
  "鱼",
  "虾",
  "蟹",
  "素菜",
  "荤菜",
  "肉",
  "蘑菇",
  "海鲜",
  "贝类",
  "淡水鱼",
  "鲜花",
  "蛋",
]);

function stripRarity(raw: string): { base: string; rarity: IngredientRarity } {
  if (raw.startsWith("紫色")) return { base: raw.slice(2), rarity: "purple" };
  if (raw.startsWith("金色")) return { base: raw.slice(2), rarity: "gold" };
  return { base: raw, rarity: "any" };
}

function isCategoryName(base: string): boolean {
  if (CATEGORY_WORDS.has(base)) return true;
  return /^(红色|黄色|绿色|蓝色|紫色)?(水果|蔬菜)$/.test(base) || /谷物$|海鲜$|贝类$/.test(base);
}

/** 把「土豆 ×1 ＋ 紫色茄子 ×1」或「水果/鲜花 ×1」解析成结构化槽位。 */
export function parseIngredientText(text: string): IngredientSlot[] {
  if (!text || text === "待补") return [];
  return text
    .split(/\s*＋\s*|\s*、\s*/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const match = /^(.*?)\s*×\s*(\d+)$/.exec(part);
      const rawName = (match ? match[1] : part).trim();
      const qty = match ? match[2] : "1";
      const options = rawName.split("/").map((piece) => {
        const { base, rarity } = stripRarity(piece.trim());
        const category = isCategoryName(base);
        const prefix = rarity === "purple" ? "紫色" : rarity === "gold" ? "金色" : "";
        const display = category && !base.endsWith("类") ? `${base}类` : base;
        return {
          base,
          rarity,
          isCategory: category,
          label: `${prefix}${display}`,
        };
      });
      const rarity: IngredientRarity = options.some((o) => o.rarity === "purple")
        ? "purple"
        : options.some((o) => o.rarity === "gold")
          ? "gold"
          : "any";
      return {
        options,
        qty,
        rarity,
        allCategories: options.every((o) => o.isCategory),
      };
    });
}

export function ingredientSlotTitle(slot: IngredientSlot): string {
  const names = slot.options.map((o) => `${o.label} ×${slot.qty}`).join(" 或 ");
  if (slot.rarity === "purple") return `${names}（需紫色品质）`;
  if (slot.rarity === "gold") return `${names}（需金色品质）`;
  if (slot.allCategories) return `${names}（该类别任意稀有度均可）`;
  return `${names}（全稀有度通用）`;
}
