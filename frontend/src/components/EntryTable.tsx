import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpDown, Check, ChevronDown, ChevronUp } from "lucide-react";
import { CategoryIcon } from "./CategoryIcon";
import { RarityMark } from "./RarityMark";
import { assetUrl } from "../lib/api";
import { entryPath } from "../lib/format";
import type { CatalogConfig, TableColumn } from "../lib/catalog";
import type { EntrySummary } from "../lib/types";
import { CollectDot } from "./CollectControls";
import { IngredientChips } from "./IngredientChips";

export interface SortState {
  key: string;
  direction: "asc" | "desc";
}

const EMPTY = "待补";

function EntryThumb({ entry }: { entry: EntrySummary }) {
  const [failed, setFailed] = useState(false);
  if (!entry.image || failed) {
    return (
      <span className="entry-table__thumb entry-table__thumb--fallback">
        <CategoryIcon name={entry.category.icon} size={20} strokeWidth={1.3} />
      </span>
    );
  }
  return (
    <span className="entry-table__thumb">
      <img
        src={assetUrl(entry.image)}
        alt=""
        loading="lazy"
        onError={() => setFailed(true)}
      />
    </span>
  );
}

function SortIcon({ state, column }: { state: SortState; column: string }) {
  if (state.key !== column) {
    return <ArrowUpDown size={12} className="entry-table__sort-idle" />;
  }
  return state.direction === "asc" ? (
    <ChevronUp size={13} className="entry-table__sort-active" />
  ) : (
    <ChevronDown size={13} className="entry-table__sort-active" />
  );
}

export function EntryTable({
  entries,
  config,
  sort,
  onSort,
  collect,
}: {
  entries: EntrySummary[];
  config: CatalogConfig;
  sort: SortState | null;
  onSort: (column: string) => void;
  collect?: { has: (slug: string) => boolean; toggle: (slug: string) => void };
}) {
  const columns: TableColumn[] = config.columns;
  const showQuality = config.filters.some((filter) => filter.key === "quality");

  return (
    <div className="entry-table__scroll">
      <table className="entry-table">
        <caption className="sr-only">图鉴条目表格，可点击表头排序</caption>
        <thead>
          <tr>
            {collect ? (
              <th scope="col" className="entry-table__cell--ck" aria-label="收集状态" />
            ) : null}
            <th scope="col" className="entry-table__cell--number" style={{ width: 50 }}>
              编号
            </th>
            <th scope="col" className="entry-table__cell--name" style={{ width: 208 }}>
              名称
            </th>
            {showQuality ? (
              <th scope="col" className="entry-table__cell--rarity" style={{ width: 62 }}>
                品质
              </th>
            ) : (
              <th scope="col" className="entry-table__cell--rarity" style={{ width: 58 }}>
                稀有度
              </th>
            )}
            {columns.map((column) => (
              <th scope="col" key={column.key} style={{ width: column.width }}>
                {column.kind === "ingredients" ? (
                  <span className="entry-table__col-static" title="按「、」顺序列出全部食材槽位">
                    {column.label}
                  </span>
                ) : (
                  <button
                    type="button"
                    className="entry-table__sort"
                    onClick={() => onSort(column.key)}
                    aria-label={`按${column.label}排序`}
                  >
                    {column.label}
                    <SortIcon state={sort ?? { key: "", direction: "asc" }} column={column.key} />
                  </button>
                )}
              </th>
            ))}
            <th scope="col" className="entry-table__cell--group">
              资料
            </th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr
              key={entry.slug}
              className={`entry-table__row accent-${entry.category.accent}${
                collect?.has(entry.slug) ? " is-collected" : ""
              }`}
            >
              {collect ? (
                <td className="entry-table__cell--ck">
                  <CollectDot
                    checked={collect.has(entry.slug)}
                    onToggle={() => collect.toggle(entry.slug)}
                    label={entry.name}
                  />
                </td>
              ) : null}
              <td className="entry-table__cell--number">
                <span className="entry-table__no">{entry.number ? entry.number : "—"}</span>
              </td>
              <td className="entry-table__cell--name">
                <Link
                  to={entryPath(entry.category.slug, entry.slug)}
                  className="entry-table__name"
                >
                  <EntryThumb entry={entry} />
                  <span className="entry-table__name-copy">
                    <strong>{entry.name}</strong>
                    <span>
                      {entry.section.name}
                      {entry.group ? ` · ${entry.group.name}` : ""}
                    </span>
                  </span>
                  {entry.is_new ? <em className="badge badge--new">新</em> : null}
                </Link>
              </td>
              <td className="entry-table__cell--rarity">
                {showQuality ? (
                  <span className={`quality-text q-${entry.facets?.["品质"] ?? "白色"}`}>
                    {entry.facets?.["品质"] || "—"}
                  </span>
                ) : (
                  <RarityMark value={entry.rarity} />
                )}
              </td>
              {columns.map((column) => {
                const value = column.get(entry);
                const pending = !value || value === EMPTY;
                if (column.kind === "ingredients") {
                  return (
                    <td
                      key={column.key}
                      className="entry-table__cell--ingredients"
                      title={value ?? undefined}
                    >
                      <IngredientChips text={value ?? ""} />
                    </td>
                  );
                }
                return (
                  <td
                    key={column.key}
                    className={pending ? "is-pending" : undefined}
                    title={value ?? undefined}
                  >
                    {value ?? EMPTY}
                  </td>
                );
              })}
              <td className="entry-table__cell--group">
                {entry.is_stub ? (
                  <span className="entry-table__status">待补</span>
                ) : (
                  <span className="entry-table__status is-done">
                    <Check size={10} /> 完整
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
