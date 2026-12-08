import { useState } from "react";
import { RotateCcw, Search } from "lucide-react";
import type { CatalogState, FilterDef } from "../lib/catalog";
import type { EntrySummary } from "../lib/types";

const COLLAPSE_AT = 5;

function OptionChips({
  filter,
  entries,
  state,
  countFor,
  onPick,
}: {
  filter: FilterDef;
  entries: EntrySummary[];
  state: CatalogState;
  countFor: (filter: FilterDef, value: string) => number;
  onPick: (key: string, value: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const selected =
    filter.key === "section"
      ? state.section === "all"
        ? ""
        : state.section
      : filter.key === "rarity"
        ? state.rarity === "all"
          ? ""
          : state.rarity
        : state.facets[filter.key] ?? "";

  const options = filter.options.filter((option) => {
    if (option.value === selected) return true;
    return entries.some((entry) => filter.get(entry) === option.value);
  });

  if (!options.length) return null;
  const visible = expanded ? options : options.slice(0, COLLAPSE_AT);

  return (
    <div className="catalog-filter__group">
      <div className="catalog-filter__label">
        <span>{filter.label}</span>
        {selected ? (
          <button
            type="button"
            className="catalog-filter__clear"
            onClick={() => onPick(filter.key, "")}
          >
            清除
          </button>
        ) : null}
      </div>
      <div className="catalog-filter__options">
        {visible.map((option) => {
          const active = selected === option.value;
          const count = countFor(filter, option.value);
          return (
            <button
              type="button"
              key={option.value}
              className={`filter-chip${active ? " is-active" : ""}${
                count === 0 && !active ? " is-empty" : ""
              }`}
              aria-pressed={active}
              onClick={() => onPick(filter.key, active ? "" : option.value)}
            >
              {option.label}
              <span>{count}</span>
            </button>
          );
        })}
        {options.length > COLLAPSE_AT ? (
          <button
            type="button"
            className="filter-more"
            onClick={() => setExpanded((value) => !value)}
          >
            {expanded ? "收起" : `+${options.length - COLLAPSE_AT}`}
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function CatalogFilters({
  filters,
  entries,
  state,
  resultCount,
  onChange,
  onReset,
  onPick,
  countFor,
}: {
  filters: FilterDef[];
  entries: EntrySummary[];
  state: CatalogState;
  resultCount: number;
  onChange: (patch: Partial<CatalogState>) => void;
  onReset: () => void;
  onPick: (key: string, value: string) => void;
  countFor: (filter: FilterDef, value: string) => number;
}) {
  const active = filters.some((filter) => {
    if (filter.key === "section") return state.section !== "all";
    if (filter.key === "rarity") return state.rarity !== "all";
    return Boolean(state.facets[filter.key]);
  });
  const hasAny = active || state.completeOnly || state.query.trim();

  return (
    <section className="catalog-filter" aria-label="图鉴筛选">
      <header className="catalog-filter__head">
        <h2>筛选</h2>
        {hasAny ? (
          <button type="button" className="catalog-filter__reset" onClick={onReset}>
            <RotateCcw size={12} />
            重置
          </button>
        ) : (
          <span className="catalog-filter__count">共 {resultCount} 条</span>
        )}
      </header>

      <label className="catalog-search">
        <Search size={14} />
        <input
          type="search"
          value={state.query}
          placeholder="在本册中搜索名称 / 标签"
          onChange={(event) => onChange({ query: event.target.value })}
        />
      </label>

      <button
        type="button"
        className={`filter-toggle${state.completeOnly ? " is-on" : ""}`}
        aria-pressed={state.completeOnly}
        onClick={() => onChange({ completeOnly: !state.completeOnly })}
      >
        <span className="filter-toggle__dot" />
        只看资料完整
      </button>

      <div className="catalog-filter__body">
        {filters.map((filter) => (
          <OptionChips
            key={filter.key}
            filter={filter}
            entries={entries}
            state={state}
            countFor={countFor}
            onPick={onPick}
          />
        ))}
      </div>

      <p className="catalog-filter__foot">
        命中 <strong>{resultCount}</strong> 条 · 同一组条件可叠加
      </p>
    </section>
  );
}
