export default function SecurityBanner({ flags }) {
  return (
    <div className="p-4 bg-red-950 border border-red-700
                    rounded-xl">
      <p className="text-red-300 font-semibold text-sm mb-2">
        ⚠ Critical Flags Detected
      </p>
      <ul className="flex flex-col gap-1">
        {flags.map(flag => (
          <li key={flag}
              className="text-red-400 text-sm">
            • {flag.replace(/_/g, ' ')}
          </li>
        ))}
      </ul>
      <p className="text-red-600 text-xs mt-2">
        These were detected deterministically — independent of AI scoring.
      </p>
    </div>
  )
}