// Opens a dashboard WebSocket and keeps window.currentData updated

let socket
let reconnectTimer

function connect() {
  try {
    socket = new WebSocket('ws://localhost:8000/ws/dashboard')
    socket.onopen = () => {
      if (reconnectTimer) {
        clearTimeout(reconnectTimer)
        reconnectTimer = null
      }
    }
    socket.onmessage = (evt) => {
      try {
        const msg = JSON.parse(evt.data)
        if (msg && msg.sensor_type === 'imu' && typeof msg.w === 'number') {
          // expected quaternion format: {w,x,y,z}
          window.currentData = [msg.w, msg.x, msg.y, msg.z]
        }
      } catch (_) {
        // ignore parse errors
      }
    }
    socket.onclose = () => scheduleReconnect()
    socket.onerror = () => {
      try { socket.close() } catch (_) {}
      scheduleReconnect()
    }
  } catch (_) {
    scheduleReconnect()
  }
}

function scheduleReconnect() {
  if (reconnectTimer) return
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null
    connect()
  }, 1000)
}

export function startIMUDashboardWS() {
  connect()
}


