export default function EmptyState({ icon = '✨', title, message, actionLabel, onAction }) {
  return (
    <div className="card flex flex-col items-center gap-3 border-dashed border-white/15 py-12 text-center">
      <div className="text-4xl">{icon}</div>
      <h3 className="text-lg font-bold">{title}</h3>
      {message && <p className="max-w-sm text-sm text-white/50">{message}</p>}
      {actionLabel && onAction && (
        <button type="button" onClick={onAction} className="btn-primary mt-2">
          {actionLabel}
        </button>
      )}
    </div>
  );
}
