import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClientProvider } from '@tanstack/react-query'
import './index.css'
import App from './App.jsx'
import useAuthStore from './store/authStore'

function AplicacionPorSesion() {
  const queryClient = useAuthStore((s) => s.queryClient)
  const versionSesion = useAuthStore((s) => s.versionSesion)
  return (
    <QueryClientProvider key={versionSesion} client={queryClient}>
      <App />
    </QueryClientProvider>
  )
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AplicacionPorSesion />
  </StrictMode>,
)
