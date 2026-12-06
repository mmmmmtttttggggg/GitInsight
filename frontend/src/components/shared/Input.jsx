export default function Input({
  label, placeholder, value, onChange,
  type = 'text', error = '', className = ''
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label className="text-xs text-slate-400 font-medium tracking-wide uppercase">
          {label}
        </label>
      )}
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="bg-brand-muted/50 border border-brand-border rounded-xl
                   px-4 py-3 text-white text-sm placeholder-slate-600
                   focus:outline-none focus:border-brand-blue/60
                   focus:bg-brand-muted focus:ring-2 focus:ring-brand-blue/10
                   transition-all duration-200"
      />
      {error && (
        <p className="text-xs text-red-400 mt-0.5">{error}</p>
      )}
    </div>
  )
}