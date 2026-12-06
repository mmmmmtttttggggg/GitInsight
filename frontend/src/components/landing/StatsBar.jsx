const STATS = [
  { value: '5×',  label: 'Faster screening than manual review' },
  { value: '75%', label: 'Of CVs misrepresent real skill level' },
  { value: '2 min', label: 'Average time to score a candidate' },
  { value: '100%', label: 'Based on real code they actually wrote' },
]

export default function StatsBar() {
  return (
    <section className="py-14 border-y border-brand-border/30
                        bg-gradient-to-r from-brand-card/50 via-brand-card to-brand-card/50">
      <div className="max-w-5xl mx-auto px-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {STATS.map(s => (
            <div key={s.value} className="flex flex-col gap-1">
              <span className="text-3xl md:text-4xl font-extrabold gradient-text">
                {s.value}
              </span>
              <span className="text-sm text-slate-400 leading-snug">{s.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
