/** 图鉴目录的展示配置。
 *
 * 数据层只提供 `EntrySummary.facets`（结构化筛选字段）与 `facts`（详情页键值），
 * 这里决定「哪些字段值得筛选」「表格里显示哪几列」「哪一册默认用表格」。
 */

import type { EntrySummary, SectionSummary } from "./types";

export type ViewMode = "gallery" | "table";

export interface FilterOption {
  value: string;
  label: string;
}

export interface FilterDef {
  key: string;
  label: string;
  hint?: string;
  /** 从条目上取值；返回空字符串表示这条不参与该筛选项。 */
  get: (entry: EntrySummary) => string;
  options: FilterOption[];
}

export interface TableColumn {
  key: string;
  label: string;
  /** 取值；null 表示这一条没有该资料。 */
  get: (entry: EntrySummary) => string | null;
  width?: string;
  /** 事实列，样式上弱化为正文色。 */
  kind?: "fact" | "tag" | "ingredients";
}

export interface CatalogConfig {
  /** 默认视图；生物这类需要横向比较的用表格。 */
  defaultView: ViewMode;
  cardLabel: string;
  tableLabel: string;
  filters: FilterDef[];
  columns: TableColumn[];
  /** 说明筛选依据的短句，显示在筛选面板底部。 */
  footnote: string;
}

const PENDING = "待补";

const uniq = (values: string[]): string[] => {
  const seen = new Set<string>();
  const result: string[] = [];
  values.forEach((value) => {
    if (!value || seen.has(value)) return;
    seen.add(value);
    result.push(value);
  });
  return result;
};

/** 把「待补」固定放在最后，其余按出现顺序。 */
const sortOptions = (values: string[]): FilterOption[] =>
  uniq(values)
    .sort((a, b) => {
      if (a === PENDING) return 1;
      if (b === PENDING) return -1;
      return 0;
    })
    .map((value) => ({
      value,
      label: value === PENDING ? "待补" : value,
    }));

const facet = (entry: EntrySummary, key: string): string =>
  (entry.facets?.[key] ?? "").trim();

const fact = (entry: EntrySummary, label: string): string | null =>
  entry.facts?.find((item) => item.label === label)?.value ?? null;

const sectionFilter = (): FilterDef => ({
  key: "section",
  label: "章节",
  get: (entry) => entry.section.slug,
  options: [],
});

