import { useEffect, useRef, useState } from 'react';
import Modal from '../common/Modal.jsx';
import MacroDonutChart from './MacroDonutChart.jsx';
import { analyzeMealPhoto, recalculateItemForAmount } from '../../services/anthropicService.js';
import { addMealLog, addSavedMeal } from '../../services/dataService.js';
import { getSignedPhotoUrl, uploadMealPhoto } from '../../services/storageService.js';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { fileToDataUrl, round1 } from '../../utils/format.js';
import { compressImageDataUrl } from '../../utils/image.js';

const SpeechRecognitionAPI =
  typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

/** Pulls a leading number (grams, ml, count…) out of a free-text quantity like "180g cooked". */
function parseAmountFromQuantity(quantity) {
  const match = String(quantity ?? '').match(/(\d+(\.\d+)?)/);
  return match ? Number(match[1]) : 100;
}

/** Replaces the leading number in a quantity string with a new amount, keeping the rest of the text. */
function syncQuantityText(quantity, newAmount) {
  const str = String(quantity ?? '');
  if (/\d+(\.\d+)?/.test(str)) {
    return str.replace(/\d+(\.\d+)?/, String(newAmount));
  }
  return String(newAmount);
}

/** Ensures every item has a numeric `amount` driving the amount field. */
function ensureItemAmounts(items = []) {
  return items.map((it) => ({
    ...it,
    amount: it.amount !== undefined && it.amount !== null && it.amount !== '' ? Number(it.amount) : parseAmountFromQuantity(it.quantity),
  }));
}

function sumTotals(items = []) {
  return items.reduce(
    (acc, it) => ({
      totalCalories: acc.totalCalories + (Number(it.calories) || 0),
      totalProtein: acc.totalProtein + (Number(it.protein) || 0),
      totalCarbs: acc.totalCarbs + (Number(it.carbs) || 0),
      totalFat: acc.totalFat + (Number(it.fat) || 0),
    }),
    { totalCalories: 0, totalProtein: 0, totalCarbs: 0, totalFat: 0 }
  );
}

/** Fallback if the Claude call fails (e.g. daily limit reached): simple proportional scaling. */
function scaleLocally(item, newAmount) {
  const oldAmount = Number(item.amount) || 0;
  if (!oldAmount) return { calories: item.calories, protein: item.protein, carbs: item.carbs, fat: item.fat };
  const scale = newAmount / oldAmount;
  return {
    calories: Math.round((Number(item.calories) || 0) * scale),
    protein: round1((Number(item.protein) || 0) * scale),
    carbs: round1((Number(item.carbs) || 0) * scale),
    fat: round1((Number(item.fat) || 0) * scale),
  };
}

function MealItemRow({ item, index, onFieldChange, onAmountCommitted, onRemove }) {
  const [amountDraft, setAmountDraft] = useState(String(item.amount ?? ''));
  const [recalculating, setRecalculating] = useState(false);
  const [recalcNote, setRecalcNote] = useState('');

  useEffect(() => {
    setAmountDraft(String(item.amount ?? ''));
  }, [item.amount]);

  const commitAmount = async () => {
    const newAmount = Number(amountDraft);
    if (amountDraft === '' || Number.isNaN(newAmount) || newAmount === Number(item.amount)) {
      setAmountDraft(String(item.amount ?? ''));
      return;
    }
    setRecalcNote('');
    setRecalculating(true);
    try {
      const result = await recalculateItemForAmount({ item, newAmount });
      onAmountCommitted(index, newAmount, result);
    } catch (err) {
      setRecalcNote(err.message || 'AI recalculation failed — used an estimate instead.');
      onAmountCommitted(index, newAmount, scaleLocally(item, newAmount));
    } finally {
      setRecalculating(false);
    }
  };

  return (
    <div className="rounded-lg border border-white/10 bg-surface p-3">
      <div className="flex items-center gap-2">
        <input
          className="input flex-1 !py-1.5 font-semibold"
          value={item.name}
          onChange={(e) => onFieldChange(index, 'name', e.target.value)}
          placeholder="Item name"
        />
        <button
          type="button"
          onClick={() => onRemove(index)}
          className="shrink-0 rounded-lg p-1.5 text-white/40 hover:bg-white/5 hover:text-red-400"
          aria-label="Remove item"
        >
          ✕
        </button>
      </div>
      <input
        className="input mt-2 !py-1.5 text-sm text-white/60"
        value={item.quantity}
        onChange={(e) => onFieldChange(index, 'quantity', e.target.value)}
        placeholder="Description (e.g. cooked, boiled)"
      />
      <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5">
        <div>
          <label className="mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase text-accent">
            Amount {recalculating && <span className="animate-pulse normal-case text-white/50">syncing…</span>}
          </label>
          <input
            type="number"
            className="input !py-1.5 text-sm"
            value={amountDraft}
            disabled={recalculating}
            onChange={(e) => setAmountDraft(e.target.value)}
            onBlur={commitAmount}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          />
        </div>
        <div>
          <label className="mb-1 block text-[10px] font-semibold uppercase text-white/40">Kcal</label>
          <input
            type="number"
            className="input !py-1.5 text-sm"
            value={item.calories}
            onChange={(e) => onFieldChange(index, 'calories', Number(e.target.value))}
          />
        </div>
        <div>
          <label className="mb-1 block text-[10px] font-semibold uppercase text-white/40">Protein</label>
          <input
            type="number"
            className="input !py-1.5 text-sm"
            value={item.protein}
            onChange={(e) => onFieldChange(index, 'protein', Number(e.target.value))}
          />
        </div>
        <div>
          <label className="mb-1 block text-[10px] font-semibold uppercase text-white/40">Carbs</label>
          <input
            type="number"
            className="input !py-1.5 text-sm"
            value={item.carbs}
            onChange={(e) => onFieldChange(index, 'carbs', Number(e.target.value))}
          />
        </div>
        <div>
          <label className="mb-1 block text-[10px] font-semibold uppercase text-white/40">Fat</label>
          <input
            type="number"
            className="input !py-1.5 text-sm"
            value={item.fat}
            onChange={(e) => onFieldChange(index, 'fat', Number(e.target.value))}
          />
        </div>
      </div>
      {recalcNote && <p className="mt-1.5 text-[11px] text-white/40">{recalcNote}</p>}
    </div>
  );
}

