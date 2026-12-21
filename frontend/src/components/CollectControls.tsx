import { Check, CheckCheck, CircleDashed, Eraser, ListChecks } from "lucide-react";
import type { MouseEvent } from "react";
import type { SyncStatus } from "../lib/types";

export type CollectView = "all" | "todo" | "done";

const STORE_HINT: Record<SyncStatus, string> = {
  loading: "与菜肴分册列表实时联动 · 正在读取项目本地目录…",
  saving: "与菜肴分册列表实时联动 · 正在写入项目本地目录…",
  saved: "与菜肴分册列表实时联动 · 已持久化到项目本地目录",
  offline: "后端未连接：改动暂存当前浏览器，恢复后自动写入项目目录",
};

const STORE_SHORT: Record<SyncStatus, string> = {
  loading: "读取中…",
  saving: "保存中…",
  saved: "已存本地目录",
  offline: "离线暂存",
};

/** 列表卡片 / 表格行右上角的圆形勾选钮；阻止冒泡，避免触发卡片跳转。 */
export function CollectDot({
  checked,
  onToggle,
  label,
}: {
  checked: boolean;
  onToggle: () => void;
  label: string;
}) {
  const stop = (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
  };
  return (
    <button
      type="button"
      className={`collect-dot${checked ? " is-on" : ""}`}
      role="checkbox"
      aria-checked={checked}
      title={checked ? `取消收集：${label}` : `标记已收集：${label}`}
      aria-label={checked ? `取消收集${label}` : `标记${label}为已收集`}
      onClick={(event) => {
        stop(event);
        onToggle();
      }}
      onMouseDown={stop}
    >
      <Check size={12} strokeWidth={3} />
    </button>
  );
}

/** 详情页里的勾勾册联动开关。 */
export function CollectToggle({
  checked,
  onToggle,
  collectedCount,
  totalCount,
  syncStatus = "saved",
}: {
  checked: boolean;
  onToggle: () => void;
  collectedCount: number;
  totalCount?: number;
  syncStatus?: SyncStatus;
}) {
  return (
    <div className={`collect-toggle${checked ? " is-on" : ""}`}>
      <button
        type="button"
        className="collect-toggle__btn"
        role="checkbox"
        aria-checked={checked}
        onClick={onToggle}
      >
        <span className="collect-toggle__box">
          <Check size={15} strokeWidth={3} />
        </span>
        <span className="collect-toggle__copy">
          <strong>{checked ? "已收入勾勾册" : "标记为已收集"}</strong>
          <small>{STORE_HINT[syncStatus]}</small>
        </span>
      </button>
      <span className="collect-toggle__stat">
        {totalCount ? (
          <>
            本册进度 <b>{collectedCount}</b> / {totalCount}
          </>
        ) : (
          <>
            勾勾册已收集 <b>{collectedCount}</b> 项
          </>
        )}
      </span>
    </div>
  );
}

/** 分册顶部的勾勾册进度与批量操作条。 */
export function CollectionBar({
  view,
  onViewChange,
  done,
  total,
  filteredCount,
  filteredDone,
  onCheckFiltered,
  onUncheckFiltered,
  onClear,
  syncStatus = "saved",
}: {
  view: CollectView;
  onViewChange: (view: CollectView) => void;
  done: number;
  total: number;
  filteredCount: number;
  filteredDone: number;
  onCheckFiltered: () => void;
  onUncheckFiltered: () => void;
  onClear: () => void;
  syncStatus?: SyncStatus;
}) {
  const pct = total ? Math.floor((done * 1000) / total) / 10 : 0;
  const filtered = filteredCount !== total;
  return (
    <section className="collect-bar" aria-label="菜肴勾勾册">
      <div className="collect-bar__summary">
        <span className="collect-bar__title">
          <ListChecks size={15} /> 勾勾册
          <i className={`collect-bar__store is-${syncStatus}`}>{STORE_SHORT[syncStatus]}</i>
        </span>
        <span className="collect-bar__num">
          已收集 <b>{done}</b> / {total}（{pct}%），还差 <b>{total - done}</b> 个
          {filtered ? (
            <em>
              ；当前筛选 {filteredCount} 个，已收集 {filteredDone} 个
            </em>
          ) : null}
        </span>
        <div className="collect-bar__track" aria-hidden="true">
          <i style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="collect-bar__tools">
        <div className="collect-bar__views" role="group" aria-label="按收集状态筛选">
          {(
            [
              ["all", "全部"],
              ["todo", "未收集"],
              ["done", "已收集"],
            ] as [CollectView, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={view === key ? "is-on" : ""}
              aria-pressed={view === key}
              onClick={() => onViewChange(key)}
            >
              {key === "todo" ? <CircleDashed size={11} /> : null}
              {label}
            </button>
          ))}
        </div>
        <button type="button" className="collect-bar__action" onClick={onCheckFiltered}>
          <CheckCheck size={12} /> 勾选{filtered ? "筛选结果" : "本册全部"}
        </button>
        <button type="button" className="collect-bar__action" onClick={onUncheckFiltered}>
          取消{filtered ? "筛选结果" : "本册全部"}
        </button>
        <button
          type="button"
          className="collect-bar__action collect-bar__action--danger"
          onClick={onClear}
          disabled={!done}
        >
          <Eraser size={12} /> 清空记录
        </button>
      </div>
    </section>
  );
}
