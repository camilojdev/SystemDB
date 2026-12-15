import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { eliminarProducto, reactivarProducto } from '../../api/inventario'
import { formatCOP } from '../../utils/formato'
import { useCatalogoProductos } from '../../hooks/useCatalogoProductos'
import useAuthStore from '../../store/authStore'
import { Search, Plus, Trash2, Edit2, AlertTriangle, BarChart3, Package, SlidersHorizontal, RotateCcw } from 'lucide-react'
import ModalProducto from './ModalProducto'
import ModalKardex from './ModalKardex'
import ModalAjusteStock from './ModalAjusteStock'
import ModalGenerarEtiquetas from './ModalGenerarEtiquetas'

function estadoStock(stock, minimo) {
  if (stock === 0) return { label: 'Agotado', dot: 'bg-red-500', texto: 'text-red-700 dark:text-red-300', fondo: 'bg-red-100 dark:bg-red-500/20', borde: 'border-l-red-500' }
  if (stock <= minimo) return { label: 'Stock bajo', dot: 'bg-yellow-500', texto: 'text-yellow-700 dark:text-yellow-300', fondo: 'bg-yellow-100 dark:bg-yellow-500/20', borde: 'border-l-yellow-500' }
  return { label: 'Normal', dot: 'bg-green-500', texto: 'text-green-700 dark:text-green-300', fondo: 'bg-green-100 dark:bg-green-500/20', borde: 'border-l-transparent' }
}

