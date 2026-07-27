import { useState } from 'react';
import { clearAllData, exportAllData, updateSettings } from '../services/dataService.js';
import { useSettings } from '../hooks/useSettings.js';
import Modal from '../components/common/Modal.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';

export default function Settings() {
  const { user, signOut } = useAuth();
  const { settings } = useSettings();
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [clearing, setClearing] = useState(false);

  const save = (updates) => {
    updateSettings(updates).catch(() => {});
  };

  const handleClearAll = async () => {
    setClearing(true);
    try {
      await clearAllData();
      window.location.reload();
    } catch {
      setClearing(false);
    }
  };

  return (
    <div className="max-w-xl space-y-8">
      <h1 className="text-2xl font-extrabold md:text-3xl">Settings</h1>

      <section className="card space-y-4">
        <h2 className="text-lg font-bold">Account</h2>
        <p className="text-sm text-white/60">Signed in as <span className="font-semibold text-white">{user?.email}</span></p>
        <button type="button" onClick={signOut} className="btn-secondary">
          Sign Out
        </button>
      </section>

      <section className="card space-y-5">
        <h2 className="text-lg font-bold">Profile</h2>
        <div>
          <label className="label" htmlFor="settings-name">Your name</label>
          <input
            id="settings-name"
            className="input"
            value={settings.name}
            onChange={(e) => save({ name: e.target.value })}
          />
        </div>
        <div>
          <label className="label" htmlFor="settings-weight-unit">Weight unit</label>
          <select
            id="settings-weight-unit"
            className="input"
            value={settings.weightUnit}
            onChange={(e) => save({ weightUnit: e.target.value })}
          >
            <option value="kg">Kilograms (kg)</option>
            <option value="lbs">Pounds (lbs)</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="settings-calorie-goal">Daily calorie goal</label>
          <input
            id="settings-calorie-goal"
            type="number"
            className="input"
            value={settings.dailyCalorieGoal}
            onChange={(e) => save({ dailyCalorieGoal: Number(e.target.value) || 0 })}
          />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="label" htmlFor="settings-protein-goal">Protein (g)</label>
            <input
              id="settings-protein-goal"
              type="number"
              className="input"
              value={settings.dailyProteinGoal}
              onChange={(e) => save({ dailyProteinGoal: Number(e.target.value) || 0 })}
            />
          </div>
          <div>
            <label className="label" htmlFor="settings-carbs-goal">Carbs (g)</label>
            <input
              id="settings-carbs-goal"
              type="number"
              className="input"
              value={settings.dailyCarbsGoal}
              onChange={(e) => save({ dailyCarbsGoal: Number(e.target.value) || 0 })}
            />
          </div>
          <div>
            <label className="label" htmlFor="settings-fat-goal">Fat (g)</label>
            <input
              id="settings-fat-goal"
              type="number"
              className="input"
              value={settings.dailyFatGoal}
              onChange={(e) => save({ dailyFatGoal: Number(e.target.value) || 0 })}
            />
          </div>
        </div>
      </section>

      <section className="card space-y-2">
        <h2 className="text-lg font-bold">AI Meal Analysis</h2>
        <p className="text-sm text-white/50">
          "Analyze with Claude" in Calories works out of the box — no setup needed. To keep things fair for
          everyone, each account gets up to 20 AI analyses per day.
        </p>
      </section>

      <section className="card space-y-4">
        <h2 className="text-lg font-bold">Data</h2>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => exportAllData()} className="btn-secondary">
            Export Data (JSON)
          </button>
          <button type="button" onClick={() => setConfirmClearOpen(true)} className="btn-secondary border-red-500/30 text-red-400 hover:border-red-500/50">
            Clear All Data
          </button>
        </div>
      </section>

      <section className="card space-y-3">
        <h2 className="text-lg font-bold">Keyboard Shortcuts</h2>
        <div className="flex items-center justify-between text-sm">
          <span className="text-white/60">Quick-add (new session or meal)</span>
          <kbd className="rounded-md border border-white/20 bg-surface2 px-2 py-1 font-mono text-xs">N</kbd>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-white/60">Close any open modal</span>
          <kbd className="rounded-md border border-white/20 bg-surface2 px-2 py-1 font-mono text-xs">Esc</kbd>
        </div>
      </section>

      <Modal isOpen={confirmClearOpen} onClose={() => setConfirmClearOpen(false)} title="Clear all data?">
        <p className="text-sm text-white/60">
          This permanently deletes every exercise, session, goal, plan, and meal log in your account. Your login
          itself is untouched. This cannot be undone.
        </p>
        <div className="mt-5 flex justify-end gap-3">
          <button type="button" onClick={() => setConfirmClearOpen(false)} className="btn-ghost">Cancel</button>
          <button type="button" onClick={handleClearAll} disabled={clearing} className="btn-primary bg-red-600 hover:bg-red-500">
            {clearing ? 'Deleting…' : 'Delete Everything'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