export function buildCatalogConfig(
  categorySlug: string,
  entries: EntrySummary[],
  sections: SectionSummary[],
): CatalogConfig {
  const sectionOptions = sections
    .filter((section) => entries.some((entry) => entry.section.slug === section.slug))
    .map((section) => ({ value: section.slug, label: section.name }));

  const baseFilters = (): FilterDef[] => [
    { ...sectionFilter(), options: sectionOptions },
    {
      key: "rarity",
      label: "稀有度",
      get: (entry) => String(entry.rarity),
      options: [1, 2, 3]
        .filter((value) => entries.some((entry) => entry.rarity === value))
        .map((value) => ({ value: String(value), label: `${value} 星` })),
    },
  ];

  if (categorySlug === "creatures") {
    return {
      defaultView: "table",
      cardLabel: "图鉴卡",
      tableLabel: "条件表",
      filters: [
        ...baseFilters(),
        {
          key: "region",
          label: "地区",
          get: (entry) => facet(entry, "地区"),
          options: sortOptions(entries.map((entry) => facet(entry, "地区"))),
        },
        {
          key: "habitat",
          label: "出没地",
          get: (entry) => facet(entry, "出没地"),
          options: sortOptions(entries.map((entry) => facet(entry, "出没地"))),
        },
        {
          key: "season",
          label: "活跃季节",
          get: (entry) => facet(entry, "活跃季节"),
          options: sortOptions(entries.map((entry) => facet(entry, "活跃季节"))),
        },
        {
          key: "time",
          label: "出没时间",
          get: (entry) => facet(entry, "出没时间"),
          options: sortOptions(entries.map((entry) => facet(entry, "出没时间"))),
        },
        {
          key: "weather",
          label: "活跃天气",
          get: (entry) => facet(entry, "活跃天气"),
          options: sortOptions(entries.map((entry) => facet(entry, "活跃天气"))),
        },
      ],
      columns: [
        { key: "region", label: "地区", get: (entry) => facet(entry, "地区"), width: "86px" },
        { key: "habitat", label: "出没地", get: (entry) => facet(entry, "出没地"), width: "78px" },
        { key: "season", label: "活跃季节", get: (entry) => facet(entry, "活跃季节"), width: "84px" },
        { key: "time", label: "出没时间", get: (entry) => facet(entry, "出没时间"), width: "82px" },
        { key: "weather", label: "活跃天气", get: (entry) => facet(entry, "活跃天气"), width: "88px" },
        {
          key: "size",
          label: "记录尺寸",
          get: (entry) => fact(entry, "记录尺寸") ?? fact(entry, "体长"),
          width: "110px",
        },
        { key: "price", label: "最高售价", get: (entry) => fact(entry, "最高售价"), width: "100px" },
      ],
      footnote: "条件来自 BWIKI 图鉴「基础信息」；空值统一显示「待补」，不猜测。",
    };
  }

  if (categorySlug === "dishes") {
    const QUALITY_ORDER = ["白色", "蓝色", "紫色", "金色", "奇迹"];
    const REQ_ORDER = ["全稀有度通用", "含紫色指定", "含金色指定", "含紫/金色指定", "无烹饪配方"];
    const qualityValues = entries.map((entry) => facet(entry, "品质")).filter(Boolean);
    const reqValues = entries.map((entry) => facet(entry, "配方要求")).filter(Boolean);
    return {
      defaultView: "gallery",
      cardLabel: "图鉴卡",
      tableLabel: "条件表",
      filters: [
        { ...sectionFilter(), options: sectionOptions },
        {
          key: "quality",
          label: "品质",
          get: (entry) => facet(entry, "品质"),
          options: QUALITY_ORDER.filter((q) => qualityValues.includes(q)).map((q) => ({
            value: q,
            label: q,
          })),
        },
        {
          key: "difficulty",
          label: "难度",
          get: (entry) => entry.kind_label ?? fact(entry, "难度") ?? "",
          options: sortOptions(
            entries.map((entry) => entry.kind_label ?? fact(entry, "难度") ?? PENDING),
          ),
        },
        {
          key: "recipe_req",
          label: "配方要求",
          get: (entry) => facet(entry, "配方要求"),
          options: REQ_ORDER.filter((r) => reqValues.includes(r)).map((r) => ({
            value: r,
            label: r,
          })),
        },
        {
          key: "cookware",
          label: "厨具",
          get: (entry) => facet(entry, "厨具"),
          options: sortOptions(entries.map((entry) => facet(entry, "厨具"))),
        },
      ],
      columns: [
        { key: "difficulty", label: "难度", get: (entry) => entry.kind_label ?? fact(entry, "难度"), width: "64px" },
        {
          key: "ingredients",
          label: "食材配方（全稀有度 / 类别 / 指定稀有度）",
          get: (entry) => fact(entry, "食材配方"),
          width: "300px",
          kind: "ingredients",
        },
        { key: "cookware", label: "厨具", get: (entry) => facet(entry, "厨具"), width: "76px" },
        { key: "time", label: "烹饪时间", get: (entry) => fact(entry, "烹饪时间"), width: "82px" },
        { key: "stamina", label: "体力", get: (entry) => fact(entry, "体力"), width: "64px" },
      ],
      footnote: "配方浅色=全稀有度通用，虚线带「类」=该类别任选，紫/金色=需指定稀有度；搜索支持食材名（如「茄子」「谷物」）或编号 085。",
    };
  }

  return {
    defaultView: "gallery",
    cardLabel: "标本卡",
    tableLabel: "条件表",
    filters: [
      ...baseFilters(),
      {
        key: "kind",
        label: "类别",
        get: (entry) => facet(entry, "类别"),
        options: sortOptions(entries.map((entry) => facet(entry, "类别"))),
      },
      {
        key: "source",
        label: "获取方式",
        get: (entry) => facet(entry, "获取方式"),
        options: sortOptions(entries.map((entry) => facet(entry, "获取方式"))),
      },
      {
        key: "cycle",
        label: "成熟周期",
        get: (entry) => facet(entry, "成熟周期"),
        options: sortOptions(entries.map((entry) => facet(entry, "成熟周期"))),
      },
    ],
    columns: [
      { key: "kind", label: "类别", get: (entry) => facet(entry, "类别"), width: "88px" },
      { key: "cycle", label: "成熟周期", get: (entry) => facet(entry, "成熟周期"), width: "100px" },
      { key: "source", label: "获取方式", get: (entry) => facet(entry, "获取方式"), width: "180px" },
      { key: "variants", label: "变体数量", get: (entry) => fact(entry, "变体数量"), width: "110px" },
      { key: "usage", label: "用途", get: (entry) => fact(entry, "用途"), width: "150px" },
    ],
    footnote: "植物数据来自 BWIKI 物品卡片；作物与花卉的变体说明可在条目详情查看。",
  };
}

