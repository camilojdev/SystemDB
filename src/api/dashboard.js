import api from './axios'

export const getDashboard = () => api.get('/dashboard')
export const getResumenComercial = (periodo, fecha, signal) =>
  api.get('/dashboard/comercial', { params: { periodo, fecha }, signal })
export const getDashboardMecanico = () => api.get('/dashboard/mecanico')
