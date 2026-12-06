import { useUIStore }   from '../../store/uiStore'
import { useScanStore } from '../../store/scanStore'
import { useAuthStore } from '../../store/authStore'
import { useAuth }      from '../../hooks/useAuth'
import { useScan }      from '../../hooks/useScan'
import Badge            from '../shared/Badge'

export default function Sidebar() {
  const { sidebarOpen, toggleSidebar } = useUIStore()
  const { scanHistory, resetWizard }   = useScanStore()
  const user                           = useAuthStore(s => s.user)
  const { signOut }                    = useAuth()
  const { loadHistoryScan }            = useScan()

  const scoreColor = (score) => {
    if (!score) return 'gray'
    if (score >= 70) return 'green'
    if (score >= 50) return 'amber'
    return 'red'
  }

  const handleExportCSV = () => {
    if (scanHistory.length === 0) return;
    const header = "Date,Candidate,Role,Score\n";
    const rows = scanHistory.map(s => {
      const date = s.created_at ? new Date(s.created_at).toISOString().split('T')[0] : '';
      return `${date},${s.github_username},${s.role},${s.overall_score || ''}`;
    }).join('\n');
    
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'gitinsight_history.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      {/* Hamburger — always visible */}
      <button
        onClick={toggleSidebar}
        className="fixed top-4 left-4 z-40 p-2 rounded-xl
                   bg-brand-card border border-brand-border/60
                   text-slate-400 hover:text-white hover:border-brand-blue/40
                   transition-all"
      >
        ☰
      </button>

      {/* Sidebar panel */}
      <aside className={`fixed top-0 left-0 h-full z-30
                         bg-brand-sidebar border-r border-brand-border/50
                         flex flex-col transition-all duration-300
                         ${sidebarOpen ? 'w-72' : 'w-0 overflow-hidden'}`}>

        {/* Logo + user */}
        <div className="pt-5 px-5 pb-4 border-b border-brand-border/40">
          <div className="flex items-center gap-2 mb-4 pl-8">
            <div className="w-6 h-6 rounded-md bg-gradient-to-br from-brand-blue to-brand-pink
                            flex items-center justify-center text-white font-bold text-xs">
              G
            </div>
            <span className="text-white font-semibold text-sm">GitInsight</span>
          </div>
          <div className="flex items-center gap-3 bg-brand-card rounded-xl p-3
                          border border-brand-border/40">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-blue/40 to-brand-violet/40
                            flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
              {user?.name?.[0]?.toUpperCase() || 'U'}
            </div>
            <div className="min-w-0">
              <p className="text-white font-medium text-sm truncate">{user?.name || 'User'}</p>
              {user?.company_name && (
                <p className="text-slate-500 text-xs truncate">{user.company_name}</p>
              )}
            </div>
          </div>
        </div>

        {/* New Analysis */}
        <div className="px-4 py-3">
          <button
            onClick={resetWizard}
            className="w-full py-2.5 rounded-xl text-sm font-semibold text-white
                       bg-gradient-to-r from-brand-blue to-brand-violet
                       hover:shadow-lg hover:shadow-brand-blue/30
                       hover:scale-[1.02] transition-all duration-200"
          >
            + New Analysis
          </button>
        </div>

        {/* History list */}
        <div className="flex-1 overflow-y-auto px-3 py-1 pb-4">
          <div className="flex justify-between items-center px-2 py-2">
            <p className="text-xs text-slate-600 uppercase tracking-widest font-medium">History</p>
            {scanHistory.length > 0 && (
              <button onClick={handleExportCSV} className="text-[10px] text-brand-blue hover:text-brand-pink tracking-wide uppercase font-bold">
                ↓ CSV
              </button>
            )}
          </div>
          
          <Sparkline data={scanHistory} />

          {scanHistory.length === 0 && (
            <p className="text-xs text-slate-600 px-2 py-4 text-center">
              No analyses yet
            </p>
          )}
          {scanHistory.map(scan => (
            <button
              key={scan.id}
              onClick={() => loadHistoryScan(scan.id)}
              className="w-full text-left px-3 py-2.5 rounded-xl
                         hover:bg-brand-muted transition-all duration-150 mb-1
                         flex items-center justify-between gap-2 group"
            >
              <div className="min-w-0">
                <p className="text-sm text-slate-300 truncate group-hover:text-white">
                  @{scan.github_username}
                </p>
                <p className="text-xs text-slate-600 capitalize">{scan.role}</p>
              </div>
              {scan.overall_score && (
                <Badge color={scoreColor(scan.overall_score)}>
                  {scan.overall_score}
                </Badge>
              )}
            </button>
          ))}
        </div>

        {/* Sign out */}
        <div className="p-4 border-t border-brand-border/40">
          <button
            onClick={signOut}
            className="w-full py-2 text-slate-500 hover:text-white
                       text-sm transition-colors rounded-lg
                       hover:bg-brand-muted"
          >
            Sign Out
          </button>
        </div>
      </aside>
    </>
  )
}

function Sparkline({ data }) {
  const scores = [...data].reverse().filter(d => d.overall_score).map(d => d.overall_score)
  if (scores.length < 2) return null
  
  const w = 220, h = 30
  const min = Math.min(...scores), max = Math.max(...scores)
  const range = max - min || 1
  
  const points = scores.map((val, i) => {
    const x = (i / (scores.length - 1)) * w
    const y = h - ((val - min) / range) * (h - 6) - 3
    return `${x},${y}`
  }).join(' ')

  return (
    <div className="px-2 mb-3 mt-1 opacity-60 hover:opacity-100 transition-opacity">
      <svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="overflow-visible">
        <polyline fill="none" stroke="#8b5cf6" strokeWidth="2" points={points} strokeLinecap="round" strokeLinejoin="round" />
        {points.split(' ').map((p, i) => (
          <circle key={i} cx={p.split(',')[0]} cy={p.split(',')[1]} r="2" fill="#ec4899" />
        ))}
      </svg>
    </div>
  )
}