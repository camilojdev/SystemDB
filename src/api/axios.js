import axios from 'axios'
import useAuthStore from '../store/authStore'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080/api',
  headers: { 'Content-Type': 'application/json' },
})

// Adjuntar token en cada request
api.interceptors.request.use((config) => {
  const { token, versionSesion } = useAuthStore.getState()
  config.versionSesion = versionSesion
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
}, undefined, { synchronous: true })

// Manejar 401 — redirigir al login
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const sesion = useAuthStore.getState()
    if (error.response?.status === 401 && sesion.token && error.config?.versionSesion === sesion.versionSesion) {
      sesion.logout()
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export default api