import { useEffect, useState } from "react";

/** 延迟写入，避免搜索框每次按键都打请求。 */
export function useDebouncedValue<T>(value: T, delay = 280): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

/** 页面标题统一带站点后缀。 */
export function useDocumentTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} · 星布谷地万象手账` : "星布谷地 · 万象手账";
  }, [title]);
}

export function useBodyScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [locked]);
}
