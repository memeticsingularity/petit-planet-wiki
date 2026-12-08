import type { CSSProperties } from "react";

/** 站点标记：四瓣花与叶子的组合，配色与游戏内的柔和色盘呼应。 */
export function LogoMark({ size = 44 }: { size?: number }) {
  return (
    <svg
      className="logo-mark"
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label="万象手账标志"
    >
      <rect width="64" height="64" rx="19" fill="#f1e8d2" />
      <path
        d="M32 12c5.1 5.5 7.7 10.4 7.7 15 0 4.9-3.4 8.2-7.7 10.9-4.3-2.7-7.7-6-7.7-10.9 0-4.6 2.6-9.5 7.7-15Z"
        fill="#7d9b58"
      />
      <path
        d="M52 32c-5.5 5.1-10.4 7.7-15 7.7-4.9 0-8.2-3.4-10.9-7.7 2.7-4.3 6-7.7 10.9-7.7C41.6 24.3 46.5 26.9 52 32Z"
        fill="#e7b84d"
      />
      <path
        d="M32 52c-5.1-5.5-7.7-10.4-7.7-15 0-4.9 3.4-8.2 7.7-10.9 4.3 2.7 7.7 6 7.7 10.9 0 4.6-2.6 9.5-7.7 15Z"
        fill="#d9955e"
      />
      <path
        d="M12 32c5.5-5.1 10.4-7.7 15-7.7 4.9 0 8.2 3.4 10.9 7.7-2.7 4.3-6 7.7-10.9 7.7C22.4 39.7 17.5 37.1 12 32Z"
        fill="#6f9c97"
      />
      <circle cx="32" cy="32" r="4.4" fill="#fffdf7" />
    </svg>
  );
}

/** 页面上零散的小装饰，纯展示，不进入无障碍树。 */
export function Sparkle({
  size = 18,
  className,
  style,
}: {
  size?: number;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      style={style}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
    >
      <path
        d="M12 2.5c.7 4.9 2.6 6.8 7.5 7.5-4.9.7-6.8 2.6-7.5 7.5-.7-4.9-2.6-6.8-7.5-7.5 4.9-.7 6.8-2.6 7.5-7.5Z"
        fill="currentColor"
      />
    </svg>
  );
}
