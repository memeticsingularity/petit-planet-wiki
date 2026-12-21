import { Link } from "react-router-dom";
import { ArrowDown, ArrowRight, Sparkles, UtensilsCrossed } from "lucide-react";
import type { DishExtra } from "../lib/types";
import { assetUrl } from "../lib/api";

const QUALITY_CLASS: Record<number, string> = {
  1: "q1",
  3: "q3",
  4: "q4",
  5: "q5",
  6: "q6",
};

/** BWIKI 品质色签：1 白 / 3 蓝 / 4 紫 / 5 金 / 6 奇迹。 */
export function QualityBadge({ code, label }: { code?: number; label?: string }) {
  if (!label) return null;
  return <span className={`quality-badge ${QUALITY_CLASS[code ?? 1] ?? "q1"}`}>{label}</span>;
}

export function qualityClass(code?: number): string {
  return QUALITY_CLASS[code ?? 1] ?? "q1";
}

export function qualityCodeFromLabel(label?: string): number {
  switch (label) {
    case "蓝色":
      return 3;
    case "紫色":
      return 4;
    case "金色":
      return 5;
    case "奇迹":
      return 6;
    default:
      return 1;
  }
}

/** 复刻 BWIKI 菜品详情页的「烹饪」流程卡：食材 → 厨具 → 成品与概率升阶。 */
export function DishRecipeCard({
  categorySlug,
  dishName,
  image,
  extra,
}: {
  categorySlug: string;
  dishName: string;
  image: string | null;
  extra: DishExtra;
}) {
  const recipe = extra.recipe;
  if (!recipe?.ingredients?.length && !recipe?.cookware) return null;
  return (
    <section className="dish-recipe" aria-label="烹饪配方">
      <header className="dish-recipe__head">
        <p className="eyebrow">
          <UtensilsCrossed size={14} /> COOKING RECIPE
        </p>
        <h2>烹饪配方</h2>
      </header>

      {recipe.ingredients?.length ? (
        <div className="dish-recipe__ingredients">
          {recipe.ingredients.map((ing, index) => (
            <span className="dish-recipe__ing-wrap" key={`${ing.name}-${index}`}>
              {index > 0 ? <span className="dish-recipe__plus">＋</span> : null}
              <span className="dish-recipe__ing">
                <b>{ing.name}</b>
                <i>×{ing.qty}</i>
              </span>
              {ing.any_rarity ? <span className="dish-recipe__any">全稀有度</span> : null}
            </span>
          ))}
        </div>
      ) : null}

      {recipe.ingredients?.length && recipe.cookware ? (
        <span className="dish-recipe__arrow">
          <ArrowDown size={14} />
        </span>
      ) : null}

      {recipe.cookware ? (
        <div className="dish-recipe__step">
          <span className="dish-recipe__utensil">{recipe.cookware}</span>
          <span className="dish-recipe__meta">
            {recipe.time ? `${recipe.time}` : null}
            {recipe.level ? ` · 烹饪能力 Lv.${recipe.level}` : null}
          </span>
        </div>
      ) : null}

      <span className="dish-recipe__arrow">
        <ArrowDown size={14} />
      </span>

      <div className="dish-recipe__result">
        <div className="dish-recipe__output">
          {image ? <img src={assetUrl(image)} alt="" loading="lazy" /> : null}
          <strong>〖{dishName}〗</strong>
        </div>
        <div className="dish-recipe__yield">
          {recipe.stamina ? <span>体力 +{recipe.stamina}</span> : null}
          {recipe.price ? <span>售价 {recipe.price} 碎钱</span> : null}
          {recipe.score ? <span>收藏积分 +{recipe.score}</span> : null}
        </div>
        {recipe.upgrade && recipe.upgrade_slug ? (
          <Link
            className="dish-recipe__upgrade"
            to={`/collection/${categorySlug}/${recipe.upgrade_slug}`}
          >
            <Sparkles size={13} /> 概率升阶：<b>{recipe.upgrade}</b>
            <ArrowRight size={12} />
          </Link>
        ) : null}
      </div>
    </section>
  );
}

/** BWIKI「首次探索」提示文本。 */
export function DishDiscovery({ text }: { text: string }) {
  return (
    <aside className="dish-discovery">
      <span className="dish-discovery__label">首次探索</span>
      <p>{text}</p>
    </aside>
  );
}
