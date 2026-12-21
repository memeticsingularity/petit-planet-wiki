/** 本地勾勾册存储：按分册 slug 记录已收集条目的 slug。
 *
 * - 未登录的本地站点直接落在浏览器 localStorage（`ppw-collect-v1`）；
 * - 同一标签页内的列表页 / 详情页通过 `useSyncExternalStore` 即时联动；
 * - 其他标签页通过 `storage` 事件重新读取，避免互相覆盖。
 */

import { useCallback, useSyncExternalStore } from "react";

const STORAGE_KEY = "ppw-collect-v1";
const EMPTY_SET: ReadonlySet<string> = new Set();

type CollectionState = Record<string, string[]>;
type Listener = () => void;

const listeners = new Set<Listener>();
let cache: CollectionState | null = null;
let snapshot: Record<string, ReadonlySet<string>> = {};

function readState(): CollectionState {
  if (cache) return cache;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as CollectionState) : {};
    cache = parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    cache = {};
  }
  return cache;
}

function rebuildSnapshot(state: CollectionState) {
  snapshot = Object.fromEntries(
    Object.entries(state).map(([key, slugs]) => [key, new Set(slugs)]),
  );
}

function getSet(category: string): ReadonlySet<string> {
  readState();
  return snapshot[category] ?? EMPTY_SET;
}

function subscribe(listener: Listener) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;
    cache = null;
    rebuildSnapshot(readState());
    listeners.forEach((fn) => fn());
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function persist(category: string, nextSet: ReadonlySet<string>) {
  const state = { ...readState(), [category]: Array.from(nextSet).sort() };
  cache = state;
  rebuildSnapshot(state);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // 隐私模式或存储满时仍保留当前会话内的勾选状态
  }
  listeners.forEach((fn) => fn());
}

export function useCollection(category: string) {
  const collected = useSyncExternalStore(
    subscribe,
    () => getSet(category),
    () => EMPTY_SET,
  );

  const has = useCallback((slug: string) => collected.has(slug), [collected]);

  const toggle = useCallback(
    (slug: string) => {
      const next = new Set(getSet(category));
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      persist(category, next);
    },
    [category],
  );

  const setMany = useCallback(
    (slugs: string[], on: boolean) => {
      const next = new Set(getSet(category));
      slugs.forEach((slug) => (on ? next.add(slug) : next.delete(slug)));
      persist(category, next);
    },
    [category],
  );

  const clear = useCallback(() => persist(category, new Set()), [category]);

  return { collected, count: collected.size, has, toggle, setMany, clear };
}
