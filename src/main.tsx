import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { AuthProvider } from './context/AuthContext'
import { ChannelsProvider } from './context/ChannelsContext'
import { ToastProvider } from './context/ToastContext'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastProvider>
      <AuthProvider>
        <ChannelsProvider>
          <App />
        </ChannelsProvider>
      </AuthProvider>
    </ToastProvider>
  </StrictMode>
)
