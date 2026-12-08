import type { ReactNode } from "react";
import { AlertCircle, Leaf, RotateCcw } from "lucide-react";

export function LoadingState({ label = "正在翻找这一页…" }: { label?: string }) {
  return (
    <div className="state state--loading" role="status" aria-live="polite">
      <span className="loader-leaf">
        <Leaf size={22} />
      </span>
      <p>{label}</p>
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="state state--error" role="alert">
      <span className="state__icon">
        <AlertCircle size={24} />
      </span>
      <h2>这一页暂时没有翻开</h2>
      <p>{message}</p>
      {onRetry ? (
        <button className="button button--ghost" type="button" onClick={onRetry}>
          <RotateCcw size={16} />
          再试一次
        </button>
      ) : null}
    </div>
  );
}

export function EmptyState({
  title = "还没有收录到这一页",
  description = "资料正在慢慢补完，先去别处逛逛吧。",
  action,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="state state--empty">
      <span className="state__icon">
        <Leaf size={24} />
      </span>
      <h2>{title}</h2>
      <p>{description}</p>
      {action}
    </div>
  );
}
