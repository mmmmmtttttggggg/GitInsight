import { useEffect, useRef } from 'react'

const FEATURES = [
  {
    tag: 'Smart Screening',
    headline: 'Stop reading between the lines of a resume.',
    body: 'GitInsight reads the actual code your candidates shipped — not what they say they can do. Every score is tied to real, reviewed work.',
    image: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=900&q=80',
    imageAlt: 'Team reviewing code together',
    reverse: false,
  },
  {
    tag: 'Instant Reports',
    headline: 'A full candidate report in under 2 minutes.',
    body: 'Get a structured scorecard for every applicant covering code quality, problem-solving, and best practices — ready to share with your team immediately.',
    image: 'https://images.unsplash.com/photo-1551434678-e076c223a692?w=900&q=80',
    imageAlt: 'Recruiter reviewing candidate results on laptop',
    reverse: true,
  },
  {
    tag: 'Role-Based Scoring',
    headline: 'Evaluate for the exact role you are hiring.',
    body: 'Frontend, backend, data science, blockchain, infrastructure — each role has its own tailored evaluation criteria. No more one-size-fits-all assessments.',
    image: 'https://images.unsplash.com/photo-1560179707-f14e90ef3623?w=900&q=80',
    imageAlt: 'Professional handshake — hire the right person',
    reverse: false,
  },
  {
    tag: 'Team Alignment',
    headline: 'Bring your whole team into the decision.',
    body: 'Share downloadable PDF reports with hiring managers, skip the back-and-forth, and make confident, evidence-backed offers faster.',
    image: 'https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=900&q=80',
    imageAlt: 'Team collaborating around a table',
    reverse: true,
  },
]

function useReveal(ref) {
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { el.classList.add('visible'); observer.disconnect() } },
      { threshold: 0.15 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref])
}

function FeatureRow({ tag, headline, body, image, imageAlt, reverse }) {
  const ref = useRef(null)
  useReveal(ref)

  return (
    <div ref={ref} className={`reveal flex flex-col ${reverse ? 'md:flex-row-reverse' : 'md:flex-row'} gap-10 md:gap-16 items-center`}>

      {/* Image */}
      <div className="w-full md:w-1/2 relative rounded-2xl overflow-hidden shadow-2xl shadow-brand-violet/10 flex-shrink-0">
        <div className="absolute inset-0 bg-gradient-to-br from-brand-blue/20 to-brand-pink/20 z-10 rounded-2xl" />
        <img
          src={image}
          alt={imageAlt}
          className="w-full h-72 md:h-80 object-cover rounded-2xl opacity-80"
          loading="lazy"
        />
      </div>

      {/* Text */}
      <div className="w-full md:w-1/2 flex flex-col gap-4">
        <span className="inline-flex items-center gap-2 text-sm font-medium text-brand-blue">
          <span className="w-6 h-px bg-brand-blue inline-block" />
          {tag}
        </span>
        <h3 className="text-3xl md:text-4xl font-bold text-white leading-tight">
          {headline}
        </h3>
        <p className="text-slate-400 text-base leading-relaxed">{body}</p>
      </div>
    </div>
  )
}

export default function FeatureSection() {
  const titleRef = useRef(null)
  useReveal(titleRef)

  return (
    <section id="features" className="py-24 px-6 max-w-6xl mx-auto">
      <div ref={titleRef} className="reveal text-center mb-20">
        <h2 className="text-4xl md:text-5xl font-extrabold text-white mb-4">
          Hiring that actually <span className="gradient-text">works</span>
        </h2>
        <p className="text-slate-400 text-lg max-w-xl mx-auto">
          Everything you need to find and hire great engineers — without the guesswork.
        </p>
      </div>

      <div className="flex flex-col gap-24">
        {FEATURES.map(f => (
          <FeatureRow key={f.tag} {...f} />
        ))}
      </div>
    </section>
  )
}
