import { useScanStore } from '../../store/scanStore'

export default function RubricSliders() {
  const { rubricTemplate, rubricWeights, setWeights } = useScanStore()

  if (!rubricTemplate?.criteria) return (
    <p className="text-slate-600 text-sm py-1">
      Select a role above to see evaluation criteria.
    </p>
  )

  const handleChange = (key, value) => {
    setWeights({ ...rubricWeights, [key]: parseInt(value) })
  }

  return (
    <div className="flex flex-col gap-4">
      {rubricTemplate.criteria.map(c => {
        const weight = rubricWeights[c.key] ?? c.default_weight
        const pct    = ((weight - 1) / 9) * 100  // 1-10 mapped to 0-100%

        return (
          <div key={c.key} className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-300 font-medium">{c.label}</span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full
                               bg-brand-blue/10 text-brand-blue">
                {weight}/10
              </span>
            </div>

            <div className="relative">
              {/* Track fill colour overlay */}
              <div
                className="absolute left-0 top-1/2 -translate-y-1/2 h-1 rounded-l-full
                           bg-gradient-to-r from-brand-blue to-brand-violet pointer-events-none z-10"
                style={{ width: `${pct}%` }}
              />
              <input
                type="range" min="1" max="10"
                value={weight}
                onChange={e => handleChange(c.key, e.target.value)}
                className="w-full relative z-20 bg-transparent"
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}