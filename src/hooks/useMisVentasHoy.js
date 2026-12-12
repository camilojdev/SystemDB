import { useQuery } from '@tanstack/react-query'
import { getResumenMisVentasHoy } from '../api/pos'

export function useMisVentasHoy() {
  return useQuery({
    queryKey: ['mis-ventas-hoy'],
    queryFn: () => getResumenMisVentasHoy().then((r) => r.data.datos),
    refetchInterval: 30000,
  })
}
