import { useScanStore } from '../../store/scanStore'
import StepItem from './StepItem'

const STEPS = [
  { key: 'github_fetch',   label: 'Fetching Pull Requests',    icon: '📥' },
  { key: 'pruning',        label: 'Pruning noise files',        icon: '✂️' },
  { key: 'ast_parsing',    label: 'AST parsing code structure', icon: '🌳' },
  { key: 'embedding',      label: 'Embedding code chunks',      icon: '🔢' },
  { key: 'evaluating',     label: 'LLM evaluation',             icon: '🧠' },
  { key: 'generating_pdf', label: 'Generating PDF report',      icon: '📄' },
]

function getStepStatus(stepKey, currentStep, scanStatus) {
  const currentIdx = STEPS.findIndex(s => s.key === currentStep)
  const thisIdx    = STEPS.findIndex(s => s.key === stepKey)
  if (scanStatus === 'complete')  return 'done'
  if (thisIdx < currentIdx)       return 'done'
  if (thisIdx === currentIdx)     return 'active'
  return 'pending'
}

export default function ProgressTimeline() {
  const { currentStep, stepDetail, progressPct,
          scanStatus, githubUsername } = useScanStore()

  return (
    <div className="max-w-lg mx-auto pt-8">
      <h2 className="text-xl font-bold text-white mb-1">
        Analyzing @{githubUsername}
      </h2>
      <p className="text-gray-500 text-sm mb-8">{stepDetail}</p>

      {/* Progress bar */}
      <div className="w-full bg-brand-border rounded-full h-1.5 mb-8">
        <div
          className="bg-brand-green h-1.5 rounded-full transition-all duration-500"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Steps */}
      <div className="flex flex-col gap-3">
        {STEPS.map(step => (
          <StepItem
            key={step.key}
            icon={step.icon}
            label={step.label}
            status={getStepStatus(step.key, currentStep, scanStatus)}
            detail={step.key === currentStep ? stepDetail : ''}
          />
        ))}
      </div>
    </div>
  )
}