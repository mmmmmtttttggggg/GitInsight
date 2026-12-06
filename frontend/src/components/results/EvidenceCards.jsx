import { useState } from 'react'
import Badge from '../shared/Badge'

export default function EvidenceCards({ prs, rawChunks = [] }) {
  if (!prs.length) return null

  return (
    <div>
      <h3 className="text-white font-semibold mb-3 text-sm">
        Key Pull Request Evidence
      </h3>
      <div className="flex flex-col gap-3">
        {prs.map(pr => (
          <EvidenceCard key={pr.pr_number} pr={pr} chunks={rawChunks} />
        ))}
      </div>
    </div>
  )
}

function EvidenceCard({ pr, chunks }) {
  const [expanded, setExpanded] = useState(false)
  // Match PR numbers properly (could be int or string)
  const prChunks = chunks.filter(c => String(c?.meta?.pr_number) === String(pr.pr_number))

  return (
    <div className={`bg-brand-card border rounded-xl p-4 transition-all duration-300 ${expanded ? 'border-brand-blue/40 shadow-lg shadow-brand-blue/5' : 'border-brand-border hover:border-brand-border/80'}`}>
      <div className="flex items-start justify-between gap-2 mb-2">
        <p className="text-white text-sm font-medium">
          PR #{pr.pr_number}: {pr.title}
        </p>
        <span className="text-slate-500 text-[10px] uppercase tracking-wider font-bold shrink-0 bg-brand-dark px-2 py-1 rounded-md border border-brand-border/40">
          {pr.repo}
        </span>
      </div>
      <p className="text-slate-400 text-sm mb-4 leading-relaxed">
        {pr.summary}
      </p>
      
      <div className="flex flex-wrap gap-2 items-center justify-between mt-2 pt-3 border-t border-brand-border/40">
        <div className="flex flex-wrap gap-1.5">
          {(pr.signal_tags || []).map(tag => (
            <Badge key={tag} color="blue">{tag}</Badge>
          ))}
        </div>
        {prChunks.length > 0 && (
          <button 
            onClick={() => setExpanded(!expanded)}
            className="text-[11px] font-bold text-brand-blue hover:text-brand-pink transition-colors px-2.5 py-1.5 bg-brand-blue/10 hover:bg-brand-pink/10 rounded-lg flex items-center gap-1.5"
          >
            {expanded ? '▲ Hide Source Code' : `▼ View ${prChunks.length} Code Snippet${prChunks.length > 1 ? 's' : ''}`}
          </button>
        )}
      </div>

      {expanded && prChunks.length > 0 && (
        <div className="mt-4 flex flex-col gap-3 animate-fadeIn">
          {prChunks.map((chunk, idx) => (
            <div key={idx} className="bg-[#0b0f19] border border-brand-blue/20 rounded-xl overflow-hidden shadow-inner">
              <div className="bg-brand-blue/10 border-b border-brand-blue/20 px-3 py-2 flex justify-between items-center text-[10px] uppercase text-brand-blue font-bold tracking-widest">
                <span className="truncate max-w-[80%]">{chunk.meta.file_path}</span>
                <span>{chunk.meta.language}</span>
              </div>
              <pre className="p-4 text-xs text-slate-300 font-mono overflow-x-auto leading-relaxed">
                <code>{chunk.text}</code>
              </pre>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}