import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { FileSpreadsheet, Search } from 'lucide-react'
import * as XLSX from 'xlsx'
import { getReporteMovimientosCaja, getSesionesReporteCaja } from '../../api/reportes'
import { formatCOP } from '../../utils/formato'

const FECHA_CO = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Bogota' })
const HORA_CO = new Intl.DateTimeFormat('es-CO', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Bogota' })
const TIPOS = {
  COBRO_VENTA: 'Cobro de venta',
  ABONO: 'Abono a crédito',
  GASTO: 'Gasto operativo',
  DEVOLUCION: 'Devolución parcial',
  ANULACION: 'Anulación de venta',
  RETIRO: 'Retiro del dueño',
  PRESTAMO: 'Préstamo a cliente',
  APERTURA: 'Fondo de apertura',
  AJUSTE: 'Ajuste',
  OTRO: 'Otro',
}
const COLUMNAS = ['Fecha (Colombia)', 'Sesión de caja', 'Registrado por', 'Tipo', 'Concepto', 'Venta', 'Monto (COP)']
const CAMPO = 'mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-heading dark:border-slate-600 dark:bg-slate-900/50'

function resumir(movimientos) {
  const montos = movimientos.reduce((acumulado, mov) => {
    acumulado[mov.tipo] = (acumulado[mov.tipo] || 0) + Math.round((mov.montoCop ?? 0) * 100)
    return acumulado
  }, {})
  return [
    ['Cobros y abonos', ((montos.COBRO_VENTA || 0) + (montos.ABONO || 0)) / 100],
    ['Gastos operativos', (montos.GASTO || 0) / 100],
    ['Devoluciones y anulaciones', ((montos.DEVOLUCION || 0) + (montos.ANULACION || 0)) / 100],
    ['Retiros del dueño', (montos.RETIRO || 0) / 100],
    ['Préstamos a clientes', (montos.PRESTAMO || 0) / 100],
  ]
}

function filas(movimientos) {
  return movimientos.map((mov) => [
    HORA_CO.format(new Date(mov.fecha)),
    `#${mov.sesionId} · ${mov.titularCaja}`,
    mov.registradoPor || 'Sin registrar',
    TIPOS[mov.tipo],
    mov.concepto,
    mov.numeroVenta || (mov.ventaId ? `#${mov.ventaId}` : '—'),
    mov.montoCop,
  ])
}

function descargarExcel(movimientos, filtros) {
  const libro = XLSX.utils.book_new()
  const detalle = XLSX.utils.aoa_to_sheet([
    COLUMNAS,
    ...filas(movimientos).map((fila) => [...fila.slice(0, -1), fila.at(-1) ?? 'Sin desglose']),
  ])
  detalle['!cols'] = [24, 32, 25, 24, 62, 18, 18].map((wch) => ({ wch }))
  XLSX.utils.book_append_sheet(libro, detalle, 'Movimientos')
  const resumen = XLSX.utils.aoa_to_sheet([['Categoría', 'Monto (COP)'], ...resumir(movimientos)])
  resumen['!cols'] = [{ wch: 28 }, { wch: 18 }]
  XLSX.utils.book_append_sheet(libro, resumen, 'Resumen')
  XLSX.writeFile(libro, `movimientos-caja-${filtros.desde}-${filtros.hasta}.xlsx`)
}

export default function ReporteMovimientosCaja() {
  const hoy = FECHA_CO.format(new Date())
  const [desde, setDesde] = useState(hoy.slice(0, 8) + '01')
  const [hasta, setHasta] = useState(hoy)
  const [sesionId, setSesionId] = useState('')
  const [tipo, setTipo] = useState('')
  const [filtros, setFiltros] = useState(null)
  const rangoValido = Boolean(desde && hasta && desde <= hasta)
  const pendientes = !filtros || desde !== filtros.desde || hasta !== filtros.hasta
    || sesionId !== (filtros.sesionId ?? '') || tipo !== (filtros.tipo ?? '')

  const { data: sesiones = [], isFetching: buscandoSesiones, isError: errorSesiones } = useQuery({
    queryKey: ['reporte-movimientos-caja', 'sesiones', desde, hasta],
    queryFn: ({ signal }) => getSesionesReporteCaja({ desde, hasta }, signal).then((r) => r.data.datos),
    enabled: rangoValido,
    staleTime: 0,
  })
  const { data: movimientos = [], isFetching: buscando, isError: error, refetch } = useQuery({
    queryKey: ['reporte-movimientos-caja', filtros],
    queryFn: ({ signal }) => getReporteMovimientosCaja(filtros, signal).then((r) => r.data.datos),
    enabled: Boolean(filtros),
    staleTime: 0,
  })
  const mostrar = filtros && !pendientes && !buscando && !error
  const registros = mostrar ? filas(movimientos) : []
  const sinDesglose = movimientos.some((mov) => mov.montoCop == null)

  function generar(e) {
    e.preventDefault()
    if (!rangoValido) return
    if (pendientes) {
      setFiltros({ desde, hasta, sesionId: sesionId || undefined, tipo: tipo || undefined })
    } else {
      refetch()
    }
  }

  return (
    <section className="card space-y-4">
      <h2 className="text-lg font-semibold text-heading">Movimientos de caja</h2>
      <form onSubmit={generar} className="flex flex-wrap items-end gap-3">
        <label className="text-xs font-medium text-muted">Desde
          <input type="date" value={desde} required className={CAMPO}
            onChange={(e) => { setDesde(e.target.value); setSesionId('') }} />
        </label>
        <label className="text-xs font-medium text-muted">Hasta
          <input type="date" value={hasta} required className={CAMPO}
            onChange={(e) => { setHasta(e.target.value); setSesionId('') }} />
        </label>
        <label className="min-w-0 max-w-full text-xs font-medium text-muted">Sesión de caja
          <select value={sesionId} onChange={(e) => setSesionId(e.target.value)} disabled={buscandoSesiones || !rangoValido} className={CAMPO}>
            <option value="">Todas las cajas</option>
            {sesiones.map((sesion) => (
              <option key={sesion.id} value={sesion.id}>
                #{sesion.id} · {sesion.titularCaja} · {HORA_CO.format(new Date(sesion.abiertaEn))} · {sesion.abierta ? 'Abierta' : 'Cerrada'}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-medium text-muted">Tipo de movimiento
          <select value={tipo} onChange={(e) => setTipo(e.target.value)} className={CAMPO}>
            <option value="">Todos los tipos</option>
            {Object.entries(TIPOS).map(([id, nombre]) => <option key={id} value={id}>{nombre}</option>)}
          </select>
        </label>
        <button type="submit" disabled={!rangoValido || buscando}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
          <Search size={14} /> Generar
        </button>
        {mostrar && registros.length > 0 && (
          <button type="button" onClick={() => descargarExcel(movimientos, filtros)}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-heading hover:bg-gray-50 dark:border-slate-600 dark:hover:bg-slate-700">
            <FileSpreadsheet size={14} /> Excel
          </button>
        )}
      </form>
      {!rangoValido && <p role="alert" className="text-sm text-red-600 dark:text-red-400">Selecciona un rango de fechas válido.</p>}
      {errorSesiones && <p role="alert" className="text-sm text-red-600 dark:text-red-400">No se pudo cargar la lista de cajas.</p>}
      {buscando && <p role="status" className="text-sm text-muted">Consultando movimientos…</p>}
      {error && !pendientes && <p role="alert" className="text-sm text-red-600 dark:text-red-400">No se pudo generar el reporte.</p>}
      {mostrar && (
        <>
          <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            {resumir(movimientos).map(([label, valor]) => (
              <div key={label} className="rounded-lg bg-gray-50 p-3 dark:bg-slate-700/50">
                <dt className="text-xs text-muted">{label}</dt>
                <dd className="mt-1 text-lg font-semibold text-heading">{formatCOP(valor)}</dd>
              </div>
            ))}
          </dl>
          <p className="text-xs text-muted">Los cobros incluyen efectivo neto de vuelto, transferencias y abonos. El fondo de apertura y los ajustes aparecen en el detalle.</p>
          {sinDesglose && <p className="text-xs text-muted">Los cobros históricos sin una venta vinculada aparecen como «Sin desglose» y quedan fuera de los totales.</p>}
          {registros.length === 0 ? <p className="py-6 text-center text-sm text-muted">No hay movimientos con esos filtros.</p> : (
            <div className="max-h-[60vh] overflow-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-gray-50 text-muted dark:bg-slate-700">
                  <tr>{COLUMNAS.map((columna) => (
                    <th key={columna} scope="col" className="whitespace-nowrap px-3 py-2 text-left text-xs font-semibold last:text-right">{columna}</th>
                  ))}</tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
                  {registros.map(([fecha, caja, usuario, clase, concepto, venta, monto], i) => (
                    <tr key={movimientos[i].id} className="text-heading">
                      <td className="whitespace-nowrap px-3 py-2">{fecha}</td>
                      <td className="whitespace-nowrap px-3 py-2">{caja}</td>
                      <td className="whitespace-nowrap px-3 py-2">{usuario}</td>
                      <td className="whitespace-nowrap px-3 py-2">{clase}</td>
                      <td className="min-w-44 px-3 py-2">{concepto}</td>
                      <td className="whitespace-nowrap px-3 py-2">{venta}</td>
                      <td className="whitespace-nowrap px-3 py-2 text-right font-medium">{monto == null ? 'Sin desglose' : formatCOP(monto)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  )
}
