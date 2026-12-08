import { Link } from "react-router-dom";
import { ArrowUpRight, LockKeyhole } from "lucide-react";
import { CategoryIcon } from "./CategoryIcon";
import { assetUrl } from "../lib/api";
import { categoryPath, formatNumber } from "../lib/format";
import type { CategorySummary } from "../lib/types";

export function CategoryCard({
  category,
  index,
}: {
  category: CategorySummary;
  index: number;
}) {
  const ready = category.status === "published";
  const content = (
    <>
      <span className="category-card__index">{String(index + 1).padStart(2, "0")}</span>
      <span className={`category-card__badge ${ready ? "is-ready" : "is-planned"}`}>
        {ready ? "已开放" : "筹备中"}
      </span>

      {category.cover_image ? (
        <span className="category-card__art" aria-hidden="true">
          <img src={assetUrl(category.cover_image)} alt="" loading="lazy" />
        </span>
      ) : null}

      <div className="category-card__content">
        <span className="category-card__icon">
          <CategoryIcon name={category.icon} size={22} />
        </span>
        <p className="category-card__eyebrow">
          {ready ? "COLLECTION OPEN" : "COMING SOON"}
        </p>
        <h3>{category.name}</h3>
        <p className="category-card__tagline">{category.tagline}</p>
      </div>

      <div className="category-card__footer">
        <span>
          {ready ? (
            <>
              收录 <strong>{formatNumber(category.entry_count)}</strong>
            </>
          ) : (
            "待收录"
          )}
          <i>/</i>
          图鉴 {formatNumber(category.total_count)}
        </span>
        <span className="category-card__arrow">
          {ready ? <ArrowUpRight size={18} /> : <LockKeyhole size={16} />}
        </span>
      </div>
    </>
  );

  if (!ready) {
    return (
      <div
        className={`category-card accent-${category.accent} is-planned`}
        aria-label={`${category.name}，筹备中`}
      >
        {content}
      </div>
    );
  }

  return (
    <Link
      to={categoryPath(category.slug)}
      className={`category-card accent-${category.accent}`}
      aria-label={`进入${category.name}图鉴，已收录 ${category.entry_count} 条`}
    >
      {content}
    </Link>
  );
}
