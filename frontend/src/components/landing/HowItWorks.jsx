import { useEffect, useRef } from 'react'

const STEPS = [
  {
    number: '01',
    title: 'Enter a GitHub username',
    body: 'Paste any candidate\'s GitHub profile. That\'s it — no forms to fill, no integrations to set up.',
    color: 'from-brand-blue to-brand-indigo',
  },
  {
    number: '02',
    title: 'Choose the role you\'re hiring for',
    body: 'Pick from frontend, backend, data science, and more. The evaluation automatically focuses on what matters for that role.',
    color: 'from-brand-indigo to-brand-violet',
  },
  {
    number: '03',
    title: 'Get a scored report in minutes',
    body: 'Receive a clear, structured score across multiple dimensions — plus a one-page PDF summary ready to share with your team.',
    color: 'from-brand-violet to-brand-pink',
  },
]

export default function HowItWorks() {
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) el.classList.add('visible') },
      { threshold: 0.1 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <section id="how-it-works"
             className="py-24 px-6 relative overflow-hidden">

      {/* Background accent */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-brand-card/30 to-transparent" />

      <div className="relative z-10 max-w-5xl mx-auto">
        <div ref={ref} className="reveal text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-extrabold text-white mb-4">
            Three steps to a{' '}
            <span className="gradient-text">better hire</span>
          </h2>
          <p className="text-slate-400 text-lg">
            From candidate to confident decision — in under 2 minutes.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {STEPS.map((step, i) => (
            <StepCard key={step.number} step={step} delay={i * 150} />
          ))}
        </div>
      </div>
    </section>
  )
}

function StepCard({ step, delay }) {
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.transitionDelay = `${delay}ms`
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) el.classList.add('visible') },
      { threshold: 0.15 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [delay])

  return (
    <div ref={ref} className="reveal gradient-border rounded-2xl p-6
                               bg-brand-card hover:shadow-xl hover:shadow-brand-violet/10
                               transition-shadow duration-300">
      <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${step.color}
                       flex items-center justify-center text-white font-bold text-lg
                       mb-5 shadow-lg`}>
        {step.number}
      </div>
      <h3 className="text-lg font-semibold text-white mb-3">{step.title}</h3>
      <p className="text-slate-400 text-sm leading-relaxed">{step.body}</p>
    </div>
  )
}
