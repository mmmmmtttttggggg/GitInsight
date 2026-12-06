export default function ScoreTable({ dimensions }) {
  if (!dimensions) return null

  const scoreColor = (s) =>
    s >= 8 ? 'text-green-400' : s >= 5 ? 'text-amber-400' : 'text-red-400'

  return (
    <div className="bg-brand-card border border-brand-border
                    rounded-xl p-5">
      <h3 className="text-white font-semibold mb-4 text-sm">
        Score Breakdown
      </h3>
      <div className="flex flex-col gap-3">
        {Object.entries(dimensions).map(([key, val]) => (
          <div key={key}>
            <div className="flex items-center justify-between mb-1">
              <span className="text-gray-400 text-xs capitalize">
                {key.replace(/_/g, ' ')}
              </span>
              <span className={`font-bold text-sm ${scoreColor(val.score)}`}>
                {val.score}/10
              </span>
            </div>
            <p className="text-gray-600 text-xs leading-relaxed">
              {val.reasoning}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}