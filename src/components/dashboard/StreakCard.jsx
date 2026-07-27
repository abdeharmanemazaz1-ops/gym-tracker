export default function StreakCard({ streak }) {
  return (
    <div className="card flex items-center gap-4 border-white/10">
      <div className="text-4xl">🔥</div>
      <div>
        <p className="text-2xl font-extrabold">{streak} {streak === 1 ? 'day' : 'days'}</p>
        <p className="text-sm text-white/50">Current training streak</p>
      </div>
    </div>
  );
}
