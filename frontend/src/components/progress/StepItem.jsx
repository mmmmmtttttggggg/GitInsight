import Spinner from '../shared/Spinner'

export default function StepItem({ icon, label, status, detail }) {
  const statusStyles = {
    done:    'border-brand-green bg-brand-green/10',
    active:  'border-blue-500  bg-blue-500/10',
    pending: 'border-brand-border bg-transparent',
  }

  const textStyles = {
    done:    'text-green-400',
    active:  'text-blue-400',
    pending: 'text-gray-600',
  }

  return (
    <div className={`flex items-center gap-3 p-3 rounded-lg
                     border transition-all duration-300
                     ${statusStyles[status]}`}>
      <span className="text-lg">{icon}</span>
      <div className="flex-1">
        <p className={`text-sm font-medium ${textStyles[status]}`}>
          {label}
        </p>
        {detail && status === 'active' && (
          <p className="text-xs text-gray-500 mt-0.5">{detail}</p>
        )}
      </div>
      {status === 'done'   && <span className="text-green-400">✓</span>}
      {status === 'active' && <Spinner size="sm" />}
    </div>
  )
}