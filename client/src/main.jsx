import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { startIMUDashboardWS } from './imuDashboardWS'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Start IMU dashboard websocket after app mounts
startIMUDashboardWS()
