import { pct } from '../../utils/format.js';

export default function ProgressBar({ current, target, label, sublabel, unit = '', size = 'md' }) {
  const percent = pct(current, target);
  const height = size === 'sm' ? 'h-1.5' : 'h-2.5';

  return (
    <div>
      {(label || sublabel) && (
        <div className="mb-1.5 flex items-baseline justify-between gap-2">
          {label && <span className="text-sm font-semibold text-white/80">{label}</span>}
          {sublabel !== undefined && (
            <span className="text-xs font-medium text-white/40">
              {sublabel ?? `${current}${unit} / ${target}${unit}`}
            </span>
          )}
        </div>
      )}
      <div className={`w-full ${height} overflow-hidden rounded-full bg-white/10`}>
        <div
          className={`${height} rounded-full bg-gradient-to-r from-accent to-accent-hover transition-all duration-500`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
