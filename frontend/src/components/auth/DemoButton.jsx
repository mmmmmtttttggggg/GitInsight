import { useNavigate } from 'react-router-dom'
import { useScanStore } from '../../store/scanStore'
import { useAuthStore } from '../../store/authStore'
import { DEMO_RESULT } from '../../constants/demoData'

export default function DemoButton() {
  const navigate   = useNavigate()
  const setUser    = useAuthStore(s => s.setUser)
  const setToken   = useAuthStore(s => s.setToken)
  const { setScanId, setScanStatus, setResult,
          setRole }  = useScanStore()

  const handleDemo = () => {
    // Inject fake user so ProtectedRoute passes
    setUser({ id: 'demo', name: 'Demo User',
              email: 'demo@demo.com', company_name: 'Demo Co' })
    setToken('demo-token')

    // Pre-load a complete scan result
    setRole('backend')
    setScanId('demo-scan-id')
    setScanStatus('complete')
    setResult(DEMO_RESULT)

    navigate('/dashboard')
  }

  return (
    <button
      onClick={handleDemo}
      className="w-full mt-4 py-2 text-gray-500 hover:text-gray-300
                 text-sm transition-colors text-center"
    >
      Try demo without an account →
    </button>
  )
}