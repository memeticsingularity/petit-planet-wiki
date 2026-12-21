/**
 * 只读 API 客户端。
 *
 * 默认走同源 `/api/v1`，由 Vite 开发代理转发到 FastAPI；
 * 部署到独立域名时可通过 `VITE_API_BASE_URL` 覆盖。
 */
import type {
  CategoryDetail,
  CollectionListResponse,
  CollectionOverview,
  CollectionsStateResponse,
  EntryDetail,
  EntryList,
  SearchResponse,
  SiteMeta,
} from "./types";

const API_ROOT = (import.meta.env.VITE_API_BASE_URL ?? "/api/v1").replace(/\/$/, "");
const ASSET_ROOT = (import.meta.env.VITE_ASSET_BASE_URL ?? "").replace(/\/$/, "");

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

interface RequestOptions {
  signal?: AbortSignal;
  method?: "GET" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_ROOT}${path}`, {
      method: options.method ?? "GET",
      headers: {
        Accept: "application/json",
        ...(options.body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new ApiError("暂时连不上资料库，请确认后端服务已启动。", 0);
  }

  if (!response.ok) {
    let message = `请求失败（${response.status}）`;
    try {
      const body = (await response.json()) as { detail?: string };
      if (body.detail) message = body.detail;
    } catch {
      // 响应体不是 JSON 时保留状态码提示。
    }
    throw new ApiError(message, response.status);
  }

  return (await response.json()) as T;
}

/** 后端返回的 `/static/...` 在独立部署时可拼上资源域名。 */
export function assetUrl(path: string | null | undefined): string {
  if (!path) return "";
  if (/^https?:\/\//.test(path)) return path;
  return `${ASSET_ROOT}${path}`;
}

export const api = {
  collections: (signal?: AbortSignal) =>
    request<CollectionOverview>("/collections", { signal }),
  category: (slug: string, signal?: AbortSignal) =>
    request<CategoryDetail>(`/collections/${encodeURIComponent(slug)}`, { signal }),
  entry: (categorySlug: string, entrySlug: string, signal?: AbortSignal) =>
    request<EntryDetail>(
      `/entries/${encodeURIComponent(categorySlug)}/${encodeURIComponent(entrySlug)}`,
      { signal },
    ),
  entries: (params: Record<string, string | number | undefined>, signal?: AbortSignal) => {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== "") search.set(key, String(value));
    });
    return request<EntryList>(`/entries?${search.toString()}`, { signal });
  },
  search: (query: string, signal?: AbortSignal) =>
    request<SearchResponse>(`/search?q=${encodeURIComponent(query)}&limit=20`, { signal }),
  meta: (signal?: AbortSignal) => request<SiteMeta>("/meta", { signal }),
  collectionsState: (signal?: AbortSignal) =>
    request<CollectionsStateResponse>("/state/collections", { signal }),
  patchCollection: (
    category: string,
    delta: { add: string[]; remove: string[] },
    signal?: AbortSignal,
  ) =>
    request<CollectionListResponse>(
      `/state/collections/${encodeURIComponent(category)}`,
      { method: "PATCH", body: delta, signal },
    ),
  putCollection: (category: string, slugs: string[], signal?: AbortSignal) =>
    request<CollectionListResponse>(
      `/state/collections/${encodeURIComponent(category)}`,
      { method: "PUT", body: { slugs }, signal },
    ),
  clearCollection: (category: string, signal?: AbortSignal) =>
    request<CollectionListResponse>(
      `/state/collections/${encodeURIComponent(category)}`,
      { method: "DELETE", signal },
    ),
};