export default function AddMealModal({ isOpen, onClose, date, onSaved, prefill }) {
  const { user } = useAuth();
  const [dishName, setDishName] = useState('');
  // photoPreview: whatever is shown in the <img> (signed URL for an existing photo, or a local data URL for a freshly picked one)
  const [photoPreview, setPhotoPreview] = useState(null);
  // newPhotoDataUrl: set only when the user picks/retakes a photo this session — needs uploading on save
  const [newPhotoDataUrl, setNewPhotoDataUrl] = useState(null);
  // existingPhotoPath: a previously-uploaded Storage path reused as-is if the photo isn't retaken
  const [existingPhotoPath, setExistingPhotoPath] = useState(null);
  const [estimatedWeight, setEstimatedWeight] = useState('');
  const [transcript, setTranscript] = useState('');
  const [recording, setRecording] = useState(false);
  const [speechError, setSpeechError] = useState('');
  const [manualNotes, setManualNotes] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const [saveToLibrary, setSaveToLibrary] = useState(false);
  const [loading, setLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState('');
  const [photoProcessing, setPhotoProcessing] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const recognitionRef = useRef(null);

  const hasPhoto = !!(newPhotoDataUrl || existingPhotoPath);

  useEffect(() => {
    if (isOpen) {
      setDishName(prefill?.dishName || '');
      setNewPhotoDataUrl(null);
      setEstimatedWeight(prefill?.estimatedWeight ? String(prefill.estimatedWeight) : '');
      setTranscript('');
      setRecording(false);
      setSpeechError('');
      setManualNotes('');
      setAnalysis(
        prefill?.aiAnalysis ? { ...prefill.aiAnalysis, items: ensureItemAmounts(prefill.aiAnalysis.items) } : null
      );
      setSaveToLibrary(false);
      setAnalysisError('');
      setSaveError('');
      setSaving(false);

      if (prefill?.photoPath) {
        setExistingPhotoPath(prefill.photoPath);
        setPhotoPreview(null);
        getSignedPhotoUrl(prefill.photoPath)
          .then(setPhotoPreview)
          .catch(() => {});
      } else {
        setExistingPhotoPath(null);
        setPhotoPreview(null);
      }
    }
  }, [isOpen, prefill]);

  useEffect(() => () => recognitionRef.current?.stop(), []);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSaveError('');
    setPhotoProcessing(true);
    try {
      const dataUrl = await fileToDataUrl(file);
      const compressed = await compressImageDataUrl(dataUrl);
      setNewPhotoDataUrl(compressed);
      setExistingPhotoPath(null);
      setPhotoPreview(compressed);
      setAnalysis(null);
      setAnalysisError('');
    } finally {
      setPhotoProcessing(false);
    }
  };

  const SPEECH_ERROR_MESSAGES = {
    'no-speech': "Didn't catch any speech — tap record and start talking right away.",
    'audio-capture': 'No microphone was found on this device.',
    'not-allowed': 'Microphone access is blocked for this site — check your browser/phone permissions and try again.',
    network: "Couldn't reach the speech recognition service — check your internet connection and try again.",
    'service-not-allowed': 'Speech recognition isn’t available in this browser. Try Chrome, or type your note instead.',
  };

  const toggleRecording = () => {
    if (!SpeechRecognitionAPI) return;
    if (recording) {
      recognitionRef.current?.stop();
      setRecording(false);
      return;
    }
    setSpeechError('');
    const recognition = new SpeechRecognitionAPI();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const text = Array.from(event.results).map((r) => r[0].transcript).join(' ');
      setTranscript((prev) => (prev ? `${prev} ${text}` : text));
    };
    recognition.onend = () => setRecording(false);
    recognition.onerror = (event) => {
      setRecording(false);
      if (event.error === 'aborted') return;
      setSpeechError(
        SPEECH_ERROR_MESSAGES[event.error] || `Speech recognition failed (${event.error}). Try typing your note instead.`
      );
    };
    recognitionRef.current = recognition;
    recognition.start();
    setRecording(true);
  };

  const handleAnalyze = async () => {
    if (!newPhotoDataUrl) return;
    setLoading(true);
    setAnalysisError('');
    try {
      const result = await analyzeMealPhoto({
        imageDataUrl: newPhotoDataUrl,
        transcript,
        estimatedWeight: estimatedWeight ? Number(estimatedWeight) : undefined,
      });
      const items = ensureItemAmounts(result.items);
      setAnalysis({ ...result, items, ...sumTotals(items) });
    } catch (err) {
      setAnalysisError(err.message || 'Analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  const updateItem = (index, field, value) => {
    setAnalysis((prev) => {
      const items = prev.items.map((it, i) => (i === index ? { ...it, [field]: value } : it));
      return { ...prev, items, ...sumTotals(items) };
    });
  };

  /** Called once the user finishes editing an item's amount (blur/Enter), with either Claude's
   *  recalculated macros or a local fallback already computed by the row itself. */
  const handleAmountCommitted = (index, newAmount, macros) => {
    setAnalysis((prev) => {
      const items = prev.items.map((it, i) => {
        if (i !== index) return it;
        return {
          ...it,
          amount: newAmount,
          quantity: syncQuantityText(it.quantity, newAmount),
          calories: Math.round(Number(macros.calories) || 0),
          protein: round1(Number(macros.protein) || 0),
          carbs: round1(Number(macros.carbs) || 0),
          fat: round1(Number(macros.fat) || 0),
        };
      });
      return { ...prev, items, ...sumTotals(items) };
    });
  };

  const removeItem = (index) => {
    setAnalysis((prev) => {
      const items = prev.items.filter((_, i) => i !== index);
      return { ...prev, items, ...sumTotals(items) };
    });
  };

  const updateTotal = (field, value) => {
    setAnalysis((prev) => ({ ...prev, [field]: Number(value) || 0 }));
  };

  const handleSave = async () => {
    if (!hasPhoto || !dishName.trim()) return;
    setSaveError('');
    setSaving(true);
    try {
      const photoPath = newPhotoDataUrl ? await uploadMealPhoto(user.id, newPhotoDataUrl) : existingPhotoPath;
      const entry = {
        date,
        dishName: dishName.trim(),
        photoPath,
        estimatedWeight: estimatedWeight ? Number(estimatedWeight) : null,
        aiAnalysis: analysis,
        manualNotes,
        userAudioNote: transcript,
      };
      const saved = await addMealLog(entry);
      if (saveToLibrary) {
        await addSavedMeal({
          dishName: entry.dishName,
          photoPath: entry.photoPath,
          estimatedWeight: entry.estimatedWeight,
          aiAnalysis: entry.aiAnalysis,
        });
      }
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setSaveError(err.message || "Couldn't save this meal. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Log Meal" maxWidth="max-w-2xl">
      <div className="space-y-6">
        <div>
          <label className="label" htmlFor="meal-dish-name">Dish name</label>
          <input
            id="meal-dish-name"
            autoFocus
            required
            className="input"
            placeholder="e.g. Chicken & rice bowl"
            value={dishName}
            onChange={(e) => setDishName(e.target.value)}
          />
        </div>

        <div>
          <span className="label">Photo</span>
          {photoProcessing || (existingPhotoPath && !photoPreview) ? (
            <div className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-white/15 py-10 text-white/50">
              <span className="text-3xl">⏳</span>
              <span className="text-sm font-semibold">{photoProcessing ? 'Processing photo…' : 'Loading photo…'}</span>
            </div>
          ) : photoPreview ? (
            <div className="relative">
              <img src={photoPreview} alt="Meal preview" className="max-h-72 w-full rounded-xl object-cover" />
              <label className="btn-secondary absolute bottom-3 right-3 cursor-pointer !py-1.5 text-sm">
                Retake
                <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFile} />
              </label>
            </div>
          ) : (
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-white/15 py-10 text-white/50 hover:border-accent/50 hover:text-white">
              <span className="text-3xl">📷</span>
              <span className="text-sm font-semibold">Take a photo or upload an image</span>
              <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFile} />
            </label>
          )}
        </div>

        <div>
          <label className="label" htmlFor="meal-est-weight">Estimated total weight (g) — optional</label>
          <input
            id="meal-est-weight"
            type="number"
            inputMode="numeric"
            className="input max-w-[160px]"
            placeholder="e.g. 350"
            value={estimatedWeight}
            onChange={(e) => setEstimatedWeight(e.target.value)}
          />
          <p className="mt-1 text-xs text-white/40">Helps Claude calibrate portion sizes when analyzing the photo.</p>
        </div>

        <div>
          <span className="label">Audio note (optional)</span>
          {SpeechRecognitionAPI ? (
            <button
              type="button"
              onClick={toggleRecording}
              className={recording ? 'btn-primary' : 'btn-secondary'}
            >
              {recording ? '⏹ Stop Recording' : '🎙 Record a note'}
            </button>
          ) : (
            <p className="text-sm text-white/40">Speech recognition isn't supported in this browser.</p>
          )}
          {speechError && <p className="mt-2 text-sm text-red-400">{speechError}</p>}
          {transcript && (
            <textarea
              className="input mt-3 min-h-[60px]"
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
            />
          )}
        </div>

        <button
          type="button"
          onClick={handleAnalyze}
          disabled={!newPhotoDataUrl || loading}
          className="btn-primary w-full"
        >
          {loading ? 'Analyzing…' : 'Analyze with Claude'}
        </button>
        {!newPhotoDataUrl && existingPhotoPath && (
          <p className="text-xs text-white/30">Retake the photo to run a fresh AI analysis on it.</p>
        )}
        {analysisError && <p className="text-sm font-medium text-red-400">{analysisError}</p>}

        {analysis && (
          <div className="space-y-4 rounded-xl border border-white/10 bg-surface2 p-4">
            <div className="flex items-center justify-between">
              <h4 className="font-bold">AI Analysis</h4>
              {analysis.confidence && (
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-semibold uppercase text-white/60">
                  {analysis.confidence} confidence
                </span>
              )}
            </div>

            <p className="text-xs text-white/40">
              Edit <span className="font-semibold text-white/60">Amount</span> if a portion looks off, then click away
              or press Enter — Claude re-estimates that item's macros, and the totals below update automatically.
            </p>

            <div className="space-y-3">
              {analysis.items?.map((item, i) => (
                <MealItemRow
                  key={i}
                  item={item}
                  index={i}
                  onFieldChange={updateItem}
                  onAmountCommitted={handleAmountCommitted}
                  onRemove={removeItem}
                />
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <MacroDonutChart protein={analysis.totalProtein} carbs={analysis.totalCarbs} fat={analysis.totalFat} size={120} />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Total Calories</label>
                  <input
                    type="number"
                    className="input !w-28"
                    value={analysis.totalCalories}
                    onChange={(e) => updateTotal('totalCalories', e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Protein (g)</label>
                  <input
                    type="number"
                    className="input !w-28"
                    value={analysis.totalProtein}
                    onChange={(e) => updateTotal('totalProtein', e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Carbs (g)</label>
                  <input
                    type="number"
                    className="input !w-28"
                    value={analysis.totalCarbs}
                    onChange={(e) => updateTotal('totalCarbs', e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Fat (g)</label>
                  <input
                    type="number"
                    className="input !w-28"
                    value={analysis.totalFat}
                    onChange={(e) => updateTotal('totalFat', e.target.value)}
                  />
                </div>
              </div>
            </div>
            {analysis.notes && <p className="text-sm italic text-white/50">"{analysis.notes}"</p>}
          </div>
        )}

        <div>
          <label className="label" htmlFor="meal-notes">Manual notes (optional)</label>
          <textarea
            id="meal-notes"
            className="input min-h-[60px]"
            value={manualNotes}
            onChange={(e) => setManualNotes(e.target.value)}
          />
        </div>

        <label className="flex items-center gap-3 rounded-xl border border-white/10 bg-surface2 px-4 py-3">
          <input
            type="checkbox"
            checked={saveToLibrary}
            onChange={(e) => setSaveToLibrary(e.target.checked)}
            className="h-5 w-5 rounded accent-accent"
          />
          <span className="text-sm font-semibold">Save to My Meals library</span>
        </label>

        {saveError && (
          <p className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm font-medium text-red-400">
            {saveError}
          </p>
        )}

        <div className="flex justify-end gap-3 pt-1">
          <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!hasPhoto || !dishName.trim() || saving || photoProcessing}
            className="btn-primary"
          >
            {saving ? 'Saving…' : 'Save Meal'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
