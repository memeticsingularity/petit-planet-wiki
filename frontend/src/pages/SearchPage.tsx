import { useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Search as SearchIcon, Sparkles } from "lucide-react";
import { CategoryIcon } from "../components/CategoryIcon";
import { EmptyState, ErrorState, LoadingState } from "../components/States";
import { useApiResource } from "../lib/useApiResource";
import { useDocumentTitle } from "../lib/hooks";
import { api, assetUrl } from "../lib/api";
import { entryPath, formatNumber } from "../lib/format";
import type { SearchResponse } from "../lib/types";

const SUGGESTIONS = ["番茄", "草鱼", "帝王花", "甲虫", "炒菜", "平菇"];

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q")?.trim() ?? "";
  const [input, setInput] = useState(query);
  useDocumentTitle(query ? `搜索「${query}」` : "搜索图鉴");

  useEffect(() => {
    setInput(query);
  }, [query]);

  const { data, error, loading, reload } = useApiResource(
    (signal) =>
      query
        ? api.search(query, signal)
        : Promise.resolve<SearchResponse>({ query: "", total: 0, items: [] }),
    [query],
  );

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextQuery = input.trim();
    if (nextQuery) {
      setSearchParams({ q: nextQuery });
    } else {
      setSearchParams({});
    }
  };

  return (
    <div className="page page--search">
      <header className="search-page__hero">
        <p className="eyebrow">
          <Sparkles size={14} />
          SEARCH THE FIELD NOTES
        </p>
        <h1>想找哪一页？</h1>
        <p>输入名字、描述里的一个词，或一种食材。整本手账都会帮你翻一遍。</p>

        <form className="search-page__form" onSubmit={submit} role="search">
          <SearchIcon size={21} aria-hidden="true" />
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="试试「番茄」「草鱼」或「简单」"
            aria-label="搜索图鉴关键词"
          />
          <button type="submit" className="button button--primary">
            找一找
            <ArrowRight size={16} />
          </button>
        </form>

        <div className="search-page__suggestions">
          <span>不妨试试</span>
          {SUGGESTIONS.map((suggestion) => (
            <button
              type="button"
              className={`chip ${query === suggestion ? "is-active" : ""}`}
              key={suggestion}
              onClick={() => setSearchParams({ q: suggestion })}
            >
              {suggestion}
            </button>
          ))}
        </div>
      </header>

      {!query ? (
        <div className="search-page__blank">
          <span className="search-page__blank-mark" aria-hidden="true">
            <SearchIcon size={25} />
          </span>
          <h2>从一个词开始</h2>
          <p>搜索是整本图鉴的目录。也可以直接去分类里，一页一页翻。</p>
          <Link to="/collection" className="text-link">
            去万象收藏
            <ArrowUpRight size={15} />
          </Link>
        </div>
      ) : (
        <section className="search-page__results" aria-live="polite">
          <div className="search-page__results-head">
            <p>
              关于 <strong>「{query}」</strong>
            </p>
            {!loading && data ? <span>{formatNumber(data.total)} 条结果</span> : null}
          </div>

          {loading ? <LoadingState label="正在整本图鉴里翻找…" /> : null}
          {error ? (
            <ErrorState
              message={error.message}
              onRetry={reload}
            />
          ) : null}

          {!loading && !error && data && data.items.length === 0 ? (
            <EmptyState
              title={`没有找到「${query}」`}
              description="换一个更短的关键词，或从分类目录慢慢翻过去。"
              action={
                <Link to="/collection" className="button button--ghost">
                  回到万象收藏
                </Link>
              }
            />
          ) : null}

          {!loading && !error && data && data.items.length > 0 ? (
            <div className="search-result-list">
              {data.items.map((entry) => (
                <Link
                  to={entryPath(entry.category.slug, entry.slug)}
                  className={`search-page-result accent-${entry.category.accent}`}
                  key={`${entry.category.slug}-${entry.slug}`}
                >
                  <span className="search-page-result__art" aria-hidden="true">
                    {entry.image ? (
                      <img src={assetUrl(entry.image)} alt="" loading="lazy" />
                    ) : (
                      <CategoryIcon name={entry.category.icon} size={30} />
                    )}
                  </span>
                  <span className="search-page-result__copy">
                    <span className="search-page-result__meta">
                      {entry.category.name}
                      <i>/</i>
                      {entry.section.name}
                      {entry.group ? (
                        <>
                          <i>/</i>
                          {entry.group.name}
                        </>
                      ) : null}
                      {entry.is_stub ? <em className="badge badge--stub">待补</em> : null}
                    </span>
                    <strong>{entry.name}</strong>
                    <span className="search-page-result__summary">{entry.summary}</span>
                    {entry.tags.length ? (
                      <span className="search-page-result__tags">
                        {entry.tags.slice(0, 4).map((tag) => (
                          <em key={tag}>#{tag}</em>
                        ))}
                      </span>
                    ) : null}
                  </span>
                  <ArrowUpRight className="search-page-result__arrow" size={20} />
                </Link>
              ))}
            </div>
          ) : null}
        </section>
      )}
    </div>
  );
}
