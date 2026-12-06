import { useState, useEffect } from 'react'
import api from '../lib/axios'

// "Debounce" means: wait until the user stops typing for 600ms
// before making the API call. Without this, you'd fire a request
// on every single keystroke — expensive and unnecessary.
export function useGithubPreview(username) {
  const [preview, setPreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState(null)

  useEffect(() => {
    if (!username || username.length < 2) {
      setPreview(null)
      return
    }

    setLoading(true)
    // Wait 600ms after user stops typing before calling API
    const timer = setTimeout(async () => {
      try {
        // GET /api/github/preview/:username
        const resp = await api.get(`/api/github/preview/${username}`)
        setPreview(resp.data)
        setError(null)
      } catch (e) {
        setError('GitHub user not found')
        setPreview(null)
      } finally {
        setLoading(false)
      }
    }, 600)

    // Cleanup: if username changes before 600ms, cancel the timer
    return () => clearTimeout(timer)
  }, [username])  // re-runs whenever username changes

  return { preview, loading, error }
}