export interface CatalogState {
  section: string;
  rarity: string;
  /** key → 选中的取值；空字符串表示未选。 */
  facets: Record<string, string>;
  query: string;
  /** 只看资料完整的条目。 */
  completeOnly: boolean;
}

export const emptyCatalogState = (): CatalogState => ({
  section: "all",
  rarity: "all",
  facets: {},
  query: "",
  completeOnly: false,
});

/** 搜索相关度评分：菜名精确/前缀命中优先，简介描述命中靠后。0 表示不命中。 */
export function searchScore(entry: EntrySummary, rawNeedle: string): number {
  const needle = rawNeedle.trim().toLowerCase();
  if (!needle) return 1;
  const name = entry.name.toLowerCase();
  if (name === needle) return 1000;
  if (name.startsWith(needle)) return 800;
  if (name.includes(needle)) return 600;
  const numMatch = /^#?(?:no\.?)?(\d+)$/.exec(needle);
  if (numMatch && entry.number && Number(entry.number) === Number(numMatch[1])) return 500;

  const structured = [
    ...entry.tags,
    ...Object.values(entry.facets ?? {}),
    ...(entry.facts ?? [])
      .filter((fact) => fact.label === "食材配方" || fact.label === "标签")
      .map((fact) => fact.value),
  ].map((value) => value.toLowerCase());
  if (structured.some((value) => value === needle)) return 320;
  if (structured.some((value) => value.startsWith(needle))) return 260;
  if (structured.some((value) => value.includes(needle))) return 200;

  const loose = [
    entry.summary,
    ...(entry.facts ?? []).map((fact) => `${fact.label} ${fact.value}`),
  ]
    .join(" ")
    .toLowerCase();
  return loose.includes(needle) ? 100 : 0;
}

export function applyCatalogFilters(
  entries: EntrySummary[],
  state: CatalogState,
  filters: FilterDef[],
): EntrySummary[] {
  const needle = state.query.trim().toLowerCase();
  return entries.filter((entry) => {
    if (state.section !== "all" && entry.section.slug !== state.section) return false;
    if (state.rarity !== "all" && String(entry.rarity) !== state.rarity) return false;
    if (state.completeOnly && entry.is_stub) return false;
    if (needle && searchScore(entry, needle) === 0) return false;
    for (const [key, value] of Object.entries(state.facets)) {
      if (!value) continue;
      const filter = filters.find((item) => item.key === key);
      if (!filter) continue;
      if (filter.get(entry) !== value) return false;
    }
    return true;
  });
}

export function countActiveFilters(state: CatalogState): number {
  return (
    (state.section !== "all" ? 1 : 0) +
    (state.rarity !== "all" ? 1 : 0) +
    (state.completeOnly ? 1 : 0) +
    (state.query.trim() ? 1 : 0) +
    Object.values(state.facets).filter(Boolean).length
  );
}
