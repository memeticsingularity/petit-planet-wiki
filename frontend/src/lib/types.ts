/** 与 FastAPI 响应模型一一对应的前端类型。 */

export type CategoryStatus = "published" | "planned";

export interface Fact {
  label: string;
  value: string;
}

export interface CategoryRef {
  slug: string;
  name: string;
  icon: string;
  accent: string;
}

export interface SectionRef {
  slug: string;
  name: string;
}

export interface GroupRef {
  slug: string;
  name: string;
}

export interface GroupSummary {
  slug: string;
  name: string;
  total_count: number;
  entry_count: number;
  meta: Record<string, string>;
}

export interface SectionSummary {
  slug: string;
  name: string;
  description: string;
  total_count: number;
  entry_count: number;
  groups: GroupSummary[];
}

export interface CategorySummary {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  icon: string;
  accent: string;
  cover_image: string | null;
  total_count: number;
  entry_count: number;
  status: CategoryStatus;
  sections: SectionSummary[];
}

export interface EntrySummary {
  slug: string;
  name: string;
  number: string | null;
  rarity: number;
  kind_label: string | null;
  image: string | null;
  summary: string;
  /** 列表页也会用到的键值设定（体长、收藏积分等）。 */
  facts: Fact[];
  /** 结构化筛选字段，例如生物的地区 / 出没地 / 活跃季节。 */
  facets: Record<string, string>;
  tags: string[];
  is_new: boolean;
  is_stub: boolean;
  category: CategoryRef;
  section: SectionRef;
  group: GroupRef | null;
}

export interface EntryDetail extends EntrySummary {
  description: string;
  facts: Fact[];
  /** 菜肴扩展资料：BWIKI 品质、配方流程、升阶目标与首次探索。 */
  extra?: DishExtra;
  source: Record<string, string>;
  related: EntrySummary[];
}

export interface DishIngredient {
  name: string;
  qty: string;
  any_rarity?: boolean;
}

export interface DishExtra {
  rarity_code?: number;
  rarity_label?: string;
  discovery?: string;
  recipe?: {
    cookware?: string;
    time?: string;
    level?: number;
    stamina?: number;
    ingredients?: DishIngredient[];
    upgrade?: string;
    upgrade_slug?: string;
    flavor?: string;
    tags?: string[];
    price?: number;
    recipe_price?: number;
    score?: number;
  };
}

export interface SiteMeta {
  game: string;
  site: string;
  api_version: string;
  content_updated_at: string;
  entry_count: number;
  category_count: number;
  published_category_count: number;
  disclaimer: string;
}

export interface CollectionOverview {
  categories: CategorySummary[];
  meta: SiteMeta;
}

export interface CategoryDetail {
  category: CategorySummary;
  sections: SectionSummary[];
  entries: EntrySummary[];
}

export interface EntryList {
  items: EntrySummary[];
  total: number;
  limit: number;
  offset: number;
}

export interface SearchResponse {
  query: string;
  total: number;
  items: EntrySummary[];
}

export interface HealthResponse {
  status: "ok";
  version: string;
  database: string;
  entry_count: number;
}

export interface CollectionsStateResponse {
  lists: Record<string, string[]>;
  updated_at: string | null;
  storage_file: string;
}

export interface CollectionListResponse {
  list_name: string;
  slugs: string[];
  updated_at: string | null;
}

export type SyncStatus = "loading" | "saving" | "saved" | "offline";
