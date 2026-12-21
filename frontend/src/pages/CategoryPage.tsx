import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Check,
  Info,
  LayoutGrid,
  LockKeyhole,
  Rows3,
  Sparkles,
  X,
} from "lucide-react";
import { Breadcrumbs } from "../components/Breadcrumbs";
import { CategoryIcon } from "../components/CategoryIcon";
import { CatalogFilters } from "../components/CatalogFilters";
import { CollectionBar } from "../components/CollectControls";
import type { CollectView } from "../components/CollectControls";
import { CollectionToc } from "../components/CollectionToc";
import { EntryTable } from "../components/EntryTable";
import type { SortState } from "../components/EntryTable";
import { Pagination } from "../components/Pagination";
import { SpecimenCard } from "../components/SpecimenCard";
import { EmptyState, ErrorState, LoadingState } from "../components/States";
import { useApiResource } from "../lib/useApiResource";
import { useDocumentTitle } from "../lib/hooks";
import { useCollection } from "../lib/collection";
import { api } from "../lib/api";
import { formatNumber, percent } from "../lib/format";
import {
  applyCatalogFilters,
  buildCatalogConfig,
  countActiveFilters,
  emptyCatalogState,
  searchScore,
} from "../lib/catalog";
import type { CatalogState, FilterDef, ViewMode } from "../lib/catalog";
import type { EntrySummary, SectionSummary } from "../lib/types";

const ORDER_LABEL: Record<string, string> = {
  section: "章节顺序",
  rarity: "稀有度",
  name: "名称",
  number: "图鉴编号",
  facts: "资料数量",
};

/** 给条目补一个原始次序，便于稳定排序。 */
type IndexedEntry = EntrySummary & { sort_index: number };

function compareEntries(
  a: IndexedEntry,
  b: IndexedEntry,
  sort: SortState | null,
  sectionOrder: Map<string, number>,
  groupOrder: Map<string, number>,
): number {
  if (!sort) {
    return (
      (sectionOrder.get(a.section.slug) ?? 0) - (sectionOrder.get(b.section.slug) ?? 0) ||
      (groupOrder.get(`${a.section.slug}/${a.group?.slug ?? ""}`) ?? 0) -
        (groupOrder.get(`${b.section.slug}/${b.group?.slug ?? ""}`) ?? 0) ||
      a.sort_index - b.sort_index
    );
  }

  const direction = sort.direction === "asc" ? 1 : -1;
  let result = 0;
  switch (sort.key) {
    case "name":
      result = a.name.localeCompare(b.name, "zh-Hans-CN");
      break;
    case "rarity":
      result = a.rarity - b.rarity;
      break;
    case "number":
      result = (a.number ?? "999").localeCompare(b.number ?? "999");
      break;
    case "facts":
      result = a.facts.length - b.facts.length;
      break;
    case "section":
      result =
        (sectionOrder.get(a.section.slug) ?? 0) - (sectionOrder.get(b.section.slug) ?? 0);
      break;
    default:
      result = 0;
  }
  return result * direction;
}

