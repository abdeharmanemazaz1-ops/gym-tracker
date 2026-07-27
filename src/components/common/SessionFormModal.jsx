import { useEffect, useRef, useState } from 'react';
import Modal from './Modal.jsx';
import { addSession, updateSession } from '../../services/dataService.js';
import { todayStr } from '../../utils/dateUtils.js';
import { sessionBestValue, unitSuffix } from '../../utils/exerciseUtils.js';

function emptySet(unit) {
  if (unit === 'kg') return { weight: '', reps: '' };
  if (unit === 'min') return { duration: '' };
  return { reps: '' };
}

function playBeep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 880;
    gain.gain.value = 0.15;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
    osc.onended = () => ctx.close();
  } catch {
    // Web Audio unavailable — fail silently, timer still completes visually.
  }
}

const REST_PRESETS = [60, 90, 120];
const ENERGY_OPTIONS = [
  { value: 'tired', emoji: '😴', label: 'Tired' },
  { value: 'normal', emoji: '😐', label: 'Normal' },
  { value: 'great', emoji: '💪', label: 'Great' },
];

export default function SessionFormModal({ isOpen, onClose, exercises, sessions = [], exerciseId: presetId, onSaved }) {
  const [exerciseId, setExerciseId] = useState(presetId || '');
  const [date, setDate] = useState(todayStr());
  const [sets, setSets] = useState([]);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [restRemaining, setRestRemaining] = useState(null);
  const restIntervalRef = useRef(null);

  const [step, setStep] = useState('form'); // 'form' | 'postsave'
  const [savedSession, setSavedSession] = useState(null);
  const [isPR, setIsPR] = useState(false);

  const exercise = exercises.find((e) => e.id === exerciseId);

  useEffect(() => {
    if (!isOpen) return;
    const initialId = presetId || (exercises[0]?.id ?? '');
    setExerciseId(initialId);
    setDate(todayStr());
    const unit = exercises.find((e) => e.id === initialId)?.unit || 'kg';
    setSets([emptySet(unit)]);
    setNotes('');
    setError('');
    setStep('form');
    setSavedSession(null);
    setIsPR(false);
    clearInterval(restIntervalRef.current);
    setRestRemaining(null);
  }, [isOpen, presetId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => clearInterval(restIntervalRef.current), []);

  const startRest = (seconds) => {
    clearInterval(restIntervalRef.current);
    setRestRemaining(seconds);
    restIntervalRef.current = setInterval(() => {
      setRestRemaining((prev) => {
        if (prev === null || prev <= 1) {
          clearInterval(restIntervalRef.current);
          playBeep();
          return null;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const stopRest = () => {
    clearInterval(restIntervalRef.current);
    setRestRemaining(null);
  };

  const handleExerciseChange = (id) => {
    setExerciseId(id);
    const unit = exercises.find((e) => e.id === id)?.unit || 'kg';
    setSets([emptySet(unit)]);
  };

  const updateSet = (index, field, value) => {
    setSets((prev) => prev.map((s, i) => (i === index ? { ...s, [field]: value } : s)));
  };

  const addSetRow = () => setSets((prev) => [...prev, emptySet(exercise?.unit)]);
  const removeSetRow = (index) => setSets((prev) => prev.filter((_, i) => i !== index));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!exerciseId) {
      setError('Choose an exercise.');
      return;
    }
    const cleanedSets = sets
      .map((s) => ({
        weight: s.weight !== undefined && s.weight !== '' ? Number(s.weight) : undefined,
        reps: s.reps !== undefined && s.reps !== '' ? Number(s.reps) : undefined,
        duration: s.duration !== undefined && s.duration !== '' ? Number(s.duration) : undefined,
      }))
      .filter((s) => s.weight !== undefined || s.reps !== undefined || s.duration !== undefined);

    if (cleanedSets.length === 0) {
      setError('Add at least one set.');
      return;
    }

    setError('');
    setSaving(true);
    try {
      const priorSessions = sessions.filter((s) => s.exerciseId === exerciseId);
      const priorBest = priorSessions.reduce((max, s) => Math.max(max, sessionBestValue(s, exercise.unit)), 0);
      const newBest = sessionBestValue({ sets: cleanedSets }, exercise.unit);
      const newIsPR = newBest > priorBest;

      const session = await addSession({ exerciseId, date, sets: cleanedSets, notes });
      setSavedSession(session);
      setIsPR(newIsPR);
      setStep('postsave');
    } catch (err) {
      setError(err.message || 'Could not save this session.');
    } finally {
      setSaving(false);
    }
  };

  const finishPostSave = (energy) => {
    if (energy && savedSession) {
      updateSession(savedSession.id, { energy }).catch(() => {});
    }
    onSaved?.(savedSession);
    onClose();
  };

  if (!exercises.length) {
    return (
      <Modal isOpen={isOpen} onClose={onClose} title="Log Session">
        <p className="text-sm text-white/60">
          You need at least one exercise before logging a session. Head to Performance and create one first.
        </p>
      </Modal>
    );
  }

  if (step === 'postsave') {
    return (
      <Modal isOpen={isOpen} onClose={() => finishPostSave(null)} title="Session Saved">
        <div className="space-y-5 text-center">
          {isPR && (
            <div className="rounded-xl border border-gold/40 bg-gold/10 p-4">
              <p className="text-lg font-extrabold text-gold">🏆 New PR!</p>
              <p className="text-sm text-white/70">{exercise?.name} — that's your best yet.</p>
            </div>
          )}
          <div>
            <p className="mb-3 font-semibold text-white/80">How did it feel?</p>
            <div className="flex justify-center gap-3">
              {ENERGY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => finishPostSave(opt.value)}
                  className="flex flex-1 flex-col items-center gap-1 rounded-xl border border-white/10 bg-surface2 py-4 transition-colors hover:border-accent/50"
                >
                  <span className="text-3xl">{opt.emoji}</span>
                  <span className="text-xs font-semibold text-white/60">{opt.label}</span>
                </button>
              ))}
            </div>
          </div>
          <button type="button" onClick={() => finishPostSave(null)} className="text-sm text-white/40 hover:underline">
            Skip
          </button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Log Session">
      <form onSubmit={handleSubmit} className="space-y-5">
        {!presetId && (
          <div>
            <label className="label" htmlFor="session-exercise">Exercise</label>
            <select
              id="session-exercise"
              className="input"
              value={exerciseId}
              onChange={(e) => handleExerciseChange(e.target.value)}
            >
              {exercises.map((ex) => (
                <option key={ex.id} value={ex.id}>{ex.name}</option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="label" htmlFor="session-date">Date</label>
          <input
            id="session-date"
            type="date"
            className="input"
            value={date}
            max={todayStr()}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>

        <div className="rounded-xl border border-white/10 bg-surface2 p-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-white/70">Rest timer</span>
            {restRemaining !== null && (
              <span className="font-mono text-lg font-bold text-accent">
                {String(Math.floor(restRemaining / 60)).padStart(2, '0')}:
                {String(restRemaining % 60).padStart(2, '0')}
              </span>
            )}
          </div>
          <div className="mt-2 flex gap-2">
            {REST_PRESETS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => startRest(s)}
                className="btn-ghost flex-1 justify-center !py-1.5 text-sm"
              >
                {s < 60 ? `${s}s` : `${s / 60}min`}
              </button>
            ))}
            {restRemaining !== null && (
              <button type="button" onClick={stopRest} className="btn-ghost !px-3 !py-1.5 text-sm text-red-400">
                Stop
              </button>
            )}
          </div>
        </div>

        <div>
          <span className="label">Sets</span>
          <div className="space-y-2">
            {sets.map((set, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="w-12 shrink-0 text-xs font-semibold text-white/40">Set {i + 1}</span>
                {exercise?.unit === 'kg' && (
                  <>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.5"
                      placeholder="kg"
                      className="input"
                      value={set.weight}
                      onChange={(e) => updateSet(i, 'weight', e.target.value)}
                    />
                    <span className="text-white/30">×</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      placeholder="reps"
                      className="input"
                      value={set.reps}
                      onChange={(e) => updateSet(i, 'reps', e.target.value)}
                    />
                  </>
                )}
                {exercise?.unit === 'min' && (
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.5"
                    placeholder="minutes"
                    className="input"
                    value={set.duration}
                    onChange={(e) => updateSet(i, 'duration', e.target.value)}
                  />
                )}
                {exercise?.unit === 'reps' && (
                  <input
                    type="number"
                    inputMode="numeric"
                    placeholder="reps"
                    className="input"
                    value={set.reps}
                    onChange={(e) => updateSet(i, 'reps', e.target.value)}
                  />
                )}
                {sets.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeSetRow(i)}
                    aria-label="Remove set"
                    className="shrink-0 rounded-lg p-2 text-white/40 hover:bg-white/5 hover:text-red-400"
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>
          <button type="button" onClick={addSetRow} className="btn-ghost mt-2 !px-3 !py-1.5 text-sm">
            + Add set
          </button>
          {exercise && (
            <p className="mt-1 text-xs text-white/30">Tracking in {unitSuffix(exercise.unit)}</p>
          )}
        </div>

        <div>
          <label className="label" htmlFor="session-notes">Notes (optional)</label>
          <textarea
            id="session-notes"
            className="input min-h-[70px] resize-y"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="How did it feel?"
          />
        </div>

        {error && <p className="text-sm font-medium text-red-400">{error}</p>}

        <div className="flex justify-end gap-3 pt-1">
          <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Saving…' : 'Save Session'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
