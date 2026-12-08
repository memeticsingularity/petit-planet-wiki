import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  Info,
  Layers3,
  LockKeyhole,
  Sparkles,
} from "lucide-react";
import { Breadcrumbs } from "../components/Breadcrumbs";
import { CategoryIcon } from "../components/CategoryIcon";
import { EntryCard } from "../components/EntryCard";
import { EmptyState, ErrorState, LoadingState } from "../components/States";
import { useApiResource } from "../lib/useApiResource";
import { useDocumentTitle } from "../lib/hooks";
import { api, assetUrl } from "../lib/api";
import { formatNumber, percent } from "../lib/format";
import type { CategoryDetail, GroupSummary, SectionSummary } from "../lib/types";

function GroupBlock({
  group,
  entries,
}: {
  group: GroupSummary;
  entries: CategoryDetail["entries"];
}) {
  const metaValues = Object.entries(group.meta ?? {});

  return (
    <div className="group-block">
      <div className="group-block__head">
        <div className="group-block__title">
          <h3>{group.name}</h3>
          {metaValues.length ? (
            <div className="group-block__meta">
              {metaValues.map(([key, value]) => (
                <span className="meta-chip" title={`${key}：${value}`} key={key}>
                  {value}
                </span>
              ))}
            </div>
          ) : null}
        </div>
        <span className="group-block__count">
          {group.entry_count}
          <i>/</i>
          {group.total_count}
        </span>
      </div>

      {entries.length ? (
        <div className="entry-grid">
          {entries.map((entry) => (
            <EntryCard entry={entry} key={entry.slug} />
          ))}
        </div>
      ) : (
        <div className="group-empty">
          <span className="group-empty__dash" aria-hidden="true">
            · · ·
          </span>
          <p>这一组还没有收录条目，等下一张图鉴照片。</p>
          <span>{group.total_count} 个位置待填</span>
        </div>
      )}
    </div>
  );
}