function SectionGroups({
  section,
  entries,
  startIndex,
  collect,
}: {
  section: SectionSummary;
  entries: IndexedEntry[];
  startIndex: number;
  collect?: { has: (slug: string) => boolean; toggle: (slug: string) => void };
}) {
  const grouped = new Map<string, IndexedEntry[]>();
  section.groups.forEach((group) => grouped.set(group.slug, []));
  const ungrouped: IndexedEntry[] = [];

  entries.forEach((entry) => {
    const bucket = entry.group?.slug ? grouped.get(entry.group.slug) : undefined;
    if (bucket) bucket.push(entry);
    else ungrouped.push(entry);
  });

  let runningIndex = startIndex;

  return (
    <>
      {section.groups.map((group) => {
        const groupEntries = grouped.get(group.slug) ?? [];
        if (!groupEntries.length) return null;
        const offset = runningIndex;
        runningIndex += groupEntries.length;
        return (
          <div className="specimen-group" id={`group-${group.slug}`} key={group.slug}>
            <header className="specimen-group__head">
              <h3>{group.name}</h3>
              <div className="specimen-group__meta">
                {Object.entries(group.meta ?? {}).map(([key, value]) => (
                  <span className="meta-chip" key={key}>
                    {value}
                  </span>
                ))}
              </div>
              <span className="specimen-group__count">
                {group.entry_count}
                <i>/</i>
                {group.total_count}
              </span>
            </header>
            <div className="specimen-grid">
              {groupEntries.map((entry, index) => (
                <SpecimenCard
                  entry={entry}
                  index={offset + index}
                  key={entry.slug}
                  collect={
                    collect
                      ? { checked: collect.has(entry.slug), onToggle: () => collect.toggle(entry.slug) }
                      : undefined
                  }
                />
              ))}
            </div>
          </div>
        );
      })}

      {ungrouped.length ? (
        <div className="specimen-group">
          <header className="specimen-group__head">
            <h3>其他条目</h3>
            <span className="specimen-group__count">{ungrouped.length}</span>
          </header>
          <div className="specimen-grid">
            {ungrouped.map((entry, index) => (
              <SpecimenCard
                entry={entry}
                index={runningIndex + index}
                key={entry.slug}
                collect={
                  collect
                    ? { checked: collect.has(entry.slug), onToggle: () => collect.toggle(entry.slug) }
                    : undefined
                }
              />
            ))}
          </div>
        </div>
      ) : null}
    </>
  );
}

