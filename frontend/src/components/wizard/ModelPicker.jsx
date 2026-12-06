import { useState } from 'react'
import { useScanStore } from '../../store/scanStore'

const GROQ_MODELS = [
  { value: 'llama-3.1-8b-instant', label: 'llama-3.1-8b-instant' },
  { value: 'llama-3.3-70b-versatile', label: 'llama-3.3-70b-versatile' },
  { value: 'openai/gpt-oss-120b', label: 'openai/gpt-oss-120b' },
  { value: 'openai/gpt-oss-20b', label: 'openai/gpt-oss-20b' },
]

const GEMINI_MODELS = [
  { value: 'gemini-2.5-pro', label: 'gemini-2.5-pro' },
  { value: 'gemini-2.5-flash', label: 'gemini-2.5-flash' },
  { value: 'gemini-2.0-flash', label: 'gemini-2.0-flash' },
  { value: 'gemini-3-flash', label: 'gemini-3-flash' },
  { value: 'gemini-3.1-flash-lite', label: 'gemini-3.1-flash-lite' },
]

export default function ModelPicker() {
  const { provider, setProvider, selectedModel, setSelectedModel, customApiKey, setCustomApiKey } = useScanStore()

  // Derive initial mode state from store so UI matches
  const getInitialMode = () => {
    if (customApiKey) return 'byok'
    if (provider === 'groq' || provider === 'gemini') return 'cloud'
    return 'local'
  }

  const [mode, setMode] = useState(getInitialMode())

  const handleModeChange = (newMode) => {
    setMode(newMode)
    if (newMode === 'local') {
      setProvider('ollama')
      setSelectedModel('qwen2.5')
      setCustomApiKey('')
    } else if (newMode === 'cloud') {
      // Default to groq when switching to cloud
      setProvider('groq')
      setSelectedModel('llama-3.3-70b-versatile')
      setCustomApiKey('')
    } else if (newMode === 'byok') {
      // Default to groq when switching to byok
      setProvider('groq')
      setSelectedModel('llama-3.3-70b-versatile')
    }
  }

  const handleProviderChange = (newProvider) => {
    setProvider(newProvider)
    if (newProvider === 'groq') {
      setSelectedModel('llama-3.3-70b-versatile')
    } else if (newProvider === 'gemini') {
      setSelectedModel('gemini-2.5-flash')
    }
  }

  const currentModels = provider === 'gemini' ? GEMINI_MODELS : GROQ_MODELS

  return (
    <div className="flex flex-col gap-4">
      
      {/* 1. Mode Selection */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs text-slate-400 font-medium tracking-wide uppercase">AI Engine</label>
        <div className="flex gap-2">
          <ModeButton 
            active={mode === 'local'} 
            onClick={() => handleModeChange('local')}
            icon="🔒" label="Local AI" sub="Ollama 7B"
          />
          <ModeButton 
            active={mode === 'cloud'} 
            onClick={() => handleModeChange('cloud')}
            icon="⚡" label="Cloud AI" sub="Provided by us"
          />
          <ModeButton 
            active={mode === 'byok'} 
            onClick={() => handleModeChange('byok')}
            icon="🔑" label="Custom API" sub="Bring your own key"
          />
        </div>
      </div>

      {/* 2. Platform Selection (If Cloud or BYOK) */}
      {(mode === 'cloud' || mode === 'byok') && (
        <div className="flex flex-col gap-1.5 animate-fadeIn">
          <label className="text-xs text-slate-400 font-medium tracking-wide uppercase">Platform</label>
          <select 
            value={provider}
            onChange={(e) => handleProviderChange(e.target.value)}
            className="bg-brand-muted/40 border border-brand-border/60 rounded-xl
                       px-4 py-3 text-white text-sm focus:outline-none focus:border-brand-blue/60 focus:bg-brand-muted"
          >
            <option value="groq" className="bg-brand-dark">Groq API</option>
            <option value="gemini" className="bg-brand-dark">Google AI Studio (Gemini)</option>
          </select>
        </div>
      )}

      {/* 3. Model Selection (If Cloud or BYOK) */}
      {(mode === 'cloud' || mode === 'byok') && (
        <div className="flex flex-col gap-1.5 animate-fadeIn">
          <label className="text-xs text-slate-400 font-medium tracking-wide uppercase">Model</label>
          <select 
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
            className="bg-brand-muted/40 border border-brand-border/60 rounded-xl
                       px-4 py-3 text-white text-sm focus:outline-none focus:border-brand-blue/60 focus:bg-brand-muted"
          >
            {currentModels.map(m => (
              <option key={m.value} value={m.value} className="bg-brand-dark">{m.label}</option>
            ))}
          </select>
        </div>
      )}

      {/* 4. API Key Entry (If BYOK) */}
      {(mode === 'byok') && (
        <div className="flex flex-col gap-1.5 animate-fadeIn">
          <label className="text-xs text-slate-400 font-medium tracking-wide uppercase">
            {provider === 'gemini' ? 'Gemini API Key' : 'Groq API Key'}
          </label>
          <input 
            type="password"
            value={customApiKey}
            onChange={(e) => setCustomApiKey(e.target.value)}
            placeholder={provider === 'gemini' ? "AIzaSy..." : "gsk_..."}
            className="bg-brand-muted/40 border border-brand-border/60 rounded-xl
                       px-4 py-3 text-white text-sm placeholder-slate-600
                       focus:outline-none focus:border-brand-blue/60 focus:ring-2 focus:ring-brand-blue/10"
          />
          <p className="text-xs text-slate-500 mt-1">
            Your key is never stored on our servers. It is used directly for this single analysis process.
          </p>
        </div>
      )}

    </div>
  )
}

function ModeButton({ active, onClick, icon, label, sub }) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 flex flex-col items-center justify-center py-3 px-2 rounded-xl border transition-all duration-200 text-center
        ${active 
          ? 'border-brand-blue/60 bg-brand-blue/10 shadow-lg shadow-brand-blue/10' 
          : 'border-brand-border/60 bg-brand-muted/30 text-slate-400 hover:border-brand-border hover:bg-brand-muted'}`}
    >
      <div className="text-xl mb-1">{icon}</div>
      <div className={`font-semibold text-sm ${active ? 'text-white' : 'text-slate-300'}`}>{label}</div>
      <div className="text-[10px] opacity-60 mt-0.5">{sub}</div>
    </button>
  )
}