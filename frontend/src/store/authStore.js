import { create } from 'zustand'

// Zustand store — like a global Python dict that triggers re-renders
// when values change. Any component can read from or write to this.
export const useAuthStore = create((set) => ({
  user: null,        // { id, email, name, company_name }
  token: null,       // the JWT string from Supabase

  setUser: (user)   => set({ user }),
  setToken: (token) => set({ token }),
  logout: ()        => set({ user: null, token: null })
}))