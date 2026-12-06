import { useState } from 'react'
import { useScanStore } from '../../store/scanStore'
import RadarChart from './RadarChart'

export default function ComparisonModal({ onClose, currentDimensions }) {
  const { scanHistory } = useScanStore()
  const [selectedScanIndex, setSelectedScanIndex] = useState(-1)

  const hasHistory = scanHistory.length > 0

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-brand-dark/95 backdrop-blur-md p-4 overflow-y-auto">
      <div className="bg-brand-card border border-brand-border/60 rounded-3xl w-full max-w-4xl flex shadow-2xl shadow-brand-blue/10 my-auto" style={{minHeight: '520px', maxHeight: '85vh'}}>
        
        {/* Left Side: History Picker */}
        <div className="w-1/3 border-r border-brand-border/60 bg-brand-sidebar flex flex-col overflow-hidden">
          <div className="p-5 border-b border-brand-border/40">
            <h3 className="text-lg font-bold text-white mb-1">Compare Candidates</h3>
            <p className="text-xs text-slate-400">Select a past scan to overlay</p>
          </div>
          
          <div className="flex-1 overflow-y-auto p-3">
            {!hasHistory && (
              <p className="text-sm text-slate-500 text-center mt-4">No past scans found.</p>
            )}
            {hasHistory && scanHistory.map((scan, i) => (
              <button 
                key={scan.id}
                onClick={() => setSelectedScanIndex(i)}
                className={`w-full text-left p-3 rounded-xl mb-2 transition-all group border
                  ${selectedScanIndex === i 
                    ? 'bg-brand-blue/10 border-brand-blue/40' 
                    : 'bg-transparent border-transparent hover:bg-brand-muted hover:border-brand-border/40'}`}
              >
                <div className="flex items-center justify-between">
                  <p className={`text-sm font-semibold truncate ${selectedScanIndex === i ? 'text-white' : 'text-slate-300'}`}>
                    @{scan.github_username}
                  </p>
                  <span className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded
                    ${selectedScanIndex === i ? 'bg-brand-blue/20 text-brand-blue' : 'bg-brand-dark/50 text-slate-500'}`}>
                    {scan.overall_score}/100
                  </span>
                </div>
                <p className="text-xs text-slate-500 truncate capitalize mt-0.5">{scan.role}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Right Side: Radar Overlay */}
        <div className="w-2/3 p-8 flex flex-col items-center justify-center bg-gradient-to-br from-brand-card to-brand-dark relative">
          <button 
            onClick={onClose}
            className="absolute top-4 right-4 text-slate-500 hover:text-white p-2"
          >
            ✕
          </button>

          {selectedScanIndex === -1 ? (
            <div className="text-center text-slate-500">
              <span className="text-4xl block mb-2 opacity-30">📊</span>
              Select a candidate from the left to overlay their radar signature.
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between w-full mb-6">
                <div className="flex items-center justify-center select-none w-full relative">
                 <RadarChart 
                  dimensions={currentDimensions} 
                  secondaryDimensions={scanHistory[selectedScanIndex]?.result?.dimensions} 
                 />
                </div>
              </div>
              <div className="text-center">
                 <p className="text-lg text-white font-bold">
                   Overlaying <span className="text-pink-400">@{scanHistory[selectedScanIndex].github_username}</span>
                 </p>
              </div>
            </>
          )}
        </div>

      </div>
    </div>
  )
}
