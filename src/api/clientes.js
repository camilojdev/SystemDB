import api from './axios'

export const getClientes = (pagina = 0, tamano = 20) =>
  api.get(`/clientes?page=${pagina}&size=${tamano}`)

export const buscarClientes = (termino) =>
  api.get('/clientes/buscar', { params: { q: termino } })

export const getClientePorId = (id) =>
  api.get(`/clientes/${id}`)

export const crearCliente = (datos) =>
  api.post('/clientes', datos)

export const actualizarCliente = (id, datos) =>
  api.put(`/clientes/${id}`, datos)

export const eliminarCliente = (id) =>
  api.delete(`/clientes/${id}`)
export const getCreditoCliente = (id) =>
  api.get(`/clientes/${id}/credito`)

export const registrarAbono = (id, datos) =>
  api.post(`/clientes/${id}/credito/pagos`, datos)

export const agregarDeuda = (id, datos) =>
  api.post(`/clientes/${id}/credito/deuda`, datos)
