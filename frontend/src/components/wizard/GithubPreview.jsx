import { useScanStore }       from '../../store/scanStore'
import { useGithubPreview }   from '../../hooks/useGithubPreview'
import Spinner                from '../shared/Spinner'
import Badge                  from '../shared/Badge'

export default function GithubPreview() {
  const username           = useScanStore(s => s.githubUsername)
  const { preview, loading, error } = useGithubPreview(username)

  if (loading) return (
    <div className="flex items-center gap-2 mt-3 text-gray-500 text-sm">
      <Spinner size="sm" /> Looking up @{username}...
    </div>
  )

  if (error) return (
    <p className="mt-3 text-red-400 text-sm">
      ✕ {error}
    </p>
  )

  if (!preview) return null

  if (!preview.viable) return (
    <div className="mt-3 p-3 bg-amber-900/30 border border-amber-700
                    rounded-lg text-amber-300 text-sm">
      ⚠ No merged Pull Requests found — analysis cannot proceed.
    </div>
  )

  return (
    <div className="mt-3 flex items-center gap-3 p-3
                    bg-brand-dark rounded-lg border border-brand-border">
      <img src={preview.avatar_url} alt="avatar"
           className="w-10 h-10 rounded-full" />
      <div className="flex-1 min-w-0">
        <p className="text-white text-sm font-medium">{preview.name}</p>
        <p className="text-gray-500 text-xs">
          {preview.public_repos} repos · {preview.merged_pr_count} merged PRs
        </p>
      </div>
      <div className="flex gap-1 flex-wrap justify-end">
        {preview.top_languages.slice(0, 3).map(lang => (
          <Badge key={lang} color="gray">{lang}</Badge>
        ))}
      </div>
    </div>
  )
}