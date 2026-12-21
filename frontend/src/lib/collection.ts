/** 勾勾册持久化：以项目本地记忆目录（后端 API）为准，浏览器 localStorage 做即时兜底。
 *
 * - 读取：先渲染 localStorage 缓存，再拉取 `GET /state/collections` 合并服务端记录；
 *   旧版仅存在浏览器里的勾选会在首次连接时自动迁移入库。
 * - 写入：勾选 / 取消先乐观更新界面，再通过 `PATCH /state/collections/{category}` 原子合并；
 *   未确认成功的增量写入 `ppw-collect-pending-v1` 队列，断连恢复或切回标签页时自动补写。
 * - 同一标签页通过 `useSyncExternalStore` 即时联动，其他标签页通过 `storage` 事件同步。
 */

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { api } from "./api";
import type { SyncStatus } from "./types";

const STORAGE_KEY = "ppw-collect-v1";
const PENDING_KEY = "ppw-collect-pending-v1";
const MIGRATED_KEY = "ppw-collect-migrated-v1";

type CollectionState = Record<string, string[]>;
type PendingOps = Record<string, Record<string, boolean>>;
type Listener = () => void;

interface CollectionSnapshot {
  sets: Record<string, ReadonlySet<string>>;
  status: SyncStatus;
}

const EMPTY_SET: ReadonlySet<string> = new Set();
const EMPTY_SNAPSHOT: CollectionSnapshot = { sets: {}, status: "loading" };

const listeners = new Set<Listener>();
let cache: CollectionState | null = null;
let pending: PendingOps | null = null;
let snapshot: CollectionSnapshot = EMPTY_SNAPSHOT;
let syncing = false;
const flushing = new Set<string>();

function emit() {
  snapshot = {
    sets: Object.fromEntries(
      Object.entries(cache ?? {}).map(([key, slugs]) => [key, new Set(slugs)]),
    ),
    status: snapshot.status,
  };
  listeners.forEach((fn) => fn());
}

function setStatus(status: SyncStatus) {
  if (snapshot.status === status) return;
  snapshot = { sets: snapshot.sets, status };
  listeners.forEach((fn) => fn());
}

function readCache(): CollectionState {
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

function readPending(): PendingOps {
  if (pending) return pending;
  try {
    const raw = window.localStorage.getItem(PENDING_KEY);
    const parsed = raw ? (JSON.parse(raw) as PendingOps) : {};
    pending = parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    pending = {};
  }
  return pending;
}

function persistLocal() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cache ?? {}));
  } catch {
    // 存储满或隐私模式下仍保留内存态
  }
}

function persistPending() {
  try {
    const ops = readPending();
    if (Object.keys(ops).length) {
      window.localStorage.setItem(PENDING_KEY, JSON.stringify(ops));
    } else {
      window.localStorage.removeItem(PENDING_KEY);
    }
  } catch {
    // 忽略持久化异常，下次操作仍会重试
  }
}

function hasPendingOps(): boolean {
  return Object.values(readPending()).some((ops) => Object.keys(ops).length > 0);
}

function applyOps(slugs: Iterable<string>, ops: Record<string, boolean>): string[] {
  const next = new Set(slugs);
  Object.entries(ops).forEach(([slug, on]) => (on ? next.add(slug) : next.delete(slug)));
  return Array.from(next).sort();
}

async function flushCategory(category: string) {
  const ops = readPending()[category];
  if (!ops || !Object.keys(ops).length || flushing.has(category)) return;
  flushing.add(category);
  setStatus("saving");
  const sent = { ...ops };
  const add = Object.keys(sent).filter((slug) => sent[slug]);
  const remove = Object.keys(sent).filter((slug) => !sent[slug]);
  try {
    const res = await api.patchCollection(category, { add, remove });
    const currentOps = readPending();
    const remaining = { ...(currentOps[category] ?? {}) };
    Object.entries(sent).forEach(([slug, on]) => {
      if (remaining[slug] === on) delete remaining[slug];
    });
    if (Object.keys(remaining).length) currentOps[category] = remaining;
    else delete currentOps[category];
    persistPending();

    const state = readCache();
    state[category] = res.slugs;
    persistLocal();
    emit();
    if (Object.keys(remaining).length) {
      await flushCategory(category);
    } else {
      setStatus(hasPendingOps() ? "saving" : "saved");
    }
  } catch {
    setStatus("offline");
  } finally {
    flushing.delete(category);
  }
}

