import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import LoginForm    from '../components/auth/LoginForm'
import RegisterForm from '../components/auth/RegisterForm'
import DemoButton   from '../components/auth/DemoButton'

// 6-7 rotating lines — max 15 words each, consumer-focused
const TYPING_LINES = [
  'Hire engineers who can actually build, not just talk.',
  'Score every candidate in under 2 minutes.',
  'Real work speaks louder than any CV.',
  'Stop guessing — start hiring with confidence.',
  'Find your next great engineer, faster than ever.',
  'Evidence-based decisions, every single time.',
  'Cut screening time by 5× without losing quality.',
]

const TYPING_SPEED = 45    // ms per character
const PAUSE_AFTER  = 2800  // ms to display full line
const DELETE_SPEED = 18    // ms per character deletion

function TypingAnimator() {
  const [lineIndex, setLineIndex]     = useState(0)
  const [displayed, setDisplayed]     = useState('')
  const [phase, setPhase]             = useState('typing') // typing | pausing | deleting

  useEffect(() => {
    let timeout
    const line = TYPING_LINES[lineIndex]

    if (phase === 'typing') {
      if (displayed.length < line.length) {
        timeout = setTimeout(() => {
          setDisplayed(line.slice(0, displayed.length + 1))
        }, TYPING_SPEED)
      } else {
        timeout = setTimeout(() => setPhase('deleting'), PAUSE_AFTER)
      }
    } else if (phase === 'deleting') {
      if (displayed.length > 0) {
        timeout = setTimeout(() => {
          setDisplayed(d => d.slice(0, -1))
        }, DELETE_SPEED)
      } else {
        setLineIndex(i => (i + 1) % TYPING_LINES.length)
        setPhase('typing')
      }
    }

    return () => clearTimeout(timeout)
  }, [displayed, phase, lineIndex])

  return (
    <p className="text-xl md:text-2xl font-semibold text-white leading-relaxed min-h-[4rem]">
      {displayed}
      <span className="typing-cursor" />
    </p>
  )
}

export default function Auth() {
  const [tab, setTab] = useState('login')
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-brand-dark flex">

      {/* ── Left panel — faded image + typing text ── */}
      <div className="hidden lg:flex w-1/2 relative overflow-hidden">

        {/* Faded hiring image */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: 'url(https://images.unsplash.com/photo-1573497620053-ea5300f94f21?w=1200&q=80)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
        {/* Dark overlay to fade the image */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#060912]/85 via-[#0d1a3a]/80 to-[#1a0a2e]/85" />

        {/* Floating orbs */}
        <div className="absolute top-1/4 -left-8 w-64 h-64 rounded-full
                        bg-brand-blue/20 blur-3xl animate-[float_8s_ease-in-out_infinite]" />
        <div className="absolute bottom-1/3 right-8 w-48 h-48 rounded-full
                        bg-brand-pink/20 blur-3xl animate-[float_10s_ease-in-out_infinite_2s]" />

        {/* Content over image */}
        <div className="relative z-10 flex flex-col justify-between h-full p-12">

          {/* Logo */}
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-blue to-brand-pink
                            flex items-center justify-center text-white font-bold text-sm">
              G
            </div>
            <span className="font-semibold text-white text-lg">GitInsight</span>
          </div>

          {/* Typing animation */}
          <div className="flex flex-col gap-5 pb-8">
            <p className="text-brand-blue text-sm font-medium tracking-widest uppercase">
              Why teams choose GitInsight
            </p>
            <TypingAnimator />
            <div className="flex gap-1 mt-2">
              {TYPING_LINES.map((_, i) => (
                <div key={i} className="h-0.5 flex-1 rounded-full bg-brand-border/60" />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Right panel — auth form ── */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8
                      bg-brand-dark">
        <div className="w-full max-w-md">

          {/* Logo (mobile only) */}
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-blue to-brand-pink
                            flex items-center justify-center text-white font-bold text-sm">
              G
            </div>
            <span className="font-semibold text-white text-lg">GitInsight</span>
          </div>

          <h1 className="text-2xl font-bold text-white mb-1">
            {tab === 'login' ? 'Welcome back' : 'Create your account'}
          </h1>
          <p className="text-slate-500 text-sm mb-8">
            {tab === 'login'
              ? 'Sign in to access your hiring dashboard.'
              : 'Start evaluating candidates in under 2 minutes.'}
          </p>

          {/* Tab switcher */}
          <div className="flex mb-7 bg-brand-card rounded-xl p-1
                          border border-brand-border/50">
            {['login', 'register'].map(t => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all duration-200
                  ${tab === t
                    ? 'bg-gradient-to-r from-brand-blue to-brand-violet text-white shadow-lg'
                    : 'text-slate-400 hover:text-white'}`}
              >
                {t === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            ))}
          </div>

          {tab === 'login'
            ? <LoginForm    onSuccess={() => navigate('/dashboard')} />
            : <RegisterForm onSuccess={() => navigate('/dashboard')} />
          }

          <DemoButton />
        </div>
      </div>
    </div>
  )
}