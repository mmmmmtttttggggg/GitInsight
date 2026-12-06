import axios from 'axios'
import { useAuthStore } from '../store/authStore'

// Create a pre-configured axios instance.
// All API calls to YOUR FastAPI backend use this.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL
})

// This "interceptor" runs before every request.
// It automatically adds the JWT token to the Authorization header.
// So you never have to manually add auth headers anywhere.
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export default api