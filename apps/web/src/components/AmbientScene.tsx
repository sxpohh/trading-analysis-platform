import { useEffect, useRef } from 'react'
import * as THREE from 'three'

const PARTICLE_COUNT = 96
const CONNECT_DIST = 1.35

/**
 * Subtle agent-network field — low contrast, never competes with content.
 */
export function AmbientScene() {
  const mountRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) return

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 50)
    camera.position.z = 6.5

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
    renderer.setSize(window.innerWidth, window.innerHeight)
    renderer.setClearColor(0x000000, 0)
    mount.appendChild(renderer.domElement)

    const geometry = new THREE.BufferGeometry()
    const positions = new Float32Array(PARTICLE_COUNT * 3)
    const velocities: THREE.Vector3[] = []

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 9
      positions[i * 3 + 1] = (Math.random() - 0.5) * 6
      positions[i * 3 + 2] = (Math.random() - 0.5) * 4
      velocities.push(
        new THREE.Vector3(
          (Math.random() - 0.5) * 0.0018,
          (Math.random() - 0.5) * 0.0014,
          (Math.random() - 0.5) * 0.0008,
        ),
      )
    }
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))

    const pointsMat = new THREE.PointsMaterial({
      color: 0xc4a574,
      size: 0.028,
      transparent: true,
      opacity: 0.35,
      sizeAttenuation: true,
    })
    const points = new THREE.Points(geometry, pointsMat)
    scene.add(points)

    const lineGeo = new THREE.BufferGeometry()
    const linePositions = new Float32Array(PARTICLE_COUNT * PARTICLE_COUNT * 6)
    lineGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3))
    const lineMat = new THREE.LineBasicMaterial({
      color: 0xc4a574,
      transparent: true,
      opacity: 0.06,
    })
    const lines = new THREE.LineSegments(lineGeo, lineMat)
    scene.add(lines)

    let pointerX = 0
    let pointerY = 0
    const onPointer = (e: PointerEvent) => {
      pointerX = (e.clientX / window.innerWidth - 0.5) * 0.35
      pointerY = (e.clientY / window.innerHeight - 0.5) * 0.25
    }
    window.addEventListener('pointermove', onPointer, { passive: true })

    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight
      camera.updateProjectionMatrix()
      renderer.setSize(window.innerWidth, window.innerHeight)
    }
    window.addEventListener('resize', onResize)

    let frame = 0
    let raf = 0
    const animate = () => {
      raf = requestAnimationFrame(animate)
      frame += 1

      const pos = geometry.attributes.position.array as Float32Array
      let lineIdx = 0
      const lineArr = lineGeo.attributes.position.array as Float32Array

      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const ix = i * 3
        pos[ix] += velocities[i].x
        pos[ix + 1] += velocities[i].y
        pos[ix + 2] += velocities[i].z

        for (let axis = 0; axis < 3; axis++) {
          const limit = axis === 0 ? 4.5 : axis === 1 ? 3 : 2
          const idx = ix + axis
          if (pos[idx] > limit || pos[idx] < -limit) {
            velocities[i].setComponent(axis, velocities[i].getComponent(axis) * -1)
          }
          if (pos[idx] > limit) pos[idx] = limit
          if (pos[idx] < -limit) pos[idx] = -limit
        }

        for (let j = i + 1; j < PARTICLE_COUNT; j++) {
          const jx = j * 3
          const dx = pos[ix] - pos[jx]
          const dy = pos[ix + 1] - pos[jx + 1]
          const dz = pos[ix + 2] - pos[jx + 2]
          const dist = Math.sqrt(dx * dx + dy * dy + dz * dz)
          if (dist < CONNECT_DIST) {
            lineArr[lineIdx++] = pos[ix]
            lineArr[lineIdx++] = pos[ix + 1]
            lineArr[lineIdx++] = pos[ix + 2]
            lineArr[lineIdx++] = pos[jx]
            lineArr[lineIdx++] = pos[jx + 1]
            lineArr[lineIdx++] = pos[jx + 2]
          }
        }
      }

      lineGeo.setDrawRange(0, lineIdx / 3)
      lineGeo.attributes.position.needsUpdate = true
      geometry.attributes.position.needsUpdate = true

      points.rotation.y = frame * 0.00012 + pointerX * 0.15
      points.rotation.x = pointerY * 0.12
      lines.rotation.copy(points.rotation)

      camera.position.x += (pointerX * 0.6 - camera.position.x) * 0.02
      camera.position.y += (-pointerY * 0.4 - camera.position.y) * 0.02
      camera.lookAt(0, 0, 0)

      renderer.render(scene, camera)
    }
    animate()

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('resize', onResize)
      geometry.dispose()
      lineGeo.dispose()
      pointsMat.dispose()
      lineMat.dispose()
      renderer.dispose()
      mount.removeChild(renderer.domElement)
    }
  }, [])

  return <div ref={mountRef} className="ambient-scene" aria-hidden="true" />
}
