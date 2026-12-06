import { useScanStore } from '../../store/scanStore'

export default function JobSpecificInput() {
  const { jobSpecificText, setJobText } = useScanStore()

  return (
    <textarea
      value={jobSpecificText}
      onChange={e => setJobText(e.target.value)}
      placeholder="e.g. We need someone with Redis experience, strong system design skills, and comfort working in a microservices environment."
      rows={3}
      className="w-full bg-brand-muted/40 border border-brand-border/60 rounded-xl
                 px-4 py-3 text-white text-sm placeholder-slate-600
                 focus:outline-none focus:border-brand-blue/60
                 focus:bg-brand-muted focus:ring-2 focus:ring-brand-blue/10
                 transition-all duration-200 resize-none leading-relaxed"
    />
  )
}