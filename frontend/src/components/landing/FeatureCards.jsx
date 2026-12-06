const FEATURES = [
  {
    icon: '🌳',
    title: 'AST-Powered Extraction',
    desc: 'Tree-sitter parses real code structure — not text. Every chunk is a complete, meaningful function or class.'
  },
  {
    icon: '🎯',
    title: 'Company-Aware Scoring',
    desc: 'Your engineering rubric is injected at evaluation time. The same candidate scores differently for different companies.'
  },
  {
    icon: '📄',
    title: 'Instant PDF Report',
    desc: 'Structured output with radar chart, score breakdown, and PR evidence. Ready to share in seconds.'
  }
]

export default function FeatureCards() {
  return (
    <div className="max-w-4xl mx-auto px-6 pb-24 grid grid-cols-1
                    md:grid-cols-3 gap-6">
      {FEATURES.map(f => (
        <div key={f.title}
             className="bg-brand-card border border-brand-border
                        rounded-xl p-6">
          <div className="text-3xl mb-3">{f.icon}</div>
          <h3 className="text-white font-semibold mb-2">{f.title}</h3>
          <p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p>
        </div>
      ))}
    </div>
  )
}