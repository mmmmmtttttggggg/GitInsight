import { useScanStore } from '../../store/scanStore'

export default function FailedState() {
  const { stepDetail, resetWizard } = useScanStore()

  return (
    <div className="max-w-xl mx-auto pt-16 text-center">
      <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-500/10 mb-6">
        <span className="text-3xl">❌</span>
      </div>
      <h2 className="text-2xl font-bold text-white mb-4">
        Analysis Failed
      </h2>
      <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4 mb-8">
        <p className="text-red-400">
          {stepDetail || "An unexpected error occurred during the analysis."}
        </p>
      </div>
      <button
        onClick={resetWizard}
        className="px-6 py-2 bg-brand-green hover:bg-brand-mid text-white rounded-md transition-colors"
      >
        Try Another Candidate
      </button>
    </div>
  )
}
