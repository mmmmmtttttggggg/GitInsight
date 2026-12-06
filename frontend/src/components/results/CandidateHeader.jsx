import { useScanStore } from '../../store/scanStore'
import Badge from '../shared/Badge'

export default function CandidateHeader({ result }) {
  const username = useScanStore(s => s.githubUsername)
  const score    = result.overall_score
  const color    = score >= 70 ? '#22553C' : score >= 50 ? '#B46E1E' : '#CC3333'
  const recLabel = result.hire_recommendation?.replace('_', ' ') || ''

  return (
    <div className="flex items-center gap-5">
      <img
        src={`https://github.com/${username}.png?size=80`}
        alt="avatar"
        className="w-16 h-16 rounded-full border-2 border-brand-border"
      />
      <div className="flex-1">
        <h2 className="text-xl font-bold text-white">@{username}</h2>
        <Badge color={score >= 70 ? 'green' : score >= 50 ? 'amber' : 'red'}>
          {recLabel}
        </Badge>
      </div>
      {/* Score ring */}
      <div className="flex flex-col items-center">
        <div className="relative w-16 h-16">
          <svg viewBox="0 0 36 36" className="w-16 h-16 -rotate-90">
            <circle cx="18" cy="18" r="15.9"
                    fill="none" stroke="#30363d" strokeWidth="3" />
            <circle cx="18" cy="18" r="15.9"
                    fill="none" stroke={color} strokeWidth="3"
                    strokeDasharray={`${score} 100`}
                    strokeLinecap="round" />
          </svg>
          <span className="absolute inset-0 flex items-center
                           justify-center text-white font-bold text-sm">
            {score}
          </span>
        </div>
        <span className="text-xs text-gray-500 mt-1">/ 100</span>
      </div>
    </div>
  )
}