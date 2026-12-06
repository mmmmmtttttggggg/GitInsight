export default function Modal({ open, onClose, title, children }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center
                    justify-center bg-black/70"
         onClick={onClose}>
      <div className="bg-brand-card border border-brand-border
                      rounded-xl p-6 w-full max-w-md mx-4"
           onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-white font-semibold">{title}</h3>
          <button onClick={onClose}
                  className="text-gray-500 hover:text-white text-xl">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}