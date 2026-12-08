import { ArrowUpRight, BookOpen, Layers3, Sparkles } from "lucide-react";
import { Breadcrumbs } from "../components/Breadcrumbs";
import { CategoryCard } from "../components/CategoryCard";
import { ErrorState } from "../components/States";
import { useApiResource } from "../lib/useApiResource";
import { useDocumentTitle } from "../lib/hooks";
import { api } from "../lib/api";
import { formatNumber } from "../lib/format";

export function CollectionIndexPage() {
  useDocumentTitle("万象收藏");
  const { data, error, loading, reload } = useApiResource(
    (signal) => api.collections(signal),
    [],
  );

  const published = data?.categories.filter((category) => category.status === "published").length ?? 0;
  const planned = data?.categories.filter((category) => category.status === "planned").length ?? 0;

  return (
    <div className="page page--collection">
      <Breadcrumbs items={[{ label: "万象收藏" }]} />

      <section className="collection-hero">
        <div className="collection-hero__copy">
          <p className="eyebrow">
            <BookOpen size={14} />
            COLLECTION INDEX
          </p>
          <h1>
            把星球翻成
            <br />
            <span className="ink-accent">一页一页</span>的收藏。
          </h1>
          <p className="collection-hero__lead">
            植物、生物、菜肴，以及未来会加入的家具、服饰与杂物。
            每一个分类都按游戏内的章节整理，慢慢补齐，也慢慢变厚。
          </p>
          <div className="collection-hero__legend">
            <span>
              <i className="legend-dot legend-dot--open" /> 已开放 {published} 册
            </span>
            <span>
              <i className="legend-dot legend-dot--planned" /> 筹备中 {planned} 册
            </span>
          </div>
        </div>

        <aside className="collection-hero__panel" aria-label="收藏统计">
          <span className="collection-hero__stamp">
            <Sparkles size={16} />
            FIELD NOTES
          </span>
          <div className="collection-stat">
            <span className="collection-stat__icon">
              <BookOpen size={18} />
            </span>
            <div>
              <span>已收录图鉴</span>
              <strong>{data ? formatNumber(data.meta.entry_count) : "—"}</strong>
            </div>
          </div>
          <div className="collection-stat">
            <span className="collection-stat__icon">
              <Layers3 size={18} />
            </span>
            <div>
              <span>图鉴分类</span>
              <strong>{data ? data.meta.category_count : "—"}</strong>
            </div>
          </div>
          <div className="collection-hero__progress">
            <span style={{ width: `${data ? (published / data.meta.category_count) * 100 : 0}%` }} />
          </div>
          <p className="collection-hero__panel-note">
            「筹备中」的分类会先展示官方图鉴总数，不虚构条目内容。
          </p>
        </aside>
      </section>

      <section className="collection-list-section">
        <div className="collection-list-section__head">
          <div>
            <p className="eyebrow">ALL BOOKS</p>
            <h2>全部分类</h2>
          </div>
          <span className="collection-list-section__hint">
            点开一本，开始慢慢翻
            <ArrowUpRight size={15} />
          </span>
        </div>

        {error ? (
          <ErrorState message={error.message} onRetry={reload} />
        ) : (
          <div className="category-grid category-grid--index">
            {loading
              ? Array.from({ length: 6 }, (_, index) => (
                  <div className="category-card category-card--skeleton" key={index}>
                    <span className="skeleton skeleton--line" />
                    <span className="skeleton skeleton--title" />
                    <span className="skeleton skeleton--block" />
                  </div>
                ))
              : data?.categories.map((category, index) => (
                  <CategoryCard category={category} index={index} key={category.slug} />
                ))}
          </div>
        )}
      </section>

      <aside className="collection-footnote">
        <span className="collection-footnote__mark">*</span>
        <p>
          「收录」指本站已经整理并核对过的条目数，「图鉴」指游戏内该分类的官方总数。
          两者之间的差距，就是这本手账接下来要慢慢走的路。
        </p>
      </aside>
    </div>
  );
}
