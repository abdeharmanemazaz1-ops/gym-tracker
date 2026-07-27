import { PRBadge } from '../common/Badge.jsx';
import { formatSetsSummary, sortedByDate } from '../../utils/exerciseUtils.js';
import { formatDisplayDate, parseDateStr } from '../../utils/dateUtils.js';

const ENERGY_EMOJI = { tired: '😴', normal: '😐', great: '💪' };

export default function SessionHistoryTable({ sessions, unit, prSessionId, onDelete }) {
  const sorted = [...sortedByDate(sessions)].reverse();

  if (sorted.length === 0) {
    return <p className="text-sm text-white/40">No sessions logged yet.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[480px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-white/10 text-left text-white/40">
            <th className="pb-2 pr-4 font-semibold">Date</th>
            <th className="pb-2 pr-4 font-semibold">Sets</th>
            <th className="pb-2 pr-4 font-semibold">Notes</th>
            <th className="pb-2 font-semibold" />
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {sorted.map((session) => (
            <tr key={session.id} className="align-top">
              <td className="py-3 pr-4 whitespace-nowrap font-medium">
                <div className="flex items-center gap-2">
                  {formatDisplayDate(parseDateStr(session.date))}
                  {session.energy && <span title={session.energy}>{ENERGY_EMOJI[session.energy]}</span>}
                  {session.id === prSessionId && <PRBadge />}
                </div>
              </td>
              <td className="py-3 pr-4 text-white/80">{formatSetsSummary(session.sets, unit)}</td>
              <td className="py-3 pr-4 text-white/50">{session.notes || '—'}</td>
              <td className="py-3 text-right">
                {onDelete && (
                  <button
                    type="button"
                    onClick={() => onDelete(session.id)}
                    className="rounded-lg p-1.5 text-white/30 hover:bg-white/5 hover:text-red-400"
                    aria-label="Delete session"
                  >
                    ✕
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
