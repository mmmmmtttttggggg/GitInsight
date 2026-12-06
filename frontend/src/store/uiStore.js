import { create } from 'zustand'

export const useUIStore = create((set) => ({
  sidebarOpen: true,
  toasts: [],           // [{id, message, type: 'success'|'error'}]

  toggleSidebar: () => set(s => ({ sidebarOpen: !s.sidebarOpen })),

  addToast: (message, type = 'success') => {
    const id = Date.now()
    set(s => ({ toasts: [...s.toasts, { id, message, type }] }))
    // Auto-remove after 4 seconds
    setTimeout(() => {
      set(s => ({ toasts: s.toasts.filter(t => t.id !== id) }))
    }, 4000)
  },

  removeToast: (id) =>
    set(s => ({ toasts: s.toasts.filter(t => t.id !== id) }))
}))