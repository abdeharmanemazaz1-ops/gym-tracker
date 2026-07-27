import { CATEGORY_COLORS } from '../../utils/exerciseUtils.js';

export function CategoryBadge({ category }) {
  const cls = CATEGORY_COLORS[category] || CATEGORY_COLORS.Other;
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}`}>
      {category}
    </span>
  );
}

export function TrendArrow({ trend }) {
  if (trend === 'up') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-bold text-green-400">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d="M12 19V5M5 12l7-7 7 7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Up
      </span>
    );
  }
  if (trend === 'down') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-bold text-red-400">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d="M12 5v14M5 12l7 7 7-7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Down
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-bold text-white/40">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
        <path d="M5 12h14" strokeLinecap="round" />
      </svg>
      Flat
    </span>
  );
}

export function PRBadge({ className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-gold/40 bg-gold/15 px-2 py-0.5 text-xs font-bold text-gold ${className}`}
      title="Personal Record"
    >
      🏆 PR
    </span>
  );
}
