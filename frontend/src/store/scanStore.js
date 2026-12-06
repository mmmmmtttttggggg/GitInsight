import { create } from 'zustand'

export const useScanStore = create((set) => ({

  // ── Wizard inputs ───────────────────────────────────────
  selectedRole:     null,
  githubUsername:   '',
  rubricWeights:    {},
  rubricTemplate:   null,       // loaded from backend on role select
  jobSpecificText:  '',
  scanDepth:        'standard', // quick | standard | deep (PR count)
  excludedRepos:    [],

  // ── New: model + RAG chunk depth ───────────────────────
  provider:         'ollama',
  selectedModel:    'qwen2.5',
  customApiKey:     '',
  ragChunkDepth:    150,        // Default to Balanced: 150 chunks

  // ── Active scan ────────────────────────────────────────
  scanId:           null,
  scanStatus:       null,       // queued | running | complete | failed
  currentStep:      null,
  stepDetail:       '',
  progressPct:      0,
  result:           null,

  // ── History ────────────────────────────────────────────
  scanHistory:      [],

  // ── Setters ────────────────────────────────────────────
  setRole:          (role)     => set({ selectedRole: role }),
  setUsername:      (u)        => set({ githubUsername: u }),
  setWeights:       (w)        => set({ rubricWeights: w }),
  setRubricTemplate:(t)        => set({ rubricTemplate: t }),
  setJobText:       (t)        => set({ jobSpecificText: t }),
  setDepth:         (d)        => set({ scanDepth: d }),
  setExclusions:    (r)        => set({ excludedRepos: r }),
  setProvider:      (p)        => set({ provider: p }),
  setSelectedModel: (m)        => set({ selectedModel: m }),
  setCustomApiKey:  (k)        => set({ customApiKey: k }),
  setRagChunkDepth: (k)        => set({ ragChunkDepth: k }),

  setScanId:        (id)       => set({ scanId: id }),
  setScanStatus:    (s)        => set({ scanStatus: s }),
  updateProgress:   (data)     => set({
    currentStep:  data.current_step,
    stepDetail:   data.step_detail,
    progressPct:  data.progress_pct,
    scanStatus:   data.status,
  }),
  setResult:        (r)        => set({ result: r }),
  setHistory:       (h)        => set({ scanHistory: h }),

  // Resets wizard back to start — keeps history
  resetWizard: () => set({
    selectedRole:    null,
    githubUsername:  '',
    rubricWeights:   {},
    rubricTemplate:  null,
    jobSpecificText: '',
    scanDepth:       'standard',
    excludedRepos:   [],
    provider:        'ollama',
    selectedModel:   'qwen2.5',
    customApiKey:    '',
    ragChunkDepth:   15,
    scanId:          null,
    scanStatus:      null,
    currentStep:     null,
    stepDetail:      '',
    progressPct:     0,
    result:          null,
  }),
}))