import { useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { useUIStore } from '../../store/uiStore'
import Input from '../shared/Input'
import Button from '../shared/Button'

export default function RegisterForm({ onSuccess }) {
  const [name, setName]             = useState('')
  const [email, setEmail]           = useState('')
  const [password, setPassword]     = useState('')
  const [company, setCompany]       = useState('')
  const [loading, setLoading]       = useState(false)
  const { register }                = useAuth()
  const { addToast }                = useUIStore()

  const handleSubmit = async () => {
    if (!name || !email || !password) return
    setLoading(true)
    try {
      await register(name, email, password, company || null)
      onSuccess()
    } catch (e) {
      addToast(e.message || 'Registration failed', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Input label="Full Name" value={name}
             onChange={setName} placeholder="Jane Smith" />
      <Input label="Email" type="email"
             value={email} onChange={setEmail}
             placeholder="you@company.com" />
      <Input label="Password" type="password"
             value={password} onChange={setPassword}
             placeholder="min 8 characters" />
      <Input label="Company Name (optional)"
             value={company} onChange={setCompany}
             placeholder="Acme Corp" />
      <Button onClick={handleSubmit} disabled={loading} fullWidth>
        {loading ? 'Creating account...' : 'Create Account'}
      </Button>
    </div>
  )
}