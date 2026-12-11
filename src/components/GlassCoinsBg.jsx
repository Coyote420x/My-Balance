import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

/**
 * Glass Coins 3D real en Three.js sobre fondo blanco (#ffffff):
 * - Geometría LatheGeometry con canto grueso, doble bisel y cara interior rebajada
 * - MeshPhysicalMaterial con transmisión, IOR 1.45, clearcoat, iridiscencia y atenuación esmeralda
 * - Corriente diagonal (stream) de 10 monedas con balanceo en onda, parallax, flick y pulse al clic
 */
export default function GlassCoinsBg() {
  const mountRef = useRef(null)

  useEffect(() => {
    const container = mountRef.current
    if (!container) return undefined

    let w = window.innerWidth
    let h = window.innerHeight

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(w, h)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.18
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const pmrem = new THREE.PMREMGenerator(renderer)
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = envTex

    const camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 100)
    camera.position.set(0, 0, 12)

    // Iluminación de estudio para reflejos nítidos en biseles
    const keyLight = new THREE.DirectionalLight('#ffffff', 2.4)
    keyLight.position.set(-5, 6, 8)
    scene.add(keyLight)

    const rimLight = new THREE.DirectionalLight('#1ab178', 2.2)
    rimLight.position.set(6, -4, 4)
    scene.add(rimLight)

    const fillLight = new THREE.DirectionalLight('#a7f3d0', 1.4)
    fillLight.position.set(0, 5, -6)
    scene.add(fillLight)

    // Perfil 3D de moneda gruesa con doble bisel y cara interior rebajada
    const pts = [
      new THREE.Vector2(0.0, -0.11),
      new THREE.Vector2(0.76, -0.11),
      new THREE.Vector2(0.82, -0.18),
      new THREE.Vector2(0.95, -0.18),
      new THREE.Vector2(1.0, -0.12),
      new THREE.Vector2(1.0, 0.12),
      new THREE.Vector2(0.95, 0.18),
      new THREE.Vector2(0.82, 0.18),
      new THREE.Vector2(0.76, 0.11),
      new THREE.Vector2(0.0, 0.11),
    ]
    const coinGeo = new THREE.LatheGeometry(pts, 64)
    coinGeo.rotateX(Math.PI / 2)

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#d1fae5'),
      attenuationColor: new THREE.Color('#1ab178'),
      attenuationDistance: 1.4,
      transmission: 0.92,
      opacity: 1,
      transparent: true,
      ior: 1.45,
      thickness: 0.85,
      roughness: 0.09,
      metalness: 0.02,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      iridescence: 0.55,
      iridescenceIOR: 1.3,
      envMapIntensity: 1.65,
    })

    const COUNT = 10
    const coins = Array.from({ length: COUNT }, (_, i) => {
      const mesh = new THREE.Mesh(coinGeo, glassMat)
      scene.add(mesh)
      return {
        mesh,
        phase: i / COUNT,
        flickVel: 0,
        flickAngle: 0,
        pulseBoost: 0,
      }
    })

    const pointer = { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, lastX: 0, lastY: 0 }

    const onMove = (e) => {
      const nx = (e.clientX / Math.max(1, w)) * 2 - 1
      const ny = -(e.clientY / Math.max(1, h)) * 2 + 1
      pointer.vx = nx - pointer.lastX
      pointer.vy = ny - pointer.lastY
      pointer.lastX = nx
      pointer.lastY = ny
      pointer.tx = nx
      pointer.ty = ny

      const speed = Math.hypot(pointer.vx, pointer.vy)
      if (speed > 0.015) {
        coins.forEach((c) => {
          c.flickVel += Math.min(speed * 0.65, 0.18) * (pointer.vx >= 0 ? 1 : -1)
        })
      }
    }

    const onClick = () => {
      coins.forEach((c, idx) => {
        c.pulseBoost = Math.max(c.pulseBoost, 1.15 - idx * 0.04)
      })
    }

    const onResize = () => {
      w = window.innerWidth
      h = window.innerHeight
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onClick, { passive: true })
    window.addEventListener('resize', onResize)

    let rafId = 0
    const start = performance.now()

    const animate = (now) => {
      rafId = requestAnimationFrame(animate)
      const t = (now - start) / 1000
      pointer.x += (pointer.tx - pointer.x) * 0.07
      pointer.y += (pointer.ty - pointer.y) * 0.07

      camera.position.x = pointer.x * 0.85
      camera.position.y = pointer.y * 0.65
      camera.lookAt(0, 0, 0)

      coins.forEach((c) => {
        const p = (c.phase + t * 0.085) % 1
        const sway = Math.sin(p * Math.PI * 2 + t * 0.7) * 0.45
        const x = -7.2 + p * 14.4 + sway
        const y = 4.6 - p * 9.2 - sway * 0.35
        const z = -5.5 + p * 8.0
        const s = 0.75 + p * 0.75

        c.flickAngle += c.flickVel
        c.flickVel *= 0.92
        c.flickAngle *= 0.94
        c.pulseBoost *= 0.93

        const ripple = Math.sin(t * 2.1 - p * 4.2) * 0.48
        c.mesh.position.set(x, y, z)
        c.mesh.scale.setScalar(s)
        c.mesh.rotation.set(
          0.35 + ripple * 0.55 - c.pulseBoost * 0.8,
          1.15 + ripple + c.flickAngle - c.pulseBoost * 1.1,
          0.21
        )
      })

      renderer.render(scene, camera)
    }

    rafId = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onClick)
      window.removeEventListener('resize', onResize)
      coinGeo.dispose()
      glassMat.dispose()
      envTex.dispose()
      pmrem.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [])

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 0,
      }}
    />
  )
}
