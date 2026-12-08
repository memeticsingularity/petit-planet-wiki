import { useState } from "react";
import { Link } from "react-router-dom";
import { Sprout } from "lucide-react";
import { CategoryIcon } from "./CategoryIcon";
import { RarityMark } from "./RarityMark";
import { assetUrl } from "../lib/api";
import { entryPath } from "../lib/format";
import type { EntrySummary } from "../lib/types";

export function EntryCard({ entry }: { entry: EntrySummary }) {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = entry.image && !imageFailed;

  return (
    <Link
      to={entryPath(entry.category.slug, entry.slug)}
      className={`entry-card accent-${entry.category.accent}`}
      aria-label={`查看${entry.name}的图鉴详情`}
    >
      <div className="entry-card__art">
        <span className="entry-card__glow" aria-hidden="true" />
        {showImage ? (
          <img
            src={assetUrl(entry.image)}
            alt={`${entry.name}图鉴图片`}
            loading="lazy"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <span className="entry-card__fallback" aria-hidden="true">
            <CategoryIcon name={entry.category.icon} size={44} strokeWidth={1.2} />
          </span>
        )}
        <span className="entry-card__badges">
          {entry.is_new ? <em className="badge badge--new">新</em> : null}
          {entry.is_stub ? (
            <em className="badge badge--stub" title="部分资料仍在补充">
              待补
            </em>
          ) : null}
        </span>
        {entry.number ? <span className="entry-card__number">No.{entry.number}</span> : null}
      </div>

      <div className="entry-card__body">
        <div className="entry-card__title">
          <h3>{entry.name}</h3>
          <RarityMark value={entry.rarity} />
        </div>
        <div className="entry-card__meta">
          {entry.kind_label ? <span className="kind-pill">{entry.kind_label}</span> : null}
          <span>{entry.group?.name ?? entry.section.name}</span>
        </div>
      </div>
    </Link>
  );
}

export function EntryCardSkeleton() {
  return (
    <div className="entry-card entry-card--skeleton" aria-hidden="true">
      <div className="entry-card__art">
        <span className="skeleton skeleton--art" />
      </div>
      <div className="entry-card__body">
        <span className="skeleton skeleton--title" />
        <span className="skeleton skeleton--meta" />
      </div>
    </div>
  );
}

/** 首页 / 分类页在空数据时使用的装饰性占位图。 */
export function CategoryEmptyArt() {
  return (
    <span className="category-empty-art" aria-hidden="true">
      <Sprout size={28} />
    </span>
  );
}
