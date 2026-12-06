import { supabase } from '../lib/supabaseClient'
import { useAuthStore } from '../store/authStore'
import api from '../lib/axios'

export function useAuth() {
  const { setUser, setToken, logout } = useAuthStore()

  const register = async (name, email, password, companyName) => {
    // Step 1: Create auth account in Supabase
    const { data, error } = await supabase.auth.signUp({ email, password })
    if (error) throw error

    if (!data.session) {
      throw new Error("Account created! Please check your email and click the confirmation link to sign in.")
    }

    const token = data.session.access_token
    setToken(token)

    // Step 2: Create application record in YOUR FastAPI backend
    // This is the POST /api/users/register endpoint
    const userResp = await api.post('/api/users/register', {
      name, company_name: companyName
    })
    setUser(userResp.data)
  }

  const login = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword(
      { email, password }
    )
    if (error) throw error

    setToken(data.session.access_token)

    // Fetch user profile from YOUR backend
    const userResp = await api.get('/api/users/me')
    setUser(userResp.data)
  }

  const signOut = async () => {
    await supabase.auth.signOut()
    logout()
  }

  return { register, login, signOut }
}