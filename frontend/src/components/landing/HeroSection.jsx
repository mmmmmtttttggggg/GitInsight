import { Link } from 'react-router-dom'
import { useEffect, useRef } from 'react'

// Floating orb background component
function Orb({ className }) {
  return (
    <div className={`absolute rounded-full blur-3xl opacity-20 pointer-events-none ${className}`} />
  )
}

export default function HeroSection() {
  const textRef = useRef(null)

  useEffect(() => {
    // Animate hero text on load
    const el = textRef.current
    if (!el) return
    el.style.opacity = 0
    el.style.transform = 'translateY(30px)'
    setTimeout(() => {
      el.style.transition = 'opacity 0.8s ease, transform 0.8s ease'
      el.style.opacity = 1
      el.style.transform = 'translateY(0)'
    }, 100)
  }, [])

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">

      {/* ── Gradient background ── */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#060912] via-[#0d1a3a] to-[#1a0a2e]" />

      {/* ── Floating colour orbs ── */}
      <Orb className="w-96 h-96 bg-brand-blue top-1/4 -left-24 animate-[float_8s_ease-in-out_infinite]" />
      <Orb className="w-80 h-80 bg-brand-violet top-1/3 right-10 animate-[float_10s_ease-in-out_infinite_2s]" />
      <Orb className="w-64 h-64 bg-brand-pink bottom-1/4 left-1/3 animate-[float_7s_ease-in-out_infinite_1s]" />

      {/* ── Faded hero image (hiring/people) ── */}
      <div
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage: 'url(https://images.unsplash.com/photo-1600880292203-757bb62b4baf?w=1920&q=80)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />

      {/* ── Grid overlay ── */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: 'linear-gradient(rgba(59,130,246,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(59,130,246,0.5) 1px, transparent 1px)',
          backgroundSize: '60px 60px',
        }}
      />

      {/* ── Content ── */}
      <div ref={textRef} className="relative z-10 text-center px-6 max-w-4xl mx-auto pt-20">

        {/* Pill badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full
                        bg-brand-blue/10 border border-brand-blue/30 text-brand-blue
                        text-sm font-medium mb-8">
          <span className="w-2 h-2 rounded-full bg-brand-blue animate-pulse" />
          AI-Powered Candidate Screening
        </div>

        {/* Main headline — no tech jargon */}
        <h1 className="text-5xl md:text-7xl font-extrabold text-white leading-tight mb-6">
          Know exactly who can{' '}
          <span className="gradient-text">actually code</span>
          <br />before the first interview.
        </h1>

        <p className="text-lg md:text-xl text-slate-400 max-w-2xl mx-auto mb-12 leading-relaxed">
          Stop relying on CVs and gut feel. GitInsight automatically evaluates every
          candidate's real work and delivers a scored report — in under 2 minutes.
        </p>

        {/* CTAs */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            to="/login"
            className="px-8 py-4 rounded-full text-white font-semibold text-base
                       bg-gradient-to-r from-brand-blue via-brand-violet to-brand-pink
                       hover:shadow-2xl hover:shadow-brand-violet/40
                       hover:scale-105 transition-all duration-300"
          >
            Start Hiring Smarter →
          </Link>
          <a
            href="#how-it-works"
            className="px-8 py-4 rounded-full text-slate-300 font-medium text-base
                       border border-brand-border hover:border-brand-blue/50
                       hover:text-white transition-all duration-200"
          >
            See how it works
          </a>
        </div>

        {/* Proof point */}
        <p className="text-slate-600 text-sm mt-8">
          No credit card required · Works with any public GitHub profile
        </p>

        {/* Hero visual — floating score card mockup */}
        <div className="mt-16 relative max-w-sm mx-auto animate-[float_6s_ease-in-out_infinite]">
          <div className="glass-card rounded-2xl p-5 text-left shadow-2xl shadow-brand-violet/20">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-blue to-brand-pink" />
              <div>
                <p className="text-white font-semibold text-sm">Sarah Chen</p>
                <p className="text-slate-500 text-xs">Senior Backend Developer · Assessed in 1m 47s</p>
              </div>
              <div className="ml-auto text-right">
                <p className="text-2xl font-bold gradient-text">84</p>
                <p className="text-xs text-slate-500">/ 100</p>
              </div>
            </div>
            <div className="space-y-2">
              {[
                { label: 'Code Quality',   pct: 90 },
                { label: 'Problem Solving', pct: 82 },
                { label: 'Best Practices', pct: 78 },
              ].map(item => (
                <div key={item.label}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-400">{item.label}</span>
                    <span className="text-slate-300">{item.pct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-brand-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-brand-blue to-brand-violet"
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3 pt-3 border-t border-brand-border/50 flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full bg-green-500/10 text-green-400 text-xs font-medium">
                Strong Yes
              </span>
              <span className="text-slate-600 text-xs">Recommend for interview</span>
            </div>
          </div>
        </div>

      </div>

      {/* Bottom fade */}
      <div className="absolute bottom-0 left-0 right-0 h-40
                      bg-gradient-to-t from-brand-dark to-transparent" />
    </section>
  )
}