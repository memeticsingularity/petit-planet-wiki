import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowUpRight, Search, X } from "lucide-react";
import { api, assetUrl, ApiError } from "../lib/api";
import { useBodyScrollLock } from "../lib/hooks";
import { useDebouncedValue } from "../lib/hooks";
import { entryPath } from "../lib/format";
import type { EntrySummary } from "../lib/types";

const QUICK_SEARCHES = ["番茄", "草鱼", "帝王花", "炒菜", "甲虫"];

export function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebouncedValue(query.trim(), 260);
  const [results, setResults] = useState<EntrySummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setResults([]);
    setError("");
    setActiveIndex(0);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const keyword = debouncedQuery;
    if (!keyword) {
      setResults([]);
      setLoading(false);
      setError("");
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError("");
    api
      .search(keyword, controller.signal)
      .then((response) => {
        setResults(response.items);
        setActiveIndex(0);
      })
      .catch((cause: unknown) => {
        if (cause instanceof DOMException && cause.name === "AbortError") return;
        setError(cause instanceof ApiError ? cause.message : "搜索暂时不可用。");
        setResults([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [debouncedQuery, open]);

  if (!open) return null;

  const goToEntry = (entry: EntrySummary) => {
    navigate(entryPath(entry.category.slug, entry.slug));
    onClose();
  };

  const submit = () => {
    if (results[activeIndex]) {
      goToEntry(results[activeIndex]);
      return;
    }
    if (query.trim()) {
      navigate(`/search?q=${encodeURIComponent(query.trim())}`);
      onClose();
    }
  };

  return (
    <div
      className="search-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          onClose();
        }
      }}
    >
      <div
        className="search-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="search-dialog-title"
      >
        <h2 id="search-dialog-title" className="sr-only">
          搜索图鉴
        </h2>
        <form
          className="search-dialog__field"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <Search size={20} aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索番茄、草鱼、炒菜…"
            aria-label="搜索图鉴关键词"
            aria-controls="search-dialog-results"
            aria-activedescendant={
              results[activeIndex] ? `search-result-${activeIndex}` : undefined
            }
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                if (results.length) setActiveIndex((index) => (index + 1) % results.length);
              }
              if (event.key === "ArrowUp") {
                event.preventDefault();
                if (results.length) {
                  setActiveIndex((index) => (index - 1 + results.length) % results.length);
                }
              }
            }}
          />
          {query ? (
            <button
              className="icon-button"
              type="button"
              aria-label="清空关键词"
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
            >
              <X size={17} />
            </button>
          ) : (
            <kbd className="search-dialog__hint">Esc</kbd>
          )}
        </form>

        <div className="search-dialog__body">
          {!query.trim() ? (
            <div className="search-dialog__quick">
              <p className="eyebrow">可以先试试这些</p>
              <div className="quick-chips">
                {QUICK_SEARCHES.map((keyword) => (
                  <button
                    key={keyword}
                    type="button"
                    className="chip"
                    onClick={() => setQuery(keyword)}
                  >
                    {keyword}
                  </button>
                ))}
              </div>
              <p className="search-dialog__tip">
                输入名称、描述或标签，结果会从整本图鉴里找出来。
              </p>
            </div>
          ) : null}

          {loading ? <p className="search-dialog__meta">正在翻页…</p> : null}
          {error ? <p className="search-dialog__meta is-error">{error}</p> : null}

          {!loading && !error && query.trim() && results.length === 0 ? (
            <div className="search-dialog__empty">
              <p>没有找到「{query.trim()}」。</p>
              <span>换个更短的关键词，或去分类里慢慢翻。</span>
            </div>
          ) : null}

          {results.length > 0 ? (
            <ul className="search-results" id="search-dialog-results" role="listbox">
              {results.map((entry, index) => (
                <li key={`${entry.category.slug}-${entry.slug}`} role="presentation">
                  <button
                    type="button"
                    id={`search-result-${index}`}
                    role="option"
                    aria-selected={index === activeIndex}
                    className={`search-result ${index === activeIndex ? "is-active" : ""}`}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => goToEntry(entry)}
                  >
                    <span
                      className={`search-result__art accent-${entry.category.accent}`}
                      aria-hidden="true"
                    >
                      {entry.image ? (
                        <img src={assetUrl(entry.image)} alt="" loading="lazy" />
                      ) : null}
                    </span>
                    <span className="search-result__copy">
                      <span className="search-result__meta">
                        {entry.category.name} / {entry.section.name}
                        {entry.group ? ` / ${entry.group.name}` : ""}
                      </span>
                      <strong>{entry.name}</strong>
                      <span className="search-result__summary">{entry.summary}</span>
                    </span>
                    <ArrowUpRight size={17} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className="search-dialog__footer">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> 选择
          </span>
          <span>
            <kbd>Enter</kbd> 打开
          </span>
          <span>
            <kbd>Esc</kbd> 关闭
          </span>
        </div>
      </div>
    </div>
  );
}