function BadgeStock({ stock, minimo }) {
  const e = estadoStock(stock, minimo)
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-medium rounded-full ${e.fondo} ${e.texto}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${e.dot}`} />
      {e.label}
    </span>
  )
}

export default function Inventario() {
  const queryClient = useQueryClient()
  const usuario = useAuthStore((s) => s.usuario)
  const puedeGestionar = usuario?.rol === 'DUENO' || !!usuario?.permisos?.puedeGestionarInventario

  const [busqueda, setBusqueda] = useState('')
  const [pagina, setPagina] = useState(0)
  const [mostrarInactivos, setMostrarInactivos] = useState(false)
  const [modalAbierto, setModalAbierto] = useState(false)
  const [productoEditando, setProductoEditando] = useState(null)
  const [productoKardex, setProductoKardex] = useState(null)
  const [productoAjuste, setProductoAjuste] = useState(null)
  const [productoParaEtiquetas, setProductoParaEtiquetas] = useState(null)

  const { data, isLoading, isFetching, isError, refetch, esperandoBusqueda } = useCatalogoProductos({
    busqueda, pagina, incluirInactivos: puedeGestionar && mostrarInactivos,
  })

  const { mutate: eliminar } = useMutation({
    mutationFn: eliminarProducto,
    onSuccess: () => refrescarProductos(),
  })

  const { mutate: reactivar } = useMutation({
    mutationFn: reactivarProducto,
    onSuccess: () => refrescarProductos(),
  })

  const productos = data?.content || []
  const totalPaginas = data?.totalPages || 1
  const paginaVisible = data?.number ?? pagina

  const handleEditar = (producto) => { setProductoEditando(producto); setModalAbierto(true) }
  const handleNuevo = () => { setProductoEditando(null); setModalAbierto(true) }
  const handleEliminar = (id, nombre) => {
    if (confirm(`¿Desactivar el producto "${nombre}"?`)) eliminar(id)
  }
  const handleReactivar = (id, nombre) => {
    if (confirm(`¿Reactivar el producto "${nombre}"?`)) reactivar(id)
  }

  const refrescarProductos = () => {
    queryClient.invalidateQueries({ queryKey: ['productos'] })
    queryClient.invalidateQueries({ queryKey: ['productos-busqueda'] })
  }

  const refrescarStock = (productoId) => {
    refrescarProductos()
    queryClient.invalidateQueries({ queryKey: ['kardex', productoId] })
  }

  const handleExitoProducto = (productoGuardado, meta) => {
    setModalAbierto(false)
    refrescarProductos()
    if (!meta.esEdicion || meta.codigoCambio) {
      setProductoParaEtiquetas(productoGuardado)
    }
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-heading">Inventario</h1>
          <p className="text-muted text-base mt-1">Gestión de productos y stock</p>
        </div>
        {puedeGestionar && (
          <button onClick={handleNuevo}
            className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
            <Plus size={16} /> Nuevo producto
          </button>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500" />
          <input type="text" placeholder="Buscar por nombre, código o número interno..."
            value={busqueda} onChange={(e) => { setBusqueda(e.target.value); setPagina(0) }}
            className="w-full pl-9 pr-4 py-2.5 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-600 text-heading placeholder-gray-400 dark:placeholder-slate-500 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        {puedeGestionar && (
          <label className="flex items-center gap-2 text-sm text-heading whitespace-nowrap cursor-pointer select-none">
            <input
              type="checkbox"
              checked={mostrarInactivos}
              onChange={(e) => { setMostrarInactivos(e.target.checked); setPagina(0) }}
              className="rounded"
            />
            Ver inactivos
          </label>
        )}
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-100 dark:border-slate-700 overflow-hidden">
        {esperandoBusqueda || isLoading ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-6 h-6 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : isError ? (
          <div role="alert" className="space-y-2 py-12 text-center text-sm text-heading">
            <p>No se pudieron cargar los productos.</p>
            <button type="button" onClick={() => refetch()} className="font-medium text-blue-600 underline dark:text-blue-400">
              Reintentar
            </button>
          </div>
        ) : productos.length === 0 ? (
          <div className="text-center py-16">
            <Package size={40} className="text-gray-300 dark:text-slate-600 mx-auto mb-3" />
            <p className="text-muted">No se encontraron productos</p>
          </div>
        ) : (
 <div className="overflow-x-auto max-h-[70vh]">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-slate-700/50 border-b border-gray-100 dark:border-slate-700 sticky top-0 z-10">
              <tr>
                <th className="text-left text-xs font-semibold text-muted uppercase tracking-wider px-6 py-3">Producto</th>
                <th className="text-left text-xs font-semibold text-muted uppercase tracking-wider px-6 py-3">Código</th>
                <th className="text-left text-xs font-semibold text-muted uppercase tracking-wider px-6 py-3">N.° Interno</th>
                <th className="text-left text-xs font-semibold text-muted uppercase tracking-wider px-6 py-3">Categoría</th>
                <th className="text-right text-xs font-semibold text-muted uppercase tracking-wider px-6 py-3">Precio venta</th>
                <th className="text-center text-xs font-semibold text-muted uppercase tracking-wider px-6 py-3">Stock</th>
                <th className="text-center text-xs font-semibold text-muted uppercase tracking-wider px-6 py-3">Estado</th>
                <th className="px-6 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-slate-700">
              {productos.map((p) => {
                const e = estadoStock(p.stockActual, p.stockMinimo)
                return (
                <tr key={p.id} className={`border-l-2 ${e.borde} hover:bg-gray-50 dark:hover:bg-slate-700/40 transition-colors ${!p.estaActivo ? 'opacity-60' : ''}`}>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 bg-indigo-100 dark:bg-indigo-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
                        <Package size={16} className="text-indigo-600 dark:text-indigo-400" />
                      </div>
                      <div>
                        <p className="font-medium text-heading text-sm">{p.nombre}</p>
                        {p.descripcion && <p className="text-xs text-muted truncate max-w-48">{p.descripcion}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-muted font-mono">{p.codigo}</td>
                  <td className="px-6 py-4 text-sm text-muted font-mono">{p.numeroInterno || '—'}</td>
                  <td className="px-6 py-4 text-sm text-heading">{p.categoriaNombre || '—'}</td>
                  <td className="px-6 py-4 text-sm text-right font-medium text-heading">{formatCOP(p.precioVentaDetal)}</td>
                  <td className="px-6 py-4 text-center">
                    <div className="flex items-center justify-center gap-1">
                      {p.stockActual <= p.stockMinimo && p.stockActual > 0 && (
                        <AlertTriangle size={14} className="text-yellow-500" />
                      )}
                      <span className={`font-semibold text-sm ${p.stockActual === 0 ? 'text-red-600 dark:text-red-400' : p.stockActual <= p.stockMinimo ? 'text-yellow-600 dark:text-yellow-400' : 'text-heading'}`}>
                        {p.stockActual}
                      </span>
                      <span className="text-xs text-muted">/ mín {p.stockMinimo}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center">
                    {p.estaActivo ? (
                      <BadgeStock stock={p.stockActual} minimo={p.stockMinimo} />
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-medium rounded-full bg-gray-200 dark:bg-slate-600 text-gray-600 dark:text-slate-300">
                        Inactivo
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1 justify-end">
                      <button onClick={() => handleEditar(p)} title="Editar"
                        className="p-1.5 text-muted hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/10 rounded-lg transition-colors">
                        <Edit2 size={15} />
                      </button>
                      <button onClick={() => setProductoAjuste(p)} title="Ajustar stock"
                        className="p-1.5 text-muted hover:text-orange-600 dark:hover:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-500/10 rounded-lg transition-colors">
                        <SlidersHorizontal size={15} />
                      </button>
                      <button onClick={() => setProductoKardex(p)} title="Ver kardex"
                        className="p-1.5 text-muted hover:text-green-600 dark:hover:text-green-400 hover:bg-green-50 dark:hover:bg-green-500/10 rounded-lg transition-colors">
                        <BarChart3 size={15} />
                      </button>
                      {puedeGestionar && (
                        p.estaActivo ? (
                          <button onClick={() => handleEliminar(p.id, p.nombre)} title="Desactivar"
                            className="p-1.5 text-muted hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-colors">
                            <Trash2 size={15} />
                          </button>
                        ) : (
                          <button onClick={() => handleReactivar(p.id, p.nombre)} title="Reactivar"
                            className="p-1.5 text-muted hover:text-green-600 dark:hover:text-green-400 hover:bg-green-50 dark:hover:bg-green-500/10 rounded-lg transition-colors">
                            <RotateCcw size={15} />
                          </button>
                        )
                      )}
                    </div>
                  </td>
                </tr>
                )
              })}
            </tbody>
          </table>
          </div>
        )}
      </div>
      {!esperandoBusqueda && !isError && (totalPaginas > 1 || pagina > 0) && (
        <div className="flex items-center justify-center gap-2">
          <button onClick={() => setPagina((p) => Math.max(0, p - 1))} disabled={isFetching || pagina === 0}
            className="px-3 py-1.5 text-sm border border-gray-200 dark:border-slate-600 text-heading rounded-lg disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-slate-700">
            Anterior
          </button>
          <span className="text-sm text-muted">
            {isFetching && paginaVisible !== pagina ? 'Cargando página…' : `Página ${Math.min(paginaVisible + 1, totalPaginas)} de ${totalPaginas}`}
          </span>
          <button onClick={() => setPagina((p) => Math.min(totalPaginas - 1, p + 1))} disabled={isFetching || pagina >= totalPaginas - 1}
            className="px-3 py-1.5 text-sm border border-gray-200 dark:border-slate-600 text-heading rounded-lg disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-slate-700">
            Siguiente
          </button>
        </div>
      )}

      {modalAbierto && (
        <ModalProducto producto={productoEditando} onClose={() => setModalAbierto(false)}
          onSuccess={handleExitoProducto} onAjusteStock={refrescarStock} />
      )}
      {productoKardex && (
        <ModalKardex producto={productoKardex} onClose={() => setProductoKardex(null)} />
      )}
      {productoAjuste && (
        <ModalAjusteStock
          producto={productoAjuste}
          onClose={() => setProductoAjuste(null)}
          onSuccess={() => {
            setProductoAjuste(null)
            refrescarStock(productoAjuste.id)
          }}
        />
      )}
      {productoParaEtiquetas && (
        <ModalGenerarEtiquetas
          producto={productoParaEtiquetas}
          cantidadSugerida={productoParaEtiquetas.stockActual}
          onClose={() => setProductoParaEtiquetas(null)}
        />
      )}
    </div>
  )
}
