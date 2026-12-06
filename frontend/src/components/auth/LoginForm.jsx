import { useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { useUIStore } from '../../store/uiStore'
import Input from '../shared/Input'
import Button from '../shared/Button'

export default function LoginForm({ onSuccess }) {
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading]   = useState(false)
  const { login }               = useAuth()
  const { addToast }            = useUIStore()

  const handleSubmit = async () => {
    if (!email || !password) return
    setLoading(true)
    try {
      await login(email, password)
      onSuccess()
    } catch (e) {
      addToast(e.message || 'Login failed', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Input label="Email" type="email"
             value={email} onChange={setEmail}
             placeholder="you@company.com" />
      <Input label="Password" type="password"
             value={password} onChange={setPassword}
             placeholder="••••••••" />
      <Button onClick={handleSubmit} disabled={loading} fullWidth>
        {loading ? 'Signing in...' : 'Sign In'}
      </Button>
    </div>
  )
}