import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  BookMarked,
  CircleDashed,
  Quote,
  Sparkles,
} from "lucide-react";
import { Breadcrumbs } from "../components/Breadcrumbs";
import { CategoryIcon } from "../components/CategoryIcon";
import { CollectToggle } from "../components/CollectControls";
import {
  DishDiscovery,
  DishRecipeCard,
  QualityBadge,
  qualityCodeFromLabel,
} from "../components/DishDetailBlocks";
import { EntryCard } from "../components/EntryCard";
import { RarityMark } from "../components/RarityMark";
import { ErrorState, LoadingState } from "../components/States";
import { useApiResource } from "../lib/useApiResource";
import { useDocumentTitle } from "../lib/hooks";
import { useCollection } from "../lib/collection";
import { api, assetUrl } from "../lib/api";
import { formatNumber } from "../lib/format";

export function EntryPage() {
  const { categorySlug = "", entrySlug = "" } = useParams();
  const { data, error, loading, reload } = useApiResource(
    (signal) => api.entry(categorySlug, entrySlug, signal),
    [categorySlug, entrySlug],
  );
  const collection = useCollection(categorySlug);
  const [imageFailed, setImageFailed] = useState(false);
  useDocumentTitle(data?.name ?? "图鉴条目");

  if (loading) {
    return (
      <div className="page page--detail">
        <Breadcrumbs items={[{ label: "万象收藏", to: "/collection" }, { label: "翻页中" }]} />
        <LoadingState />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="page page--detail">
        <Breadcrumbs items={[{ label: "万象收藏", to: "/collection" }, { label: "未找到" }]} />
        <ErrorState message={error?.message ?? "这张图鉴还没有被收进来。"} onRetry={reload} />
        <div className="state__back">
          <Link to="/collection" className="text-link">
            <ArrowLeft size={15} /> 返回万象收藏
          </Link>
        </div>
      </div>
    );
  }

  const sourceLabel = data.source.label ?? "玩家整理";
  const sourceNote = data.source.note ?? "";
  const capturedAt = data.source.captured_at?.replaceAll("-", ".") ?? "";
  const isDish = data.category.slug === "dishes";
  const dishExtra = isDish ? data.extra : undefined;
  const visibleFacts = isDish
    ? data.facts.filter((fact) => fact.label !== "食材配方")
    : data.facts;

  return (
    <article className={`page page--detail accent-${data.category.accent}`}>
      <Breadcrumbs
        items={[
          { label: "万象收藏", to: "/collection" },
          { label: data.category.name, to: `/collection/${data.category.slug}` },
          { label: data.name },
        ]}
      />

      <section className="entry-detail__hero">
        <div className="entry-showcase">
          <span className="entry-showcase__number" aria-hidden="true">
            {data.number ?? "—"}
          </span>
          <span className="entry-showcase__ring" aria-hidden="true" />
          <span className="entry-showcase__ring entry-showcase__ring--two" aria-hidden="true" />
          {data.image && !imageFailed ? (
            <img
              className="entry-showcase__image"
              src={assetUrl(data.image)}
              alt={`${data.name}图鉴图片`}
              onError={() => setImageFailed(true)}
            />
          ) : (
            <span className="entry-showcase__fallback">
              <CategoryIcon name={data.category.icon} size={76} strokeWidth={1.1} />
            </span>
          )}
          <div className="entry-showcase__badges">
            {dishExtra?.rarity_label ? (
              <QualityBadge
                code={dishExtra.rarity_code ?? qualityCodeFromLabel(dishExtra.rarity_label)}
                label={`${dishExtra.rarity_label}品质`}
              />
            ) : (
              <span className="badge badge--rarity">
                <RarityMark value={data.rarity} />
              </span>
            )}
            {data.is_new ? <span className="badge badge--new">新</span> : null}
            {data.is_stub ? <span className="badge badge--stub">资料待补</span> : null}
          </div>
          <span className="entry-showcase__caption">
            {data.category.name} / {data.section.name}
            {data.group ? ` / ${data.group.name}` : ""}
          </span>
        </div>

        <div className="entry-detail__info">
          <p className="eyebrow">
            <BookMarked size={14} />
            COLLECTION ENTRY
            {data.number ? <span>No.{data.number}</span> : null}
          </p>
          <h1>{data.name}</h1>

          <div className="entry-detail__tags">
            {data.kind_label ? <span className="kind-pill kind-pill--large">{data.kind_label}</span> : null}
            {dishExtra?.rarity_label ? (
              <QualityBadge
                code={dishExtra.rarity_code ?? qualityCodeFromLabel(dishExtra.rarity_label)}
                label={`品质 · ${dishExtra.rarity_label}`}
              />
            ) : null}
            {dishExtra?.recipe?.score ? (
              <span className="kind-pill kind-pill--large">
                万象收藏积分 +{dishExtra.recipe.score}
              </span>
            ) : null}
          </div>

          <p className="entry-detail__summary">{data.summary}</p>

          {visibleFacts.length ? (
            <dl className={`fact-grid${isDish ? " fact-grid--dish" : ""}`}>
              {visibleFacts.map((fact) => (
                <div className="fact" key={`${fact.label}-${fact.value}`}>
                  <dt>{fact.label}</dt>
                  <dd>{fact.value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <div className="fact-empty">
              <CircleDashed size={19} />
              <div>
                <strong>设定资料待补</strong>
                <p>名称与外观已经确认，更多游戏内数值还在校对中。</p>
              </div>
            </div>
          )}

          <div className="entry-detail__actions">
            <Link to={`/collection/${data.category.slug}`} className="text-link">
              <ArrowLeft size={15} />
              回到{data.category.name}分册
            </Link>
            <Link to="/collection" className="text-link text-link--muted">
              万象收藏总览
              <ArrowUpRight size={14} />
            </Link>
          </div>

          {isDish ? (
            <CollectToggle
              checked={collection.has(data.slug)}
              onToggle={() => collection.toggle(data.slug)}
              collectedCount={collection.count}
              syncStatus={collection.status}
            />
          ) : null}
        </div>
      </section>

      <div className="entry-detail__body">
        <div className="entry-detail__main-col">
          {dishExtra?.discovery ? <DishDiscovery text={dishExtra.discovery} /> : null}

          <section className="entry-description">
            <p className="eyebrow">
              <Quote size={14} />
              FIELD DESCRIPTION
            </p>
            <h2>图鉴描述</h2>
            <blockquote>{data.description || "这一页的描述还没有写完。"}</blockquote>
          </section>

          {dishExtra ? (
            <DishRecipeCard
              categorySlug={data.category.slug}
              dishName={data.name}
              image={data.image}
              extra={dishExtra}
            />
          ) : null}
        </div>

        <aside className="entry-aside">
          <div className="entry-aside__block">
            <h2>资料来源</h2>
            <p className="entry-aside__source-label">{sourceLabel}</p>
            {sourceNote ? <p className="entry-aside__note">{sourceNote}</p> : null}
            {capturedAt ? (
              <p className="entry-aside__date">整理 / {capturedAt}</p>
            ) : null}
          </div>

          {data.tags.length ? (
            <div className="entry-aside__block">
              <h2>标签</h2>
              <div className="tag-list">
                {data.tags.map((tag) => (
                  <Link
                    className="tag"
                    to={`/search?q=${encodeURIComponent(tag)}`}
                    key={tag}
                  >
                    #{tag}
                  </Link>
                ))}
              </div>
            </div>
          ) : null}

          <div className="entry-aside__block entry-aside__block--status">
            <span className="status-dot" />
            <div>
              <strong>{data.is_stub ? "部分资料待补" : "资料已校对"}</strong>
              <p>
                {data.is_stub
                  ? "这页已有名称与外观，后续会继续补充游戏内数据。"
                  : "当前条目的基础信息来自游戏内图鉴页面。"}
              </p>
            </div>
          </div>
        </aside>
      </div>

      {data.related.length ? (
        <section className="related-section">
          <div className="related-section__head">
            <div>
              <p className="eyebrow">
                <Sparkles size={14} />
                SAME SHELF
              </p>
              <h2>同一层架子上</h2>
            </div>
            <span>{formatNumber(data.related.length)} 条相邻图鉴</span>
          </div>
          <div className="entry-grid entry-grid--related">
            {data.related.map((entry) => (
              <EntryCard entry={entry} key={`${entry.category.slug}-${entry.slug}`} />
            ))}
          </div>
        </section>
      ) : null}
    </article>
  );
}