function SectionBlock({
  section,
  entries,
  index,
}: {
  section: SectionSummary;
  entries: CategoryDetail["entries"];
  index: number;
}) {
  const groupedEntries = new Map<string, CategoryDetail["entries"]>();
  section.groups.forEach((group) => groupedEntries.set(group.slug, []));

  const ungrouped: CategoryDetail["entries"] = [];
  entries.forEach((entry) => {
    if (entry.group?.slug && groupedEntries.has(entry.group.slug)) {
      groupedEntries.get(entry.group.slug)?.push(entry);
    } else {
      ungrouped.push(entry);
    }
  });

  return (
    <section className="section-block" id={`section-${section.slug}`}>
      <header className="section-block__head">
        <div className="section-block__title">
          <span className="section-number">{String(index + 1).padStart(2, "0")}</span>
          <div>
            <p className="eyebrow">SECTION</p>
            <h2>{section.name}</h2>
            {section.description ? <p>{section.description}</p> : null}
          </div>
        </div>
        <div className="section-block__coverage">
          <div>
            <strong>{section.entry_count}</strong>
            <span>/ {formatNumber(section.total_count)}</span>
          </div>
          <div className="progress-track" aria-hidden="true">
            <span style={{ width: `${percent(section.entry_count, section.total_count)}%` }} />
          </div>
          <small>已收录 / 图鉴总数</small>
        </div>
      </header>

      <div className="section-block__body">
        {section.groups.map((group) => (
          <GroupBlock
            group={group}
            entries={groupedEntries.get(group.slug) ?? []}
            key={group.slug}
          />
        ))}

        {ungrouped.length ? (
          <GroupBlock
            group={{
              slug: `${section.slug}-ungrouped`,
              name: "其他条目",
              total_count: ungrouped.length,
              entry_count: ungrouped.length,
              meta: {},
            }}
            entries={ungrouped}
          />
        ) : null}

        {section.groups.length === 0 && ungrouped.length === 0 ? (
          <div className="group-empty">
            <span className="group-empty__dash" aria-hidden="true">
              · · ·
            </span>
            <p>这个章节还在整理中。</p>
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function CategoryPage() {
  const { slug = "" } = useParams();
  const { data, error, loading, reload } = useApiResource(
    (signal) => api.category(slug, signal),
    [slug],
  );
  const [activeSection, setActiveSection] = useState("all");
  const category = data?.category;
  useDocumentTitle(category?.name ?? "图鉴分类");

  useEffect(() => {
    setActiveSection("all");
  }, [slug]);

  const sections = useMemo(() => {
    if (!data) return [];
    if (activeSection === "all") return data.sections;
    return data.sections.filter((section) => section.slug === activeSection);
  }, [data, activeSection]);

  const entriesBySection = useMemo(() => {
    const map = new Map<string, CategoryDetail["entries"]>();
    data?.entries.forEach((entry) => {
      const list = map.get(entry.section.slug) ?? [];
      list.push(entry);
      map.set(entry.section.slug, list);
    });
    return map;
  }, [data]);

  const stubCount = data?.entries.filter((entry) => entry.is_stub).length ?? 0;

  if (loading) {
    return (
      <div className="page page--collection">
        <Breadcrumbs items={[{ label: "万象收藏", to: "/collection" }, { label: "翻页中" }]} />
        <LoadingState />
      </div>
    );
  }

  if (error || !data || !category) {
    return (
      <div className="page page--collection">
        <Breadcrumbs items={[{ label: "万象收藏", to: "/collection" }, { label: "未找到" }]} />
        <ErrorState message={error?.message ?? "没有找到这个分类。"} onRetry={reload} />
        <div className="state__back">
          <Link to="/collection" className="text-link">
            <ArrowLeft size={15} /> 返回万象收藏
          </Link>
        </div>
      </div>
    );
  }

  if (category.status === "planned") {
    return (
      <div className="page page--collection">
        <Breadcrumbs items={[{ label: "万象收藏", to: "/collection" }, { label: category.name }]} />
        <section className={`planned-page accent-${category.accent}`}>
          <span className="planned-page__icon">
            <CategoryIcon name={category.icon} size={34} />
          </span>
          <p className="eyebrow">COMING SOON</p>
          <h1>{category.name}分册，正在装订。</h1>
          <p>{category.description}</p>
          <div className="planned-page__stats">
            <span>
              官方图鉴 <strong>{formatNumber(category.total_count)}</strong>
            </span>
            <span>
              <LockKeyhole size={14} /> 条目整理中
            </span>
          </div>
          <Link to="/collection" className="button button--primary">
            先看看已开放的分册
            <ArrowUpRight size={17} />
          </Link>
        </section>
      </div>
    );
  }

  const sectionCount = data.sections.length;

  return (
    <div className="page page--collection">
      <Breadcrumbs items={[{ label: "万象收藏", to: "/collection" }, { label: category.name }]} />

      <section className={`category-hero accent-${category.accent}`}>
        <div className="category-hero__copy">
          <div className="category-hero__title-row">
            <span className="category-hero__icon">
              <CategoryIcon name={category.icon} size={30} />
            </span>
            <p className="eyebrow">COLLECTION · FIELD BOOK</p>
          </div>
          <h1>{category.name}</h1>
          <p className="category-hero__tagline">{category.tagline}</p>
          <p className="category-hero__desc">{category.description}</p>
          <div className="category-hero__meta">
            <span>
              <Layers3 size={14} /> {sectionCount} 个章节
            </span>
            <span>{formatNumber(data.entries.length)} 条已收录</span>
            <span>{stubCount} 条资料待补</span>
          </div>
        </div>

        <div className="category-hero__panel">
          {category.cover_image ? (
            <div className="category-hero__art" aria-hidden="true">
              <span className="category-hero__halo" />
              <img src={assetUrl(category.cover_image)} alt="" />
              <span className="category-hero__art-label">SPECIMEN · {category.name}</span>
            </div>
          ) : null}
          <div className="category-hero__stats">
            <div>
              <span>本站收录</span>
              <strong>{formatNumber(category.entry_count)}</strong>
            </div>
            <div>
              <span>官方图鉴</span>
              <strong>{formatNumber(category.total_count)}</strong>
            </div>
            <div>
              <span>已点亮</span>
              <strong>{percent(category.entry_count, category.total_count)}%</strong>
            </div>
          </div>
        </div>
      </section>

      <nav className="section-tabs" aria-label="按章节筛选">
        <span className="section-tabs__label">章节</span>
        <div className="section-tabs__scroll">
          <button
            type="button"
            className={activeSection === "all" ? "is-active" : ""}
            aria-pressed={activeSection === "all"}
            onClick={() => setActiveSection("all")}
          >
            全部
            <span>{data.entries.length}</span>
          </button>
          {data.sections.map((section) => (
            <button
              type="button"
              key={section.slug}
              className={activeSection === section.slug ? "is-active" : ""}
              aria-pressed={activeSection === section.slug}
              onClick={() => setActiveSection(section.slug)}
            >
              {section.name}
              <span>{section.entry_count}</span>
            </button>
          ))}
        </div>
      </nav>

      <p className="collection-note">
        <Info size={15} aria-hidden="true" />
        带有「待补」标记的条目，表示名称与外观已确认，但部分游戏内数值仍在校对。我们不会用猜测填满它。
      </p>

      <div className="section-list">
        {sections.length ? (
          sections.map((section) => (
            <SectionBlock
              section={section}
              entries={entriesBySection.get(section.slug) ?? []}
              index={data.sections.findIndex((item) => item.slug === section.slug)}
              key={section.slug}
            />
          ))
        ) : (
          <EmptyState
            title="这一册还没有内容"
            description="分类已经建好，第一张图鉴正在路上。"
            action={
              <Link to="/collection" className="button button--ghost">
                返回万象收藏
              </Link>
            }
          />
        )}
      </div>

      <div className="page-end-note">
        <Sparkles size={16} />
        <span>
          这一册还在慢慢变厚 · 收录 {data.entries.length} / {formatNumber(category.total_count)} 条
        </span>
      </div>
    </div>
  );
}
