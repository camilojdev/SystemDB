import api from './axios'

export const crearVenta = (datos) => api.post('/ventas', datos)
export const getVentaPorId = (id) => api.get(`/ventas/${id}`)
export const consultarDevoluciones = (id) => api.get(`/ventas/${id}/devoluciones`)
export const registrarDevolucion = (id, datos) => api.post(`/ventas/${id}/devoluciones`, datos)
export const getVentasHoy = (pagina = 0) => api.get(`/ventas/hoy?page=${pagina}&size=50`)
export const getResumenMisVentasHoy = () => api.get('/ventas/hoy/mias/resumen')
export const anularVenta = (id, razon) => api.post(`/ventas/${id}/anular`, { razon })
export const descargarFacturaPdf = (ventaId) => api.get(`/ventas/${ventaId}/factura`, { responseType: 'blob' })
