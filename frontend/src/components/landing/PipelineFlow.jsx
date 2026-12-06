const STEPS = [
  { icon: '📥', label: 'Fetch PRs' },
  { icon: '✂️', label: 'Prune Noise' },
  { icon: '🌳', label: 'AST Parse' },
  { icon: '🧠', label: 'RAG Evaluate' },
  { icon: '📄', label: 'PDF Report' },
]

export default function PipelineFlow() {
  return (
    <div className="max-w-3xl mx-auto px-6 pb-24">
      <p className="text-center text-gray-500 text-sm uppercase
                    tracking-wider mb-8">
        How it works
      </p>
      <div className="flex items-center justify-between">
        {STEPS.map((step, i) => (
          <div key={step.label} className="flex items-center">
            <div className="flex flex-col items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-brand-card
                              border border-brand-border
                              flex items-center justify-center text-lg">
                {step.icon}
              </div>
              <span className="text-xs text-gray-500">{step.label}</span>
            </div>
            {i < STEPS.length - 1 && (
              <div className="w-8 md:w-16 h-px bg-brand-border mx-1 mb-5" />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}