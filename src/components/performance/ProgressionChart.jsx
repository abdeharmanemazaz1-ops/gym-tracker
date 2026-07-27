import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatShortDate, parseDateStr } from '../../utils/dateUtils.js';
import { sessionBestValue, sortedByDate, unitSuffix } from '../../utils/exerciseUtils.js';

function CustomDot({ cx, cy, payload }) {
  if (payload.isPR) {
    return (
      <g>
        <circle cx={cx} cy={cy} r={7} fill="#FFD24C" stroke="#0A0A0A" strokeWidth={2} />
        <text x={cx} y={cy - 12} textAnchor="middle" fontSize={12} fill="#FFD24C" fontWeight="bold">
          🏆
        </text>
      </g>
    );
  }
  return <circle cx={cx} cy={cy} r={3.5} fill="#FF6B00" />;
}

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  return (
    <div className="rounded-lg border border-white/10 bg-surface2 px-3 py-2 text-sm shadow-xl">
      <p className="font-semibold">{point.dateLabel}</p>
      <p className="text-white/70">
        {point.value}
        {point.unitSuffix} {point.isPR && <span className="ml-1 font-bold text-gold">PR</span>}
      </p>
    </div>
  );
}

export default function ProgressionChart({ sessions, unit, prSessionId }) {
  const sorted = sortedByDate(sessions).slice(-30);
  const data = sorted.map((s) => ({
    date: s.date,
    dateLabel: formatShortDate(parseDateStr(s.date)),
    value: sessionBestValue(s, unit),
    unitSuffix: unitSuffix(unit),
    isPR: s.id === prSessionId,
  }));

  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-white/40">
        Log a session to see your progression chart.
      </div>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 16, right: 16, bottom: 0, left: -16 }}>
          <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
          <XAxis dataKey="dateLabel" stroke="rgba(255,255,255,0.4)" fontSize={12} tickMargin={8} />
          <YAxis stroke="rgba(255,255,255,0.4)" fontSize={12} width={40} />
          <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'rgba(255,107,0,0.3)' }} />
          <Line
            type="monotone"
            dataKey="value"
            stroke="#FF6B00"
            strokeWidth={2.5}
            dot={<CustomDot />}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
