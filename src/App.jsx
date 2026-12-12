import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import useAuthStore from './store/authStore'
import Login from './pages/auth/Login'
import RecuperarContrasena from './pages/auth/RecuperarContrasena'
import Layout from './components/layout/Layout'
import './store/themeStore' // aplica el tema guardado antes de renderizar nada

function RutaProtegida({ children }) {
  const token = useAuthStore((s) => s.token)
  return token ? children : <Navigate to="/login" replace />
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/recuperar-contrasena" element={<RecuperarContrasena />} />
        <Route
          path="/*"
          element={
            <RutaProtegida>
              <Layout />
            </RutaProtegida>
          }
        />
      </Routes>
    </BrowserRouter>
  )
}
