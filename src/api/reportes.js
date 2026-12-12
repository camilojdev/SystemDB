import api from './axios'

export const getReporteVentas = (params, signal) =>
  api.get('/reportes/ventas', { params, signal })

export const getReporteInventario = () =>
  api.get('/reportes/inventario')

export const getReporteTaller = () =>
  api.get('/reportes/taller')

export const getListaPrecios = () =>
  api.get('/reportes/lista-precios')

export const getProductosSinMovimiento = (dias = 30) =>
  api.get(`/reportes/productos-sin-movimiento?dias=${dias}`)
