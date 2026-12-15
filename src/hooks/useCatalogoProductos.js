import { useQuery } from '@tanstack/react-query'
import { getProductos } from '../api/inventario'
import { useDebounce } from './useDebounce'

export function useCatalogoProductos({ busqueda, pagina, incluirInactivos = false, habilitado = true }) {
  const texto = busqueda.trim()
  const termino = texto.length >= 2 ? texto : ''
  const terminoDebounced = useDebounce(termino, 300)
  const esperandoBusqueda = termino !== terminoDebounced
  const claveLista = terminoDebounced ? 'productos-busqueda' : 'productos'
  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: [claveLista, 'catalogo-paginado', terminoDebounced, incluirInactivos, pagina],
    queryFn: ({ signal }) => getProductos(pagina, 20, incluirInactivos, {
      termino: terminoDebounced || undefined, signal,
    }).then((r) => r.data.datos),
    enabled: habilitado && !esperandoBusqueda,
    placeholderData: (anterior, consultaAnterior) => (
      consultaAnterior?.queryKey[2] === terminoDebounced && consultaAnterior.queryKey[3] === incluirInactivos
        ? anterior : undefined
    ),
    staleTime: 0,
  })
  return { data, isLoading, isFetching, isError, refetch, esperandoBusqueda }
}
