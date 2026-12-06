import { useUIStore } from '../../store/uiStore'

export default function ToastContainer() {
  const { toasts, removeToast } = useUIStore()

  return (
    <div className="fixed bottom-6 right-6 flex flex-col
                    gap-2 z-50">
      {toasts.map(toast => (
        <div
          key={toast.id}
          onClick={() => removeToast(toast.id)}
          className={`px-4 py-3 rounded-lg text-sm font-medium
                      cursor-pointer shadow-lg flex items-center gap-2
                      ${toast.type === 'error'
                        ? 'bg-red-900 text-red-200'
                        : 'bg-brand-green text-white'}`}
        >
          <span>{toast.type === 'error' ? '✕' : '✓'}</span>
          {toast.message}
        </div>
      ))}
    </div>
  )
}