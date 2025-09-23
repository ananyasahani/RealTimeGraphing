import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

export default function IMUThreeScene() {
  const canvasRef = useRef(null)
  const containerRef = useRef(null)

  useEffect(() => {
    if (!containerRef.current || !canvasRef.current) return

    const container = containerRef.current
    const canvas = canvasRef.current

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0xffffff)

    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80)
    camera.position.set(40, 40, 40)
    camera.up.set(0, 0, 1)

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
    renderer.setPixelRatio(window.devicePixelRatio)
    renderer.shadowMap.enabled = true

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableRotate = false

    scene.add(new THREE.HemisphereLight(0x443333, 0x111122))
    addLight(1, 1, 1, 0xffffff, 1.2)
    addLight(0.5, 1, -1, 0xffccaa, 1)
    addLight(-1, -0.5, -1, 0xccaa88, 1)

    function addLight(x, y, z, color, intensity) {
      const dir = new THREE.DirectionalLight(color, intensity)
      dir.position.set(x, y, z)
      scene.add(dir)
    }

    // Simple cube geometry as placeholder for STL
    const geometry = new THREE.BoxGeometry(10, 10, 10)
    const material = new THREE.MeshPhongMaterial({ color: 0xaa8866, specular: 0x111111, shininess: 50 })
    const mesh = new THREE.Mesh(geometry, material)
    mesh.castShadow = true
    mesh.receiveShadow = true
    scene.add(mesh)

    function resize() {
      const w = container.clientWidth || 600
      const h = container.clientHeight || 400
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h, false)
      renderer.render(scene, camera)
    }
    resize()
    window.addEventListener('resize', resize)

    const clock = new THREE.Clock()
    let rafId
    let isDragging = false
    let lastX = 0
    let lastY = 0

    function onPointerDown(e) {
      isDragging = true
      lastX = e.clientX
      lastY = e.clientY
    }
    function onPointerMove(e) {
      if (!isDragging) return
      const dx = e.clientX - lastX
      const dy = e.clientY - lastY
      lastX = e.clientX
      lastY = e.clientY
      mesh.rotation.y += dx * 0.01
      mesh.rotation.x += dy * 0.01
    }
    function onPointerUp() { isDragging = false }
    canvas.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    function animate() {
      rafId = requestAnimationFrame(animate)
      const delta = clock.getDelta()

      if (window.currentData && window.currentData.length === 4) {
        const [w, x, y, z] = window.currentData
        const q = new THREE.Quaternion(x, y, z, w)
        mesh.setRotationFromQuaternion(q)
      } else {
        mesh.rotation.x += 0.01
        mesh.rotation.y += 0.005
      }

      controls.update()
      // Reflect current mesh orientation back into window.currentData so UI can display it
      const mq = mesh.quaternion
      window.currentData = [mq.w, mq.x, mq.y, mq.z]
      renderer.render(scene, camera)
    }
    animate()

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
      canvas.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      controls.dispose()
      renderer.dispose()
      geometry.dispose()
      material.dispose()
    }
  }, [])

  return (
    <div ref={containerRef} style={{ width: '100%', height: 450 }}>
      <canvas ref={canvasRef} id="bg" style={{ display: 'block', width: '100%', height: '100%' }} />
    </div>
  )
}


