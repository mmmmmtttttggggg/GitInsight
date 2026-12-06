import { useEffect } from 'react'
import { useScanStore } from '../store/scanStore'
import { useAuthStore } from '../store/authStore'
import api               from '../lib/axios'
import Sidebar           from '../components/layout/Sidebar'
import RolePicker        from '../components/wizard/RolePicker'
import WizardShell       from '../components/wizard/WizardShell'
import ProgressTimeline  from '../components/progress/ProgressTimeline'
import ResultsShell      from '../components/results/ResultsShell'
import FailedState       from '../components/progress/FailedState'

export default function Dashboard() {
  const { scanStatus, selectedRole, setHistory } = useScanStore()

  useEffect(() => {
    api.get('/api/scans').then(r => setHistory(r.data)).catch(() => {})
  }, [])

  const renderCenter = () => {
    if (!selectedRole)                    return <RolePicker />
    if (selectedRole && !scanStatus)      return <WizardShell />
    if (scanStatus === 'queued'
     || scanStatus === 'running')         return <ProgressTimeline />
    if (scanStatus === 'complete')        return <ResultsShell />
    if (scanStatus === 'failed')          return <FailedState />
  }

  return (
    <div className="flex h-screen bg-brand-dark text-white overflow-hidden">
      <Sidebar />
      <main className="flex-1 overflow-y-auto p-8 pl-16">
        {renderCenter()}
      </main>
    </div>
  )
}