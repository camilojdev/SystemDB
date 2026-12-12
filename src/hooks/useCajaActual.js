import { useQuery } from '@tanstack/react-query'
import { getCajaActual } from '../api/caja'
import useAuthStore from '../store/authStore'

export function useCajaActual() {
  const rol = useAuthStore((s) => s.usuario?.rol)
  return useQuery({
    queryKey: ['caja-actual'],
    queryFn: async ({ signal }) => {
      try {
        const respuesta = await getCajaActual(signal)
        return respuesta.data.datos
      } catch (error) {
        // El endpoint responde 422 si el usuario no tiene una caja abierta.
        if (error.response?.status === 422) return null
        throw error
      }
    },
    enabled: rol === 'DUENO' || rol === 'CAJERA',
    retry: false,
  })
}
