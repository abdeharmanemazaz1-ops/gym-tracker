import { useState } from 'react';
import { Line, LineChart, ResponsiveContainer } from 'recharts';
import { logWeight } from '../../services/dataService.js';
import { todayStr } from '../../utils/dateUtils.js';

export default function BodyWeightCard({ weightLog, weightUnit }) {
  const [draft, setDraft] = useState('');
  const sorted = [...weightLog].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const last7 = sorted.slice(-7);
  const latest = sorted[sorted.length - 1];
  const todayEntry = sorted.find((w) => w.date === todayStr());

  const handleSave = () => {
    const value = Number(draft);
    if (!value) return;
    logWeight(todayStr(), value).catch(() => {});
    setDraft('');
  };

  return (
    <div className="card">
      <h3 className="mb-3 text-lg font-bold">Body Weight</h3>

      <div className="flex items-center gap-2">
        <input
          type="number"
          step="0.1"
          inputMode="decimal"
          placeholder={todayEntry ? String(todayEntry.weight) : `Today's weight (${weightUnit})`}
          className="input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSave()}
        />
        <button type="button" onClick={handleSave} className="btn-secondary shrink-0">Save</button>
      </div>

      {last7.length > 1 && (
        <div className="mt-4 h-14 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={last7}>
              <Line type="monotone" dataKey="weight" stroke="#FF6B00" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="mt-3 text-sm text-white/50">
        {latest ? `Latest: ${latest.weight}${weightUnit}` : 'No entries yet'}
      </div>
    </div>
  );
}
