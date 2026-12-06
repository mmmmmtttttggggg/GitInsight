import { useScanStore } from '../../store/scanStore'

export default function GithubInput() {
  const { githubUsername, setUsername } = useScanStore()

  return (
    <div className="relative">
      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500">
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z"/>
        </svg>
      </span>
      <input
        type="text"
        value={githubUsername}
        onChange={e => setUsername(e.target.value)}
        placeholder="e.g. torvalds  or  github.com/torvalds"
        className="w-full bg-brand-muted/40 border border-brand-border/60 rounded-xl
                   pl-10 pr-4 py-3 text-white text-sm placeholder-slate-600
                   focus:outline-none focus:border-brand-blue/60
                   focus:bg-brand-muted focus:ring-2 focus:ring-brand-blue/10
                   transition-all duration-200"
      />
    </div>
  )
}