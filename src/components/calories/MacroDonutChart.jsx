import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

const COLORS = { Protein: '#FF6B00', Carbs: '#FFD24C', Fat: '#3B82F6' };

export default function MacroDonutChart({ protein = 0, carbs = 0, fat = 0, size = 160 }) {
  const data = [
    { name: 'Protein', value: protein },
    { name: 'Carbs', value: carbs },
    { name: 'Fat', value: fat },
  ];
  const total = protein + carbs + fat;

  if (total <= 0) {
    return (
      <div style={{ width: size, height: size }} className="flex items-center justify-center rounded-full bg-white/5 text-xs text-white/30">
        No macros
      </div>
    );
  }

  return (
    <div className="flex items-center gap-4">
      <div style={{ width: size, height: size }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius="62%"
              outerRadius="95%"
              paddingAngle={2}
              stroke="none"
            >
              {data.map((entry) => (
                <Cell key={entry.name} fill={COLORS[entry.name]} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{ background: '#242424', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }}
              formatter={(value, name) => [`${value}g`, name]}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="space-y-1.5 text-sm">
        {data.map((entry) => (
          <li key={entry.name} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: COLORS[entry.name] }} />
            <span className="text-white/60">{entry.name}</span>
            <span className="font-semibold">{entry.value}g</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
