import { useState } from "react";
import { Link } from "react-router-dom";
import { CategoryIcon } from "./CategoryIcon";
import { RarityMark } from "./RarityMark";
import { assetUrl } from "../lib/api";
import { entryPath } from "../lib/format";
import type { EntrySummary } from "../lib/types";

/** 图鉴卡：像一页贴好的标本纸，图上、名在、字段成行。 */
export function SpecimenCard({ entry, index }: { entry: EntrySummary; index: number }) {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = entry.image && !imageFailed;

  return (
    <Link
      to={entryPath(entry.category.slug, entry.slug)}
      className={`specimen accent-${entry.category.accent}`}
      aria-label={`查看${entry.name}的图鉴详情`}
    >
      <div className="specimen__head">
        <span className="specimen__folio">
          {entry.number ? `No.${entry.number}` : String(index + 1).padStart(2, "0")}
        </span>
        <span className="specimen__badges">
          {entry.is_new ? <em className="badge badge--new">新</em> : null}
          {entry.is_stub ? <em className="badge badge--stub">待补</em> : null}
        </span>
      </div>

      <div className="specimen__art">
        <span className="specimen__halo" aria-hidden="true" />
        {showImage ? (
          <img
            src={assetUrl(entry.image)}
            alt={`${entry.name}图鉴图片`}
            loading="lazy"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <span className="specimen__fallback" aria-hidden="true">
            <CategoryIcon name={entry.category.icon} size={44} strokeWidth={1.2} />
          </span>
        )}
      </div>

      <div className="specimen__body">
        <div className="specimen__title-row">
          <h3>{entry.name}</h3>
          <RarityMark value={entry.rarity} />
        </div>
        <p className="specimen__meta">
          {entry.kind_label ? <span className="kind-pill">{entry.kind_label}</span> : null}
          <span>{entry.group?.name ?? entry.section.name}</span>
          <span className="specimen__meta-sep" aria-hidden="true">
            /
          </span>
          <span>{entry.section.name}</span>
        </p>
        <p className="specimen__summary">{entry.summary}</p>

        {entry.facts?.length ? (
          <dl className="specimen__facts">
            {entry.facts.slice(0, 3).map((item) => (
              <div key={`${item.label}-${item.value}`}>
                <dt>{item.label}</dt>
                <dd>{item.value}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="specimen__pending">字段待补 · 等待下一张图鉴照片</p>
        )}
      </div>
    </Link>
  );
}
