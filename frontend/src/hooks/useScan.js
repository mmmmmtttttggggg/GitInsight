import { useRef } from 'react'
import api from '../lib/axios'
import { useScanStore } from '../store/scanStore'
import { useAuthStore } from '../store/authStore'

export function useScan() {
  const store       = useScanStore()
  const user        = useAuthStore(s => s.user)
  const pollRef     = useRef(null)   // holds the setInterval ID

  // ── Start a new scan ──────────────────────────────────────────
  const startScan = async () => {
    // Guard: demo user skips the real API
    if (user?.id === 'demo') {
      store.setScanStatus('complete')
      return
    }

    const body = {
      github_username:   store.githubUsername,
      role:              store.selectedRole,
      scan_depth:        store.scanDepth,
      rubric_weights:    store.rubricWeights,
      job_specific_text: store.jobSpecificText,
      excluded_repos:    store.excludedRepos,
      selected_model:    store.selectedModel,
      provider:          store.provider,
      custom_api_key:    store.customApiKey,
      rag_chunk_depth:   store.ragChunkDepth,
    }

    // POST /api/scans/create — returns immediately with scan_id
    // Pipeline runs in background on the server
    const resp = await api.post('/api/scans/create', body)

    store.setScanId(resp.data.scan_id)
    store.setScanStatus('queued')

    // Start polling status every 2 seconds
    _startPolling(resp.data.scan_id)
  }

  // ── Poll scan status ──────────────────────────────────────────
  const _startPolling = (scanId) => {
    // Clear any existing poll interval before starting a new one
    // Prevents duplicate intervals if startScan called twice
    if (pollRef.current) {
      clearInterval(pollRef.current)
    }

    pollRef.current = setInterval(async () => {
      try {
        // GET /api/scans/:id/status
        // Returns: { status, current_step, step_detail, progress_pct }
        const resp = await api.get(`/api/scans/${scanId}/status`)
        store.updateProgress(resp.data)

        if (resp.data.status === 'complete') {
          clearInterval(pollRef.current)
          pollRef.current = null
          await _fetchResult(scanId)
        }

        if (resp.data.status === 'failed') {
          clearInterval(pollRef.current)
          pollRef.current = null
          // stepDetail in the store already has the error message
          // set by the backend — Dashboard.jsx renders it
        }

      } catch (err) {
        // Network error during polling — don't crash, just log
        // Polling will retry on next interval
        console.warn('Poll error:', err.message)
      }
    }, 2000)
  }

  // ── Fetch full result once scan completes ─────────────────────
  const _fetchResult = async (scanId) => {
    try {
      // GET /api/scans/:id
      // Returns full scan record including result JSON
      const resp = await api.get(`/api/scans/${scanId}`)
      store.setResult(resp.data.result)

      // Update history list to include this new scan
      const historyResp = await api.get('/api/scans')
      store.setHistory(historyResp.data)

    } catch (err) {
      console.error('Failed to fetch result:', err.message)
      store.setScanStatus('failed')
    }
  }

  // ── Download PDF ──────────────────────────────────────────────
  const downloadPdf = async () => {
    if (user?.id === 'demo') {
      // Demo mode — show a friendly message instead
      alert('PDF download is not available in demo mode.')
      return
    }

    if (!store.scanId) {
      throw new Error('No active scan')
    }

    // GET /api/scans/:id/pdf — returns { url: signedURL }
    const resp = await api.get(`/api/scans/${store.scanId}/pdf`)

    // Open signed Supabase Storage URL in new tab
    // Browser handles the PDF download automatically
    window.open(resp.data.url, '_blank')
  }

  // ── Load a historical scan result into the UI ─────────────────
  const loadHistoryScan = async (scanId) => {
    try {
      const resp = await api.get(`/api/scans/${scanId}`)
      const scan = resp.data

      store.setScanId(scan.id)
      store.setScanStatus('complete')
      store.setResult(scan.result)
      // Restore the role so RadarChart axes label correctly
      store.setRole(scan.role)
    } catch (err) {
      console.error('Failed to load historical scan:', err.message)
    }
  }

  // ── Cleanup — call when component unmounts ────────────────────
  const stopPolling = () => {
    if (pollRef.current) {
      clearInterval(pollRef.current)
      pollRef.current = null
    }
  }

  return {
    startScan,
    downloadPdf,
    loadHistoryScan,
    stopPolling,
  }
}