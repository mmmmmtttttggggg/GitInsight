import { useScanStore } from '../../store/scanStore'
import { useUIStore }   from '../../store/uiStore'
import { useScan }      from '../../hooks/useScan'
import ModelPicker      from './ModelPicker'

export default function AnalyzeButton() {
  const { githubUsername, selectedRole } = useScanStore()
  const { addToast }  = useUIStore()
  const { startScan } = useScan()

  const disabled = !githubUsername || !selectedRole

  const handleClick = async () => {
    try {
      await startScan()
    } catch (e) {
      addToast(e.message || 'Failed to start analysis', 'error')
    }
  }

  return (
    <div className="flex flex-col mt-4">

      {/* Analyze button */}
      <button
        onClick={handleClick}
        disabled={disabled}
        className="w-full py-4 text-white font-semibold text-base
                   bg-gradient-to-r from-brand-blue via-brand-violet to-brand-pink
                   rounded-xl hover:shadow-2xl hover:shadow-brand-violet/30
                   hover:scale-[1.01] transition-all duration-300
                   disabled:opacity-40 disabled:cursor-not-allowed
                   disabled:hover:scale-100"
      >
        {disabled ? 'Enter a GitHub profile to continue' : 'Analyze Candidate →'}
      </button>
    </div>
  )
}