import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { consultarDevoluciones, registrarDevolucion } from '../../api/pos'
import { formatCOP, formatFecha } from '../../utils/formato'

export default function DevolucionesVenta({ ventaId, nombreUsuario, onDevolucion }) {
  const queryClient = useQueryClient()
  const [itemId, setItemId] = useState('')
  const [cantidad, setCantidad] = useState('1')
  const [motivo, setMotivo] = useState('')
  const [claveIdempotencia, setClaveIdempotencia] = useState(() => crypto.randomUUID())
  const queryKey = ['devoluciones-venta', ventaId, nombreUsuario]

  const { data, isPending, isError } = useQuery({
    queryKey,
    queryFn: () => consultarDevoluciones(ventaId).then((res) => res.data.datos),
    staleTime: 0,
  })
  const { mutate, reset, isPending: guardando, error, data: resultado } = useMutation({
    mutationFn: () => registrarDevolucion(ventaId, {
      itemVentaId: Number(itemId),
      cantidad: Number(cantidad),
      motivo: motivo.trim(),
      claveIdempotencia,
    }).then((res) => res.data.datos),
    onSuccess: async () => {
      setItemId('')
      setCantidad('1')
      setMotivo('')
      setClaveIdempotencia(crypto.randomUUID())
      await Promise.all([queryClient.invalidateQueries({ queryKey }), onDevolucion()])
    },
  })

  if (isPending) return <p role="status" className="text-sm text-muted">Cargando devoluciones…</p>
  if (isError) return <p role="alert" className="text-sm text-red-600 dark:text-red-400">No se pudieron consultar las devoluciones.</p>

  const disponibles = data.items.filter((item) => item.vendidas > item.devueltas)
  const seleccionado = disponibles.find((item) => String(item.id) === itemId)
  const maximo = seleccionado ? seleccionado.vendidas - seleccionado.devueltas : 0
  const puedeRegistrar = Number.isInteger(Number(cantidad)) && Number(cantidad) > 0
    && Number(cantidad) <= maximo && motivo.trim().length > 0

  return (
    <section className="space-y-3 border-t border-gray-200 dark:border-slate-700 pt-4">
      <h3 className="text-sm font-semibold text-heading">Devoluciones</h3>
      {data.devoluciones.length > 0 && (
        <ul className="space-y-2">
          {data.devoluciones.map((mov) => (
            <li key={mov.id} className="rounded-lg bg-gray-50 dark:bg-slate-700/50 p-3 text-sm text-heading">
              <div className="flex justify-between gap-2 font-medium">
                <span>{mov.producto} × {mov.cantidad}</span>
                <span>{formatCOP(mov.montoCop)}</span>
              </div>
              <p className="text-xs text-muted break-words">{formatFecha(mov.creadoEn)} · {mov.motivo}</p>
            </li>
          ))}
        </ul>
      )}
      {resultado && <p role="status" className="text-sm text-green-700 dark:text-green-400">Devolución registrada por {formatCOP(resultado.montoCop)}.</p>}
      {!data.cajaAbierta ? (
        <p className="text-sm text-muted">La caja de origen debe estar abierta para registrar una devolución.</p>
      ) : disponibles.length === 0 ? (
        <p className="text-sm text-muted">Ya se devolvieron todas las unidades.</p>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); if (puedeRegistrar && !guardando) mutate() }} className="space-y-3">
          <fieldset disabled={guardando} className="space-y-3">
            <label className="block text-sm text-heading">
              Producto
              <select value={itemId} onChange={(e) => { setItemId(e.target.value); setCantidad('1'); reset() }}
                className="mt-1 w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 p-2">
                <option value="">Selecciona un producto</option>
                {disponibles.map((item) => (
                  <option key={item.id} value={item.id}>{item.producto} ({item.vendidas - item.devueltas} disponibles)</option>
                ))}
              </select>
            </label>
            <label className="block text-sm text-heading">
              Cantidad
              <input type="number" min="1" max={maximo || 1} step="1" value={cantidad}
                onChange={(e) => setCantidad(e.target.value)}
                className="ml-2 w-20 rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 p-2" />
            </label>
            <label className="block text-sm text-heading">
              Motivo
              <textarea value={motivo} onChange={(e) => setMotivo(e.target.value)} required maxLength={250} rows={2}
                className="mt-1 w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 p-2" />
            </label>
          </fieldset>
          {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error.response?.data?.mensaje || 'No se pudo registrar la devolución.'}</p>}
          <button type="submit" disabled={!puedeRegistrar || guardando}
            className="w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
            {guardando ? 'Registrando…' : 'Registrar devolución'}
          </button>
        </form>
      )}
    </section>
  )
}
