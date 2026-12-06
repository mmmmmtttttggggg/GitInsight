import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Landing        from './pages/Landing'
import Auth           from './pages/Auth'
import Dashboard      from './pages/Dashboard'
import NotFound       from './pages/NotFound'
import ProtectedRoute from './components/layout/ProtectedRoute'
import ToastContainer from './components/shared/Toast'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/"          element={<Landing />} />
        <Route path="/login"     element={<Auth />} />
        <Route path="/dashboard" element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        } />
        <Route path="*"          element={<NotFound />} />
      </Routes>

      {/* Toast notifications rendered outside routing so they
          appear on any page */}
      <ToastContainer />
    </BrowserRouter>
  )
}