/** 稀有度用游戏图鉴相同的四角小星表示。 */
export function RarityMark({ value }: { value: number }) {
  const safeValue = Math.max(1, Math.min(3, value));
  return (
    <span className="rarity" aria-label={`稀有度 ${safeValue} 星`}>
      {Array.from({ length: safeValue }, (_, index) => (
        <svg key={index} width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
          <path
            d="M7 1.1c.5 3.1 1.8 4.4 4.9 4.9-3.1.5-4.4 1.8-4.9 4.9C6.5 7.8 5.2 6.5 2.1 6 5.2 5.5 6.5 4.2 7 1.1Z"
            fill="currentColor"
          />
        </svg>
      ))}
    </span>
  );
}
