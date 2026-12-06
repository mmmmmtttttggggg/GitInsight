import { useScanStore } from '../../store/scanStore'
import CandidateHeader  from './CandidateHeader'
import RadarChart       from './RadarChart'
import ScoreTable       from './ScoreTable'
import EvidenceCards    from './EvidenceCards'
import SecurityBanner   from './SecurityBanner'
import ActionBar        from './ActionBar'

import ComparisonModal  from './ComparisonModal'
import { useState }       from 'react'

export default function ResultsShell() {
  const result = useScanStore(s => s.result)
  const [isCompareOpen, setCompareOpen] = useState(false)

  if (!result) return null

  const flags        = result.role_specific_flags || {}
  const criticalFlags = Object.entries(flags)
    .filter(([, v]) => v === true)
    .map(([k]) => k)

  return (
    <div className="max-w-3xl mx-auto pb-16 flex flex-col gap-6">
      <CandidateHeader result={result} />
      {criticalFlags.length > 0 && (
        <SecurityBanner flags={criticalFlags} />
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative">
        <div className="bg-brand-card border border-brand-border
                        rounded-xl p-5 flex items-center justify-center">
          <RadarChart dimensions={result.dimensions} />
        </div>
        <ScoreTable dimensions={result.dimensions} />
      </div>
      <EvidenceCards prs={result.top_prs || []} rawChunks={result.raw_chunks || []} />
      <ActionBar onCompare={() => setCompareOpen(true)} />

      {isCompareOpen && (
        <ComparisonModal 
          onClose={() => setCompareOpen(false)}
          currentDimensions={result.dimensions}
        />
      )}
    </div>
  )
}