import { useScanStore } from '../../store/scanStore'
import { useUIStore }   from '../../store/uiStore'
import { useScan }      from '../../hooks/useScan'
import Button           from '../shared/Button'

export default function ActionBar({ onCompare }) {
  const { resetWizard, scanHistory, scanId, setUsername, setRole, setWeights } = useScanStore()
  const { addToast }    = useUIStore()
  const { downloadPdf } = useScan()

  const handleDownload = async () => {
    try {
      await downloadPdf()
    } catch {
      addToast('PDF download failed', 'error')
    }
  }

  const handleReanalyze = () => {
    // Feature 6: Re-analyze Candidate
    const currentScan = scanHistory.find(s => s.id === scanId)
    if (currentScan) {
      // Pre-populate store with candidate details
      setUsername(currentScan.github_username)
      setRole(currentScan.role)
      if (currentScan.config?.rubric_weights) {
        setWeights(currentScan.config.rubric_weights)
      }
    }
    // Switch view back to wizard config page
    useScanStore.setState({ scanStatus: null })
  }

  return (
    <div className="flex gap-2 pt-2 pb-8 flex-wrap justify-between">
      <div className="flex gap-2">
        <Button onClick={handleDownload} variant="primary">
          ↓ Download PDF
        </Button>
        <Button onClick={onCompare} variant="secondary">
          📊 Compare Candidate
        </Button>
        <Button onClick={handleReanalyze} variant="secondary">
          ⚙️ Re-analyze
        </Button>
      </div>
      <Button onClick={resetWizard} variant="ghost" className="opacity-60 hover:opacity-100">
        Start Fresh Analysis
      </Button>
    </div>
  )
}