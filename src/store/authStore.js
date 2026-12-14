import { create } from 'zustand'
import { QueryClient } from '@tanstack/react-query'

const crearCacheSesion = () => new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 1000 * 60 * 5,
    },
  },
})

const useAuthStore = create((set, get) => ({
  token: localStorage.getItem('token') || null,
  usuario: JSON.parse(localStorage.getItem('usuario') || 'null'),
  versionSesion: 0,
  queryClient: crearCacheSesion(),

  setAuth: (token, usuario) => {
    const anterior = get()
    localStorage.setItem('token', token)
    localStorage.setItem('usuario', JSON.stringify(usuario))
    set({ token, usuario, versionSesion: anterior.versionSesion + 1, queryClient: crearCacheSesion() })
    anterior.queryClient.clear()
  },

  actualizarUsuario: (cambios) => {
    const actual = get().usuario || {}
    const actualizado = { ...actual, ...cambios }
    localStorage.setItem('usuario', JSON.stringify(actualizado))
    set({ usuario: actualizado })
  },

  logout: () => {
    const anterior = get()
    localStorage.removeItem('token')
    localStorage.removeItem('usuario')
    set({ token: null, usuario: null, versionSesion: anterior.versionSesion + 1, queryClient: crearCacheSesion() })
    anterior.queryClient.clear()
  },

  estaAutenticado: () => !!get().token,
}))

export default useAuthStore
