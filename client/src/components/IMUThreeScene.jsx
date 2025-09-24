import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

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

    // Placeholder mesh; will be replaced if GLB/STL loads
    let geometry = new THREE.BoxGeometry(10, 10, 10)
    let material = new THREE.MeshPhongMaterial({ color: 0xaa8866, specular: 0x111111, shininess: 50 })
    const mesh = new THREE.Mesh(geometry, material)
    mesh.castShadow = true
    mesh.receiveShadow = true
    scene.add(mesh)
    let target = mesh
    // Visual reference to avoid blank look
    const axes = new THREE.AxesHelper(10)
    scene.add(axes)

    // Prefer GLB/GLTF if present: /models/imu.glb or /models/imu.gltf; fallback to STL
    const gltfLoader = new GLTFLoader()
    const frameObject = (object3D) => {
      const box = new THREE.Box3().setFromObject(object3D)
      const size = new THREE.Vector3()
      box.getSize(size)
      const maxDim = Math.max(size.x, size.y, size.z) || 1
      const fitDist = maxDim * 2
      camera.near = Math.max(0.1, maxDim / 100)
      camera.far = Math.max(80, maxDim * 10)
      camera.updateProjectionMatrix()
      camera.position.set(fitDist, fitDist, fitDist)
      controls.target.set(0, 0, 0)
      controls.update()
      renderer.render(scene, camera)
    }

    const tryLoadGLTF = (url, onFail) => {
      gltfLoader.load(
        url,
        (gltf) => {
          // Remove placeholder mesh
          scene.remove(mesh)
          mesh.geometry && mesh.geometry.dispose()
          mesh.material && mesh.material.dispose()

          // Prepare model group
          const model = gltf.scene
          model.traverse((obj) => {
            if (obj.isMesh) {
              obj.castShadow = true
              obj.receiveShadow = true
            }
          })

          // Center and scale to a reasonable size
          const box = new THREE.Box3().setFromObject(model)
          const size = new THREE.Vector3()
          box.getSize(size)
          const center = new THREE.Vector3()
          box.getCenter(center)
          model.position.sub(center)
          const maxDim = Math.max(size.x, size.y, size.z) || 1
          const scale = 20 / maxDim
          model.scale.setScalar(scale)

          scene.add(model)
          target = model
          frameObject(model)
        },
        undefined,
        (err) => { console.error('GLTF load failed', url, err); onFail && onFail() }
      )
    }

    const tryLoadSTL = (url, onFail) => {
      const stlLoader = new STLLoader()
      stlLoader.load(
        url,
        (geo) => {
          geo.center()
          mesh.geometry.dispose()
          geometry = geo
          mesh.geometry = geometry
          // Normalize size similar to GLTF path
          geometry.computeBoundingBox()
          const box = geometry.boundingBox
          const size = new THREE.Vector3(box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z)
          const maxDim = Math.max(size.x, size.y, size.z) || 1
          const scale = 20 / maxDim
          mesh.scale.set(scale, scale, scale)
          frameObject(mesh)
        },
        undefined,
        (err) => { console.error('STL load failed', url, err); onFail && onFail() }
      )
    }

    tryLoadGLTF('/models/imu.glb', () => {
      tryLoadGLTF('/models/imu.gltf', () => {
        tryLoadSTL('/models/imu2.stl', () => {
          tryLoadSTL('/models/imu.stl', () => {
            // If STL also fails, keep placeholder cube silently
          })
        })
      })
    })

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
      target.rotation.y += dx * 0.01
      target.rotation.x += dy * 0.01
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
        target.setRotationFromQuaternion(q)
      } else {
        target.rotation.x += 0.01
        target.rotation.y += 0.005
      }

      controls.update()
      // Reflect current mesh orientation back into window.currentData so UI can display it
      const mq = target.quaternion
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
      geometry && geometry.dispose()
      material && material.dispose()
    }
  }, [])

  return (
    <div ref={containerRef} style={{ width: '100%', height: 450 }}>
      <canvas ref={canvasRef} id="bg" style={{ display: 'block', width: '100%', height: '100%' }} />
    </div>
  )
}


