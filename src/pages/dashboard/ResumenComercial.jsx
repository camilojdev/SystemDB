import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { BarChart3, CalendarDays, ChevronLeft, ChevronRight, Package } from 'lucide-react'
import { getResumenComercial } from '../../api/dashboard'
import { formatCOP } from '../../utils/formato'

const PERIODOS = [
  { id: 'DIA', label: 'Día' },
  { id: 'MES', label: 'Mes' },
  { id: 'ANIO', label: 'Año' },
]

const SERIES = [
  { id: 'ventasCop', label: 'Total vendido', color: 'bg-blue-500' },
  { id: 'cobrosCop', label: 'Cobros recibidos', color: 'bg-emerald-500' },
  { id: 'gastosCop', label: 'Gastos operativos', color: 'bg-amber-500' },
  { id: 'devolucionesCop', label: 'Devoluciones parciales', color: 'bg-rose-500' },
]

const fechaBogota = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Bogota' })
const fechaCompleta = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeZone: 'UTC' })
const mesCorto = new Intl.DateTimeFormat('es-CO', { month: 'short', timeZone: 'UTC' })
const numero = new Intl.NumberFormat('es-CO')

function cambiarPeriodo(fecha, periodo, direccion) {
  const dia = new Date(fecha)
  if (periodo === 'DIA') dia.setUTCDate(dia.getUTCDate() + direccion)
  else {
    dia.setUTCDate(1)
    if (periodo === 'MES') {
      dia.setUTCMonth(dia.getUTCMonth() + direccion)
    } else {
      dia.setUTCMonth(0)
      dia.setUTCFullYear(dia.getUTCFullYear() + direccion)
    }
  }
  return dia.getUTCFullYear() < 1 ? null : dia.toISOString().slice(0, 10)
}

