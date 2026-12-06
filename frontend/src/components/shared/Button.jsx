export default function Button({
  children, onClick, variant = 'primary',
  disabled = false, fullWidth = false, className = ''
}) {
  const base = `px-5 py-3 rounded-xl font-semibold text-sm
                transition-all duration-200 disabled:opacity-40
                disabled:cursor-not-allowed
                ${fullWidth ? 'w-full' : ''} ${className}`

  const variants = {
    primary:   `bg-gradient-to-r from-brand-blue to-brand-violet text-white
                hover:shadow-lg hover:shadow-brand-blue/30 hover:scale-[1.02]`,
    secondary: `bg-brand-card text-slate-300 border border-brand-border
                hover:border-brand-blue/50 hover:text-white`,
    danger:    `bg-red-900/50 text-red-300 border border-red-800
                hover:bg-red-900`,
    ghost:     `text-slate-400 hover:text-white hover:bg-brand-muted`,
  }

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`${base} ${variants[variant]}`}
    >
      {children}
    </button>
  )
}