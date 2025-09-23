import { useEffect, useState } from 'react'

export default function IMUSliders() {
  const [q, setQ] = useState({ w: 1, x: 0, y: 0, z: 0 })

  useEffect(() => {
    let canceled = false
    const load = async () => {
      try {
        const r = await fetch('http://localhost:8000/api/imu')
        const data = await r.json()
        if (!canceled) setQ(data)
      } catch {}
    }
    load()

    // Live update from dashboard WS via window.currentData if present
    const id = setInterval(() => {
      if (window.currentData && window.currentData.length === 4) {
        const [w, x, y, z] = window.currentData
        setQ({ w, x, y, z })
      }
    }, 100)

    return () => {
      canceled = true
      clearInterval(id)
    }
  }, [])

  const Item = ({ label, value, color }) => (
    <div className="flex items-center justify-between py-1">
      <span className="text-gray-300">{label}</span>
      <span className="font-mono px-2 py-0.5 rounded" style={{ background: color, color: '#111' }}>{value.toFixed(4)}</span>
    </div>
  )

  return (
    <div className="p-4 rounded-xl border border-white/10 bg-white/5 backdrop-blur">
      <h3 className="text-sm font-semibold text-gray-200 mb-2">IMU Quaternion</h3>
      <Item label="w" value={q.w} color="#c7f9cc" />
      <Item label="x" value={q.x} color="#fde4cf" />
      <Item label="y" value={q.y} color="#cfbaf0" />
      <Item label="z" value={q.z} color="#bde0fe" />
    </div>
  )
}