function GraficoMovimientos({ serie, anual }) {
  const [seleccion, setSeleccion] = useState(null)
  const [visibles, setVisibles] = useState(() => SERIES.map(({ id }) => id))
  const series = SERIES.filter(({ id }) => visibles.includes(id))
  const pico = Math.max(1, ...serie.flatMap((punto) => series.map(({ id }) => Number(punto[id]))))
  const punto = serie.find(({ fecha }) => fecha === seleccion) || serie.at(-1)

  const alternar = (id) => setVisibles((actual) => {
    if (!actual.includes(id)) return [...actual, id]
    return actual.length > 1 ? actual.filter((valor) => valor !== id) : actual
  })

  return (
    <section className="card min-w-0 space-y-4">
      <h3 className="flex items-center gap-2 text-lg font-semibold text-heading">
        <BarChart3 size={18} className="text-muted" /> Movimientos por {anual ? 'mes' : 'día'}
      </h3>
      <div className="flex flex-wrap gap-2" aria-label="Series del gráfico">
        {SERIES.map(({ id, label, color }) => (
          <button key={id} type="button" aria-pressed={visibles.includes(id)} onClick={() => alternar(id)}
            className={`inline-flex items-center gap-2 rounded-full border border-slate-200 px-3 py-1 text-xs dark:border-slate-600 ${visibles.includes(id) ? 'text-heading' : 'text-muted opacity-60'}`}>
            <span className={`h-2.5 w-2.5 rounded-full ${color}`} />{label}
          </button>
        ))}
      </div>
      <div className="overflow-x-auto pb-2">
        <div className="grid gap-1" style={{
          gridTemplateColumns: `repeat(${serie.length}, minmax(${serie.length > 12 ? 28 : 32}px, 1fr))`,
        }}>
          {serie.map((dato) => {
            const etiqueta = anual ? mesCorto.format(new Date(dato.fecha)) : Number(dato.fecha.slice(-2))
            return (
              <button key={dato.fecha} type="button" aria-pressed={dato.fecha === punto.fecha}
                aria-label={`Ver movimientos del ${fechaCompleta.format(new Date(dato.fecha))}`}
                onClick={() => setSeleccion(dato.fecha)}
                className={`min-w-0 rounded-md px-1 pt-2 pb-1 text-center transition-colors hover:bg-slate-100 focus-visible:outline-blue-500 dark:hover:bg-slate-700 ${dato.fecha === punto.fecha ? 'bg-blue-50 dark:bg-slate-700/70' : ''}`}>
                <span className="flex h-32 items-end justify-center gap-0.5 border-b border-slate-200 dark:border-slate-600">
                  {series.map(({ id, color }) => (
                    <span key={id} className={`w-2.5 rounded-t-sm ${color}`}
                      style={{ height: `${Number(dato[id]) / pico * 100}%` }} />
                  ))}
                </span>
                <span className="text-xs text-muted">{etiqueta}</span>
              </button>
            )
          })}
        </div>
      </div>
      <div aria-live="polite" className="rounded-lg bg-slate-50 p-3 text-sm dark:bg-slate-700/40">
        <p className="mb-2 font-semibold text-heading">
          {anual ? new Intl.DateTimeFormat('es-CO', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(punto.fecha))
            : fechaCompleta.format(new Date(punto.fecha))}
          {' · '}{numero.format(punto.ventas)} {punto.ventas === 1 ? 'venta' : 'ventas'}
        </p>
        <dl className="flex flex-wrap gap-x-5 gap-y-2">
          {SERIES.map(({ id, label }) => (
            <div key={id}>
              <dt className="text-xs text-muted">{label}</dt>
              <dd className="font-semibold text-heading">{formatCOP(punto[id])}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

function ProductosTop({ productos }) {
  const maximo = productos[0]?.unidades || 1
  return (
    <section className="card min-w-0 space-y-4">
      <div>
        <h3 className="flex items-center gap-2 text-lg font-semibold text-heading">
          <Package size={18} className="text-muted" /> Productos más vendidos
        </h3>
        <p className="mt-1 text-xs text-muted">Unidades de ventas completadas, antes de devoluciones parciales.</p>
      </div>
      {productos.length === 0 ? <p className="text-sm text-muted">Sin productos vendidos en este período.</p> : (
        <ol className="space-y-3">
          {productos.map(({ id, nombre, unidades }) => (
            <li key={id}>
              <div className="flex justify-between gap-3 text-sm">
                <span className="min-w-0 break-words text-heading">{nombre}</span>
                <span className="whitespace-nowrap font-semibold text-heading">{numero.format(unidades)} u.</span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-slate-100 dark:bg-slate-700" aria-hidden="true">
                <div className="h-full rounded-full bg-blue-500" style={{ width: `${unidades / maximo * 100}%` }} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

export default function ResumenComercial() {
  const hoy = fechaBogota.format(new Date())
  const [periodo, setPeriodo] = useState('MES')
  const [fechaElegida, setFechaElegida] = useState('')
  const fecha = fechaElegida || hoy
  const anterior = cambiarPeriodo(fecha, periodo, -1)
  const siguiente = cambiarPeriodo(fecha, periodo, 1)
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['dashboard', 'comercial', periodo, fecha],
    queryFn: ({ signal }) => getResumenComercial(periodo, fecha, signal).then((res) => res.data.datos),
  })

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-heading">Actividad comercial</h2>
          {data && <p className="text-sm text-muted">{fechaCompleta.format(new Date(data.desde))} — {fechaCompleta.format(new Date(data.hasta))}</p>}
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <div className="flex rounded-lg border border-slate-200 p-0.5 dark:border-slate-600" aria-label="Período">
            {PERIODOS.map(({ id, label }) => (
              <button key={id} type="button" aria-pressed={periodo === id} onClick={() => setPeriodo(id)}
                className={`rounded-md px-3 py-1.5 text-sm font-medium ${periodo === id ? 'bg-blue-600 text-white' : 'text-heading'}`}>
                {label}
              </button>
            ))}
          </div>
          <button type="button" aria-label="Período anterior" disabled={!anterior} onClick={() => setFechaElegida(anterior)}
            className="rounded-lg border border-slate-200 p-2 text-heading disabled:opacity-35 dark:border-slate-600"><ChevronLeft size={16} /></button>
          <input type="date" min="0001-01-01" max={hoy} aria-label="Fecha del período" value={fecha}
            onChange={(e) => {
              if (e.target.value && e.target.validity.valid) setFechaElegida(e.target.value)
            }}
            className="rounded-lg border border-slate-200 bg-transparent px-2 py-1 text-sm text-heading dark:border-slate-600" />
          <button type="button" aria-label="Período siguiente" disabled={siguiente > hoy} onClick={() => setFechaElegida(siguiente)}
            className="rounded-lg border border-slate-200 p-2 text-heading disabled:opacity-35 dark:border-slate-600"><ChevronRight size={16} /></button>
        </div>
      </div>
      {isPending && <p role="status" className="card text-sm text-muted">Cargando actividad comercial…</p>}
      {isError && <p role="alert" className="card text-sm text-heading">No se pudo cargar la actividad comercial.{' '}
        <button type="button" onClick={() => refetch()} className="font-medium underline">Reintentar</button>
      </p>}
      {data && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <div className="card">
              <p className="flex items-center gap-2 text-sm text-muted"><CalendarDays size={15} /> Ventas completadas</p>
              <p className="mt-1 text-2xl font-semibold text-heading">{numero.format(data.ventas)}</p>
            </div>
            {SERIES.map(({ id, label, color }) => (
              <div key={id} className="card">
                <p className="flex items-center gap-2 text-sm text-muted"><span className={`h-2.5 w-2.5 rounded-full ${color}`} />{label}</p>
                <p className="mt-1 break-words text-2xl font-semibold text-heading">{formatCOP(data[id])}</p>
              </div>
            ))}
          </div>
          <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <GraficoMovimientos key={`${periodo}-${data.desde}`} serie={data.serie} anual={periodo === 'ANIO'} />
            <ProductosTop productos={data.productos} />
          </div>
          <p className="text-xs text-muted">El total vendido incluye ventas a crédito. Los cobros suman efectivo neto de vuelto, transferencias y abonos. Los gastos y las devoluciones se muestran por separado.</p>
        </>
      )}
    </section>
  )
}