async function flushAll() {
  const ops = readPending();
  await Promise.all(Object.keys(ops).map((category) => flushCategory(category)));
}

async function syncFromServer() {
  if (syncing) return;
  syncing = true;
  setStatus("loading");
  try {
    const remote = await api.collectionsState();
    const state = { ...readCache() };
    const ops = readPending();
    const serverLists = remote.lists ?? {};

    // 首次从纯 localStorage 版本升级：把浏览器里已有的勾选一次性并入项目目录
    let firstMigration = false;
    try {
      firstMigration = !window.localStorage.getItem(MIGRATED_KEY);
    } catch {
      firstMigration = false;
    }

    const categories = new Set([...Object.keys(state), ...Object.keys(serverLists), ...Object.keys(ops)]);
    categories.forEach((category) => {
      let merged = new Set(serverLists[category] ?? []);
      if (firstMigration && state[category]?.length) {
        state[category].forEach((slug) => merged.add(slug));
        ops[category] = { ...(ops[category] ?? {}) };
        state[category].forEach((slug) => {
          if (!(slug in ops[category])) ops[category][slug] = true;
        });
      }
      state[category] = applyOps(merged, ops[category] ?? {});
    });

    cache = state;
    persistLocal();
    try {
      window.localStorage.setItem(MIGRATED_KEY, "1");
    } catch {
      // 忽略标记写入失败
    }
    persistPending();
    emit();
    if (hasPendingOps()) {
      await flushAll();
    } else {
      setStatus("saved");
    }
  } catch {
    setStatus("offline");
  } finally {
    syncing = false;
  }
}

function ensureStarted() {
  if (!cache) {
    readCache();
    readPending();
    emit();
    void syncFromServer();
  }
}

function subscribe(listener: Listener) {
  ensureStarted();
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      cache = null;
      readCache();
      emit();
    } else if (event.key === PENDING_KEY) {
      pending = null;
      readPending();
      void flushAll();
    }
  };
  const onVisible = () => {
    if (document.visibilityState === "visible") void syncFromServer();
  };
  const onOnline = () => void syncFromServer();
  window.addEventListener("storage", onStorage);
  window.addEventListener("online", onOnline);
  document.addEventListener("visibilitychange", onVisible);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("online", onOnline);
    document.removeEventListener("visibilitychange", onVisible);
  };
}

function getSnapshot(): CollectionSnapshot {
  return cache ? snapshot : EMPTY_SNAPSHOT;
}

function queueOps(category: string, changes: Record<string, boolean>) {
  const state = readCache();
  const ops = readPending();
  const categoryOps = { ...(ops[category] ?? {}), ...changes };
  ops[category] = categoryOps;
  state[category] = applyOps(state[category] ?? [], changes);
  cache = state;
  persistLocal();
  persistPending();
  emit();
  void flushCategory(category);
}

export function useCollection(category: string) {
  const { sets, status } = useSyncExternalStore(subscribe, getSnapshot, () => EMPTY_SNAPSHOT);
  useEffect(() => {
    ensureStarted();
  }, []);

  const collected = sets[category] ?? EMPTY_SET;
  const has = useCallback((slug: string) => collected.has(slug), [collected]);

  const toggle = useCallback(
    (slug: string) => {
      queueOps(category, { [slug]: !collected.has(slug) });
    },
    [category, collected],
  );

  const setMany = useCallback(
    (slugs: string[], on: boolean) => {
      const changes: Record<string, boolean> = {};
      slugs.forEach((slug) => {
        changes[slug] = on;
      });
      queueOps(category, changes);
    },
    [category],
  );

  const clear = useCallback(() => {
    const changes: Record<string, boolean> = {};
    collected.forEach((slug) => {
      changes[slug] = false;
    });
    queueOps(category, changes);
  }, [category, collected]);

  return { collected, count: collected.size, status, has, toggle, setMany, clear };
}
