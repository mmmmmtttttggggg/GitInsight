import { useState } from 'react'
import { useScanStore } from '../../store/scanStore'
import Badge from '../shared/Badge'

export default function ExclusionsInput() {
  const [input, setInput] = useState('')
  const { excludedRepos, setExclusions } = useScanStore()

  const add = () => {
    const val = input.trim()
    if (val && !excludedRepos.includes(val)) {
      setExclusions([...excludedRepos, val])
    }
    setInput('')
  }

  const remove = (repo) =>
    setExclusions(excludedRepos.filter(r => r !== repo))

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && add()}
          placeholder="username/repo-name"
          className="flex-1 bg-brand-muted/40 border border-brand-border/60
                     rounded-xl px-4 py-2.5 text-white text-sm
                     placeholder-slate-600 focus:outline-none
                     focus:border-brand-blue/60 focus:ring-2 focus:ring-brand-blue/10
                     transition-all duration-200"
        />
        <button
          onClick={add}
          className="px-4 py-2.5 bg-brand-muted border border-brand-border/60
                     rounded-xl text-slate-300 hover:text-white text-sm
                     hover:border-brand-blue/40 transition-all"
        >
          Add
        </button>
      </div>
      {excludedRepos.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {excludedRepos.map(r => (
            <button key={r} onClick={() => remove(r)}>
              <Badge color="gray">{r} ✕</Badge>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}