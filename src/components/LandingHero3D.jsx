import { memo, useEffect, useRef } from 'react'
import * as THREE from 'three'

/**
 * Escena 3D WebGL interactiva para el Hero de la web de My Balance:
 * - Núcleo cristalino icosaédrico + anillos orbitales en esmeralda (#0EB57D) e índigo (#5B5CE6)
 * - Partículas espaciales flotantes con parallax reactivo al cursor
 * - Dispose completo en desmontaje y pixelRatio limitado a 2
 */
function LandingHero3D() {
  const hostRef = useRef(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return undefined

    let renderer
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      })
    } catch {
      return undefined
    }

    const isMobile = window.innerWidth < 768
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(host.clientWidth || 420, host.clientHeight || 420)
    renderer.setClearColor(0x000000, 0)
    host.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(
      42,
      (host.clientWidth || 420) / Math.max(1, host.clientHeight || 420),
      0.1,
      100
    )
    camera.position.set(0, 0.2, 6.2)

    const rootGroup = new THREE.Group()
    scene.add(rootGroup)

    // Iluminación estudio esmeralda + índigo
    const ambient = new THREE.AmbientLight(0xdbeafe, 0.75)
    scene.add(ambient)

    const emeraldLight = new THREE.PointLight(0x0eb57d, 4.2, 18)
    emeraldLight.position.set(3.2, 2.4, 3.6)
    scene.add(emeraldLight)

    const indigoLight = new THREE.PointLight(0x5b5ce6, 3.8, 18)
    indigoLight.position.set(-3.4, -1.8, 3.0)
    scene.add(indigoLight)

    const rimLight = new THREE.DirectionalLight(0xffffff, 1.1)
    rimLight.position.set(0, 4, -3)
    scene.add(rimLight)

    // Geometrías para dispose limpio
    const geometries = []
    const materials = []

    // Núcleo geométrico central (equilibrio financiero)
    const coreGeo = new THREE.IcosahedronGeometry(1.18, 1)
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: 0x0b1726,
      emissive: 0x064e3b,
      emissiveIntensity: 0.45,
      metalness: 0.78,
      roughness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.12,
      flatShading: true,
    })
    const coreMesh = new THREE.Mesh(coreGeo, coreMat)
    rootGroup.add(coreMesh)
    geometries.push(coreGeo)
    materials.push(coreMat)

    // Malla wireframe luminosa alrededor del núcleo
    const wireGeo = new THREE.IcosahedronGeometry(1.24, 1)
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x0eb57d,
      wireframe: true,
      transparent: true,
      opacity: 0.34,
    })
    const wireMesh = new THREE.Mesh(wireGeo, wireMat)
    rootGroup.add(wireMesh)
    geometries.push(wireGeo)
    materials.push(wireMat)

    // Dos anillos orbitales inclinados
    const ringGeo1 = new THREE.TorusGeometry(1.88, 0.022, 16, 96)
    const ringMat1 = new THREE.MeshStandardMaterial({
      color: 0x0eb57d,
      emissive: 0x0eb57d,
      emissiveIntensity: 0.65,
      metalness: 0.85,
      roughness: 0.2,
    })
    const ring1 = new THREE.Mesh(ringGeo1, ringMat1)
    ring1.rotation.set(Math.PI * 0.38, Math.PI * 0.12, 0)
    rootGroup.add(ring1)
    geometries.push(ringGeo1)
    materials.push(ringMat1)

    const ringGeo2 = new THREE.TorusGeometry(2.26, 0.016, 16, 96)
    const ringMat2 = new THREE.MeshStandardMaterial({
      color: 0x818cf8,
      emissive: 0x5b5ce6,
      emissiveIntensity: 0.55,
      metalness: 0.85,
      roughness: 0.25,
    })
    const ring2 = new THREE.Mesh(ringGeo2, ringMat2)
    ring2.rotation.set(-Math.PI * 0.32, Math.PI * 0.26, 0)
    rootGroup.add(ring2)
    geometries.push(ringGeo2)
    materials.push(ringMat2)

    // 3 nodos satélites representando las 3 Cajas (Inversión, Mano de Obra, Ganancia)
    const nodeGeo = new THREE.OctahedronGeometry(0.16, 0)
    geometries.push(nodeGeo)
    const nodeColors = [0x6366f1, 0xf59e0b, 0x0eb57d]
    const nodes = nodeColors.map((hex, i) => {
      const m = new THREE.MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: 0.6,
        metalness: 0.6,
        roughness: 0.2,
      })
      materials.push(m)
      const mesh = new THREE.Mesh(nodeGeo, m)
      mesh.userData = { angle: (i * Math.PI * 2) / 3, radius: 1.88 + i * 0.22, speed: 0.55 + i * 0.12 }
      rootGroup.add(mesh)
      return mesh
    })

    // Partículas espaciales
    const particleCount = isMobile ? 55 : 130
    const positions = new Float32Array(particleCount * 3)
    for (let i = 0; i < particleCount; i++) {
      const r = 2.6 + Math.random() * 2.8
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta)
      positions[i * 3 + 2] = r * Math.cos(phi)
    }
    const ptsGeo = new THREE.BufferGeometry()
    ptsGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    const ptsMat = new THREE.PointsMaterial({
      color: 0xa7f3d0,
      size: isMobile ? 0.045 : 0.038,
      transparent: true,
      opacity: 0.72,
    })
    const particles = new THREE.Points(ptsGeo, ptsMat)
    rootGroup.add(particles)
    geometries.push(ptsGeo)
    materials.push(ptsMat)

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 }
    const onPointerMove = (e) => {
      const rect = host.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      pointer.tx = ((e.clientX - rect.left) / rect.width) * 2 - 1
      pointer.ty = -(((e.clientY - rect.top) / rect.height) * 2 - 1)
    }
    const onPointerLeave = () => {
      pointer.tx = 0
      pointer.ty = 0
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    host.addEventListener('pointerleave', onPointerLeave)

    const onResize = () => {
      if (!host) return
      const w = host.clientWidth || 420
      const h = host.clientHeight || 420
      camera.aspect = w / Math.max(1, h)
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    const ro = new ResizeObserver(onResize)
    ro.observe(host)

    let rafId = 0
    const clock = new THREE.Clock()
    const animateLoop = () => {
      rafId = requestAnimationFrame(animateLoop)
      const t = clock.getElapsedTime()

      pointer.x += (pointer.tx - pointer.x) * 0.06
      pointer.y += (pointer.ty - pointer.y) * 0.06

      coreMesh.rotation.y = t * 0.28 + pointer.x * 0.55
      coreMesh.rotation.x = t * 0.16 + pointer.y * 0.35
      wireMesh.rotation.y = -t * 0.18 + pointer.x * 0.45
      wireMesh.rotation.x = t * 0.12 + pointer.y * 0.25

      ring1.rotation.z = t * 0.22
      ring2.rotation.z = -t * 0.16

      nodes.forEach((n, idx) => {
        const a = n.userData.angle + t * n.userData.speed
        const r = n.userData.radius
        n.position.set(
          Math.cos(a) * r,
          Math.sin(a * 0.8 + idx) * 0.85,
          Math.sin(a) * r * 0.65
        )
        n.rotation.x = t * 1.1
        n.rotation.y = t * 0.9
      })

      particles.rotation.y = t * 0.05 + pointer.x * 0.15
      particles.rotation.x = pointer.y * 0.1

      rootGroup.position.y = Math.sin(t * 1.15) * 0.12
      renderer.render(scene, camera)
    }
    animateLoop()

    return () => {
      cancelAnimationFrame(rafId)
      ro.disconnect()
      window.removeEventListener('pointermove', onPointerMove)
      host.removeEventListener('pointerleave', onPointerLeave)
      geometries.forEach((g) => g.dispose())
      materials.forEach((m) => m.dispose())
      renderer.dispose()
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement)
      }
    }
  }, [])

  return (
    <div
      ref={hostRef}
      className="landing-hero-3d"
      aria-hidden="true"
    />
  )
}

export default memo(LandingHero3D)
