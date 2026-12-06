import { useScanStore } from '../../store/scanStore'

// Consumer-friendly labels — no mention of PRs or chunk counts
const OPTIONS = [
  {
    value: 'quick',
    label: 'Fast',
    sub:   'Quick snapshot · ~1-2 min',
    icon:  '⚡',
    ragK: 50,
  },
  {
    value: 'standard',
    label: 'Balanced',
    sub:   'Thorough overview · ~3-5 min',
    icon:  '◎',
    recommended: true,
    ragK: 150,
  },
  {
    value: 'deep',
    label: 'Deep Dive',
    sub:   'Full history · ~8-12 min',
    icon:  '🔍',
    ragK: 500,
  },
]

export default function ScanDepthPicker() {
  const { scanDepth, setDepth, setRagChunkDepth } = useScanStore()

  const handleSelect = (option) => {
    setDepth(option.value)
    setRagChunkDepth(option.ragK)
  }

  return (
    <div className="flex gap-3">
      {OPTIONS.map(o => {
        const active = scanDepth === o.value
        return (
          <button
            key={o.value}
          onClick={() => handleSelect(o)}
            className={`flex-1 py-4 px-3 rounded-xl border text-sm
                        font-medium transition-all duration-200 relative
                        ${active
                          ? 'border-brand-blue/60 bg-brand-blue/10 text-white shadow-lg shadow-brand-blue/10'
                          : 'border-brand-border/60 bg-brand-muted/30 text-slate-400 hover:border-brand-border hover:text-slate-300'}`}
          >
            {o.recommended && (
              <span className="absolute -top-2 left-1/2 -translate-x-1/2
                               px-2 py-0.5 rounded-full text-[10px] font-semibold
                               bg-gradient-to-r from-brand-blue to-brand-violet text-white">
                Recommended
              </span>
            )}
            <div className="text-xl mb-1">{o.icon}</div>
            <div className="font-semibold">{o.label}</div>
            <div className="text-xs opacity-60 mt-0.5">{o.sub}</div>
          </button>
        )
      })}
    </div>
  )
}