export function CategoryPage() {
  const { slug = "" } = useParams();
  const { data, error, loading, reload } = useApiResource(
    (signal) => api.category(slug, signal),
    [slug],
  );
  const category = data?.category;
  useDocumentTitle(category?.name ?? "图鉴分类");

  const [state, setState] = useState<CatalogState>(() => {
    const q = new URLSearchParams(window.location.search).get("q");
    return q ? { ...emptyCatalogState(), query: q } : emptyCatalogState();
  });
  const [view, setView] = useState<ViewMode>("gallery");
  const [sort, setSort] = useState<SortState | null>(null);
  const [activeSection, setActiveSection] = useState("all");
  const [collectView, setCollectView] = useState<CollectView>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const sectionRefs = useRef(new Map<string, HTMLElement>());
  const pendingSectionJump = useRef<string | null>(null);
  const collection = useCollection(slug);
  const isDishBook = slug === "dishes";

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q");
    setState(q ? { ...emptyCatalogState(), query: q } : emptyCatalogState());
    setSort(null);
    setActiveSection("all");
    setCollectView("all");
    setPage(1);
  }, [slug]);

  useEffect(() => {
    setPage(1);
  }, [state, sort, pageSize]);

  const config = useMemo(
    () =>
      data
        ? buildCatalogConfig(slug, data.entries, data.sections)
        : buildCatalogConfig(slug, [], []),
    [data, slug],
  );

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("view");
    setView(requested === "table" || requested === "gallery" ? requested : config.defaultView);
  }, [config.defaultView]);

  const indexedEntries = useMemo<IndexedEntry[]>(
    () => (data?.entries ?? []).map((entry, index) => ({ ...entry, sort_index: index })),
    [data],
  );

  const sectionOrder = useMemo(() => {
    const map = new Map<string, number>();
    data?.sections.forEach((section, index) => map.set(section.slug, index));
    return map;
  }, [data]);

  const groupOrder = useMemo(() => {
    const map = new Map<string, number>();
    data?.sections.forEach((section) => {
      section.groups.forEach((group, index) => {
        map.set(`${section.slug}/${group.slug}`, index);
      });
    });
    return map;
  }, [data]);

  const filtered = useMemo(() => {
    const matched = applyCatalogFilters(indexedEntries, state, config.filters) as IndexedEntry[];
    if (!isDishBook || collectView === "all") return matched;
    const wantDone = collectView === "done";
    return matched.filter((entry) => collection.has(entry.slug) === wantDone);
  }, [indexedEntries, state, config.filters, isDishBook, collectView, collection]);

  const filteredDone = useMemo(
    () => filtered.filter((entry) => collection.has(entry.slug)).length,
    [filtered, collection],
  );

  const searchNeedle = state.query.trim().toLowerCase();
  const sorted = useMemo(() => {
    const list = [...filtered];
    if (searchNeedle && !sort) {
      // 有搜索词且未手动指定排序时，按相关度排列（菜名命中优先），同分保持原章节次序
      return list
        .map((entry, index) => ({ entry, index, score: searchScore(entry, searchNeedle) }))
        .sort((a, b) => b.score - a.score || a.index - b.index)
        .map(({ entry }) => entry);
    }
    return list.sort((a, b) => compareEntries(a, b, sort, sectionOrder, groupOrder));
  }, [filtered, sort, sectionOrder, groupOrder, searchNeedle]);

  const sectionsWithEntries = useMemo(
    () =>
      (data?.sections ?? []).filter((section) =>
        filtered.some((entry) => entry.section.slug === section.slug),
      ),
    [data, filtered],
  );

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pagedEntries = useMemo(
    () => sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [sorted, currentPage, pageSize],
  );
  const pagedSections = useMemo(
    () =>
      sectionsWithEntries
        .filter((section) => pagedEntries.some((entry) => entry.section.slug === section.slug))
        .map((section) => ({
          section,
          entries: pagedEntries.filter((entry) => entry.section.slug === section.slug),
        })),
    [sectionsWithEntries, pagedEntries],
  );

  useEffect(() => {
    if (!pendingSectionJump.current) return;
    const slugToJump = pendingSectionJump.current;
    pendingSectionJump.current = null;
    window.requestAnimationFrame(() => {
      const element = sectionRefs.current.get(slugToJump);
      if (element) {
        const top = element.getBoundingClientRect().top + window.scrollY - 118;
        window.scrollTo({ top, behavior: "smooth" });
        setActiveSection(slugToJump);
      }
    });
  }, [currentPage, pagedEntries]);

  useEffect(() => {
    if (!data) return;
    const observer = new IntersectionObserver(
      (records) => {
        const visible = records
          .filter((record) => record.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) {
          setActiveSection(visible[0].target.getAttribute("data-section") ?? "all");
        }
      },
      { rootMargin: "-120px 0px -65% 0px", threshold: 0 },
    );
    sectionRefs.current.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [data, sorted]);

  const setSectionRef = useCallback((key: string, element: HTMLElement | null) => {
    if (element) sectionRefs.current.set(key, element);
    else sectionRefs.current.delete(key);
  }, []);

  const jumpTo = useCallback((sectionSlug: string) => {
    if (sectionSlug === "all") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      setActiveSection("all");
      return;
    }
    const element = sectionRefs.current.get(sectionSlug);
    if (element) {
      const top = element.getBoundingClientRect().top + window.scrollY - 118;
      window.scrollTo({ top, behavior: "smooth" });
      setActiveSection(sectionSlug);
    } else {
      // 分页后目标章节不在当前页：先翻到该章节第一条所在的页，渲染后再滚动
      const firstIndex = sorted.findIndex((entry) => entry.section.slug === sectionSlug);
      if (firstIndex >= 0) {
        pendingSectionJump.current = sectionSlug;
        setPage(Math.floor(firstIndex / pageSize) + 1);
      }
    }
  }, [sorted, pageSize]);

  const pickFilter = (key: string, value: string) => {
    if (key === "section") {
      setState((current) => ({ ...current, section: value || "all" }));
      setActiveSection(value || "all");
      return;
    }
    if (key === "rarity") {
      setState((current) => ({ ...current, rarity: value || "all" }));
      return;
    }
    setState((current) => ({
      ...current,
      facets: { ...current.facets, [key]: value },
    }));
  };

  const activeChips = useMemo(() => {
    const chips: { key: string; label: string; value: string }[] = [];
    if (state.section !== "all") {
      const section = data?.sections.find((item) => item.slug === state.section);
      chips.push({ key: "section", label: "章节", value: section?.name ?? state.section });
    }
    if (state.rarity !== "all") {
      chips.push({ key: "rarity", label: "稀有度", value: `${state.rarity} 星` });
    }
    Object.entries(state.facets).forEach(([key, value]) => {
      if (!value) return;
      const filter = config.filters.find((item) => item.key === key);
      chips.push({ key, label: filter?.label ?? key, value });
    });
    if (state.completeOnly) chips.push({ key: "completeOnly", label: "资料", value: "只看完整" });
    if (state.query.trim()) chips.push({ key: "query", label: "搜索", value: state.query.trim() });
    return chips;
  }, [state, data, config.filters]);

  const countFor = useCallback(
    (filter: FilterDef, value: string) => {
      if (filter.key === "section") {
        return indexedEntries.filter((entry) => entry.section.slug === value).length;
      }
      if (filter.key === "rarity") {
        return indexedEntries.filter((entry) => String(entry.rarity) === value).length;
      }
      return indexedEntries.filter((entry) => filter.get(entry) === value).length;
    },
    [indexedEntries],
  );

  const resetFilters = () => {
    setState(emptyCatalogState());
    setSort(null);
    setActiveSection("all");
  };

  const sortBy = (key: string) => {
    setSort((current) =>
      current?.key === key
        ? { key, direction: current.direction === "asc" ? "desc" : "asc" }
        : { key, direction: "asc" },
    );
  };

  if (loading) {
    return (
      <div className="page page--catalog">
        <Breadcrumbs items={[{ label: "万象收藏", to: "/collection" }, { label: "翻页中" }]} />
        <LoadingState />
      </div>
    );
  }

  if (error || !data || !category) {
    return (
      <div className="page page--catalog">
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
      <div className="page page--catalog">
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

  const stubCount = data.entries.filter((entry) => entry.is_stub).length;
  const completeCount = data.entries.length - stubCount;
  const activeCount = countActiveFilters(state);

  let galleryIndex = 0;

  return (
    <div className={`page page--catalog accent-${category.accent}`}>
      <Breadcrumbs
        items={[{ label: "万象收藏", to: "/collection" }, { label: category.name }]}
      />

      <header className="catalog-hero">
        <div className="catalog-hero__copy">
          <div className="catalog-hero__folio">
            <span>VOL. {String(data.sections.length).padStart(2, "0")}</span>
            <span className="catalog-hero__rule" />
            <span>{category.tagline}</span>
          </div>
          <div className="catalog-hero__title-row">
            <span className="catalog-hero__icon">
              <CategoryIcon name={category.icon} size={30} />
            </span>
            <h1>{category.name}</h1>
          </div>
          <p className="catalog-hero__desc">{category.description}</p>
          <div className="catalog-hero__meta">
            <span>
              <BookOpen size={13} /> {data.sections.length} 个章节
            </span>
            <span>{data.entries.length} 条已收录</span>
            <span>{completeCount} 条资料完整</span>
            <span>{stubCount} 条待补</span>
          </div>
        </div>

        <aside className="catalog-hero__stats" aria-label="收录进度">
          <div className="catalog-hero__gauge">
            <span className="catalog-hero__gauge-value">
              {percent(category.entry_count, category.total_count)}%
            </span>
            <span className="catalog-hero__gauge-label">已收录</span>
          </div>
          <div className="catalog-hero__stats-body">
            <dl className="catalog-hero__numbers">
              <div>
                <dt>本站收录</dt>
                <dd>{formatNumber(category.entry_count)}</dd>
              </div>
              <div>
                <dt>图鉴总数</dt>
                <dd>{formatNumber(category.total_count)}</dd>
              </div>
            </dl>
            <div className="catalog-hero__progress" aria-hidden="true">
              <span
                style={{ width: `${percent(category.entry_count, category.total_count)}%` }}
              />
            </div>
            <p className="catalog-hero__stats-note">
              完整 {completeCount} · 待补 {stubCount}
            </p>
          </div>
        </aside>
      </header>

      <div className="catalog-filter-wrap">
        <CatalogFilters
          filters={config.filters}
          entries={indexedEntries}
          state={state}
          resultCount={filtered.length}
          onChange={(patch) => setState((current) => ({ ...current, ...patch }))}
          onReset={resetFilters}
          onPick={pickFilter}
          countFor={countFor}
        />
      </div>

      <div className="catalog-layout">
        <aside className="catalog-rail">
          <CollectionToc
            sections={data.sections}
            activeSection={activeSection}
            onJump={jumpTo}
            entryCount={data.entries.length}
            totalCount={category.total_count}
          />
        </aside>

        <div className="catalog-main">
          <div className="catalog-toolbar">
            <div className="catalog-toolbar__view" role="group" aria-label="切换视图">
              <button
                type="button"
                className={view === "gallery" ? "is-active" : ""}
                aria-pressed={view === "gallery"}
                onClick={() => setView("gallery")}
              >
                <LayoutGrid size={14} />
                {config.cardLabel}
              </button>
              <button
                type="button"
                className={view === "table" ? "is-active" : ""}
                aria-pressed={view === "table"}
                onClick={() => setView("table")}
              >
                <Rows3 size={14} />
                {config.tableLabel}
              </button>
            </div>

            <div className="catalog-toolbar__result">
              <strong>{filtered.length}</strong>
              <span>/ {data.entries.length} 条</span>
              {activeCount ? (
                <button type="button" className="catalog-toolbar__clear" onClick={resetFilters}>
                  <X size={12} /> 清空条件
                </button>
              ) : null}
            </div>

            {view === "table" ? (
              <label className="catalog-toolbar__sort">
                <span>排序</span>
                <select
                  value={sort ? `${sort.key}:${sort.direction}` : "section:asc"}
                  onChange={(event) => {
                    const [key, direction] = event.target.value.split(":");
                    if (key === "section") setSort(null);
                    else setSort({ key, direction: direction as "asc" | "desc" });
                  }}
                >
                  {Object.entries(ORDER_LABEL).map(([key, label]) => (
                    <optgroup label={label} key={key}>
                      <option value={`${key}:asc`}>
                        {key === "section" ? `${label}（默认）` : `${label} ↑`}
                      </option>
                      <option value={`${key}:desc`}>{label} ↓</option>
                    </optgroup>
                  ))}
                </select>
              </label>
            ) : null}
          </div>

          {activeChips.length ? (
            <div className="catalog-active" aria-label="当前筛选条件">
              <span className="catalog-active__label">已选</span>
              {activeChips.map((chip) => (
                <button
                  type="button"
                  key={chip.key}
                  className="catalog-active__chip"
                  onClick={() => {
                    if (chip.key === "completeOnly") {
                      setState((current) => ({ ...current, completeOnly: false }));
                    } else if (chip.key === "query") {
                      setState((current) => ({ ...current, query: "" }));
                    } else {
                      pickFilter(chip.key, "");
                    }
                  }}
                  aria-label={`移除筛选：${chip.label} ${chip.value}`}
                >
                  <span>{chip.label}</span>
                  {chip.value}
                  <X size={11} />
                </button>
              ))}
            </div>
          ) : null}

          <p className="catalog-hint">
            <Info size={13} aria-hidden="true" />
            {view === "table"
              ? config.footnote
              : "卡片可点开详情；带「待补」的条目，名称与外观已确认，数值仍在校对。"}
          </p>

          {isDishBook ? (
            <CollectionBar
              view={collectView}
              onViewChange={setCollectView}
              done={collection.count}
              total={data.entries.length}
              filteredCount={filtered.length}
              filteredDone={filteredDone}
              onCheckFiltered={() =>
                collection.setMany(
                  filtered.map((entry) => entry.slug),
                  true,
                )
              }
              onUncheckFiltered={() =>
                collection.setMany(
                  filtered.map((entry) => entry.slug),
                  false,
                )
              }
              onClear={() => {
                if (window.confirm("确定清空菜肴勾勾册的全部收集记录？")) collection.clear();
              }}
              syncStatus={collection.status}
            />
          ) : null}

          {!filtered.length ? (
            <EmptyState
              title="没有符合这些条件的条目"
              description="换一组筛选，或者清空条件看看整册。"
              action={
                <button type="button" className="button button--ghost" onClick={resetFilters}>
                  清空筛选条件
                </button>
              }
            />
          ) : view === "table" ? (
            <section className="catalog-sheet" aria-label="条件表">
              <EntryTable
                entries={pagedEntries}
                config={config}
                sort={sort}
                onSort={sortBy}
                collect={isDishBook ? collection : undefined}
              />
              <footer className="catalog-sheet__foot">
                <span>
                  <Check size={12} /> 表格中的「待补」表示游戏内尚未确认，不是空值占位。
                </span>
                <span>共 {sorted.length} 条</span>
              </footer>
            </section>
          ) : (
            <div className="catalog-gallery">
              {searchNeedle && !sort ? (
                <section className="catalog-section">
                  <header className="catalog-section__head">
                    <div className="catalog-section__title">
                      <div>
                        <p className="eyebrow">SEARCH RESULTS</p>
                        <h2>「{state.query.trim()}」的搜索结果</h2>
                        <p>按相关度排序：菜名命中优先，食材与简介提及靠后</p>
                      </div>
                    </div>
                    <div className="catalog-section__coverage">
                      <span>{filtered.length} 条命中</span>
                    </div>
                  </header>
                  <div className="specimen-grid">
                    {pagedEntries.map((entry, index) => (
                      <SpecimenCard
                        entry={entry}
                        index={index}
                        key={entry.slug}
                        collect={
                          isDishBook
                            ? {
                                checked: collection.has(entry.slug),
                                onToggle: () => collection.toggle(entry.slug),
                              }
                            : undefined
                        }
                      />
                    ))}
                  </div>
                </section>
              ) : (
                pagedSections.map(({ section, entries: sectionEntries }) => {
                const startIndex = galleryIndex;
                galleryIndex += sectionEntries.length;
                return (
                  <section
                    className="catalog-section"
                    key={section.slug}
                    data-section={section.slug}
                    ref={(element) => setSectionRef(section.slug, element)}
                  >
                    <header className="catalog-section__head">
                      <div className="catalog-section__title">
                        <span className="catalog-section__number">
                          {String((sectionOrder.get(section.slug) ?? 0) + 1).padStart(2, "0")}
                        </span>
                        <div>
                          <p className="eyebrow">SECTION</p>
                          <h2>{section.name}</h2>
                          {section.description ? <p>{section.description}</p> : null}
                        </div>
                      </div>
                      <div className="catalog-section__coverage">
                        <span>
                          {section.entry_count} / {section.total_count}
                        </span>
                        <span className="catalog-section__bar" aria-hidden="true">
                          <i
                            style={{
                              width: `${percent(section.entry_count, section.total_count)}%`,
                            }}
                          />
                        </span>
                      </div>
                    </header>

                    <SectionGroups
                      section={section}
                      entries={sectionEntries}
                      startIndex={startIndex}
                      collect={isDishBook ? collection : undefined}
                    />
                  </section>
                );
                })
              )}
            </div>
          )}

          {sorted.length ? (
            <Pagination
              page={currentPage}
              pageSize={pageSize}
              total={sorted.length}
              onPageChange={(nextPage) => {
                setPage(nextPage);
                const target = document.querySelector(".catalog-toolbar");
                if (target) {
                  const top = target.getBoundingClientRect().top + window.scrollY - 96;
                  window.scrollTo({ top, behavior: "smooth" });
                }
              }}
              onPageSizeChange={setPageSize}
            />
          ) : null}

          <div className="page-end-note">
            <Sparkles size={15} />
            <span>
              {category.name}分册 · 已收录 {data.entries.length} /{" "}
              {formatNumber(category.total_count)} 条
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
