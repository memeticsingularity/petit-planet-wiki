import { ingredientSlotTitle, parseIngredientText } from "../lib/ingredients";

/** 以彩色胶囊展示配方：浅色=全稀有度通用，虚线带「类」=类别任选，紫/金=指定稀有度。 */
export function IngredientChips({
  text,
  compact = false,
}: {
  text: string;
  compact?: boolean;
}) {
  const slots = parseIngredientText(text);
  if (!slots.length) return <span className="ing-empty">待补</span>;
  return (
    <span className={`ing-chips${compact ? " ing-chips--compact" : ""}`}>
      {slots.map((slot, index) => {
        const cls = `ing-chip ing-chip--${slot.rarity}${
          slot.allCategories && slot.rarity === "any" ? " ing-chip--category" : ""
        }`;
        return (
          <span className={cls} key={`${slot.options[0]?.base}-${index}`} title={ingredientSlotTitle(slot)}>
            {slot.options.map((option, optIndex) => (
              <span className="ing-chip__opt" key={option.label}>
                {optIndex > 0 ? <em className="ing-chip__or">/</em> : null}
                {option.label}
              </span>
            ))}
            <i className="ing-chip__qty">×{slot.qty}</i>
          </span>
        );
      })}
    </span>
  );
}
