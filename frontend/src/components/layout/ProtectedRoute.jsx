import { Navigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'

// Wraps any page that requires login.
// If user is not logged in, redirect to /login.
// If they are logged in, render the page normally.
export default function ProtectedRoute({ children }) {
  const user = useAuthStore(state => state.user)

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return children
}