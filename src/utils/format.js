export function uid() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

export function pct(current, target) {
  if (!target || target <= 0) return 0;
  return clamp(Math.round((current / target) * 100), 0, 100);
}

export function round1(n) {
  return Math.round(n * 10) / 10;
}

export function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
