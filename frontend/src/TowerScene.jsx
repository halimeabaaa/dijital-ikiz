import React, { useRef, useEffect, useState, useMemo } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { useGLTF, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { ZONE_NAMES, RISK_COLORS, MODEL_URL } from './constants'

// —— Fırtına: büyük, hızlı dalgalar; kıyıya vuruyor, uzakta kalmıyor ——
const STORM_WAVE_VERTEX = `
  uniform float uTime;
  uniform float uAmplitude;
  uniform float uInnerRadius;
  varying float vHeight;
  varying float vDist;
  void main() {
    vec3 pos = position;
    float dist = length(pos.xz);
    vDist = (dist - uInnerRadius) / (14.0 - uInnerRadius);
    float t = uTime * 4.0;
    float wave1 = sin(pos.x * 0.7 + t) * cos(pos.z * 0.6 + t * 1.2);
    float wave2 = sin((pos.x + pos.z) * 0.5 + t * 1.5) * 0.8;
    float wave3 = cos(pos.z * 0.8 - t * 1.3) * sin(pos.x * 0.4 - t * 0.9);
    float h = (wave1 + wave2 + wave3) * uAmplitude;
    float shore = 1.0 - smoothstep(0.0, 0.28, vDist);
    h += shore * uAmplitude * 1.4;
    float roll = sin(dist * 0.5 - t * 2.0) * shore;
    h += roll * uAmplitude * 0.8;
    pos.y += h;
    vHeight = h;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`
const STORM_WAVE_FRAGMENT = `
  uniform vec3 uColorWater;
  uniform vec3 uColorFoam;
  varying float vHeight;
  varying float vDist;
  void main() {
    float foam = smoothstep(0.05, 0.4, vHeight);
    foam *= (1.0 - smoothstep(0.0, 0.35, vDist));
    vec3 col = mix(uColorWater, uColorFoam, foam * 0.85);
    gl_FragColor = vec4(col, 0.9);
  }
`

function StormWaves({ scenario }) {
  const meshRef = useRef()
  const isFirtina = scenario === 'firtina'
  const innerRadius = 2.0
  const outerRadius = 14

  const material = useMemo(() => {
    if (!isFirtina) return null
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uAmplitude: { value: 0.52 },
        uInnerRadius: { value: innerRadius },
        uColorWater: { value: new THREE.Color(0.45, 0.68, 0.82) },
        uColorFoam: { value: new THREE.Color(0.95, 0.98, 1.0) },
      },
      vertexShader: STORM_WAVE_VERTEX,
      fragmentShader: STORM_WAVE_FRAGMENT,
      transparent: true,
      side: THREE.DoubleSide,
    })
  }, [isFirtina])

  useFrame((state) => {
    if (material) material.uniforms.uTime.value = state.clock.elapsedTime
  })

  if (!isFirtina || !material) return null

  return (
    <mesh ref={meshRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.28, 0]}>
      <ringGeometry args={[innerRadius, outerRadius, 64, 32]} />
      <primitive object={material} attach="material" />
    </mesh>
  )
}

// —— Deprem: titreşim. Fırtına: rüzgârla hafif sallanma ——
function ShakeGroup({ scenario, children }) {
  const groupRef = useRef()
  const isDeprem = scenario === 'deprem'
  const isFirtina = scenario === 'firtina'

  useFrame((state) => {
    if (!groupRef.current) return
    const t = state.clock.elapsedTime
    if (isDeprem) {
      const shake = 0.015
      groupRef.current.position.x = (Math.sin(t * 30) + Math.sin(t * 63)) * shake
      groupRef.current.position.y = (Math.cos(t * 39)) * shake
      groupRef.current.position.z = (Math.cos(t * 51) + Math.sin(t * 75)) * shake
      groupRef.current.rotation.x = Math.sin(t * 24) * 0.008
      groupRef.current.rotation.z = Math.cos(t * 36) * 0.008
    } else if (isFirtina) {
      const sway = 0.012
      groupRef.current.rotation.z = Math.sin(t * 1.2) * sway
      groupRef.current.rotation.x = Math.sin(t * 0.9) * sway * 0.5
    } else {
      groupRef.current.position.set(0, 0, 0)
      groupRef.current.rotation.set(0, 0, 0)
    }
  })

  return <group ref={groupRef}>{children}</group>
}

// —— Turist akını: sadece kulenin girişinde yoğunluk (giriş = +Z yönü, kapı önü) ——
const CROWD_COUNT = 10
const CROWD_POSITIONS = [
  [0.3, 0.2, 1.35], [0.55, 0.2, 1.3], [0.75, 0.2, 1.2], [0.5, 0.2, 1.4],
  [0.1, 0.2, 1.38], [-0.2, 0.2, 1.35], [-0.45, 0.2, 1.28], [-0.6, 0.2, 1.15],
  [0, 0.2, 1.42], [-0.35, 0.2, 1.4],
]

function Crowd({ scenario, turistYogunluk }) {
  const groupRef = useRef()
  const show = scenario === 'turist_akini' || (turistYogunluk != null && turistYogunluk > 55)
  const count = show ? Math.min(CROWD_COUNT, 4 + Math.floor((turistYogunluk || 0) / 12)) : 0
  const targetScale = show ? 1 : 0
  const scaleRef = useRef(0)

  useFrame((_, delta) => {
    if (!groupRef.current) return
    scaleRef.current += (targetScale - scaleRef.current) * Math.min(1, delta * 4)
    groupRef.current.scale.setScalar(scaleRef.current)
  })

  if (count <= 0) return null

  return (
    <group ref={groupRef} position={[0, 0, 0]} scale={0}>
      {CROWD_POSITIONS.slice(0, count).map((pos, i) => (
        <group key={i} position={pos}>
          <mesh position={[0, 0.35, 0]}>
            <cylinderGeometry args={[0.08, 0.1, 0.35, 8]} />
            <meshStandardMaterial color={0x4a5568} />
          </mesh>
          <mesh position={[0, 0.7, 0]}>
            <sphereGeometry args={[0.12, 8, 6]} />
            <meshStandardMaterial color={0xf7fafc} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function TowerModel({ zones }) {
  const group = useRef()
  const { scene } = useGLTF(MODEL_URL)
  const [meshes, setMeshes] = useState([])

  useEffect(() => {
    const found = []
    scene.traverse((child) => {
      if (child.isMesh) {
        const name = child.name || child.parent?.name
        if (ZONE_NAMES.includes(name)) {
          child.material = child.material.clone()
          if (!child.material.color) child.material.color = new THREE.Color()
          found.push({ mesh: child, zoneName: name })
        }
      }
    })
    setMeshes(found)
  }, [scene])

  useEffect(() => {
    meshes.forEach(({ mesh, zoneName }) => {
      const risk = zones[zoneName] || 'normal'
      const hex = RISK_COLORS[risk] ?? RISK_COLORS.normal
      if (mesh.material.color) mesh.material.color.setHex(hex)
    })
  }, [zones, meshes])

  useFrame(() => {
    if (group.current) group.current.rotation.y += 0.002
  })

  return <primitive ref={group} object={scene} />
}

function FallbackTower({ zones }) {
  const group = useRef()
  const zoneColors = ZONE_NAMES.map((z) => RISK_COLORS[zones[z]] || RISK_COLORS.normal)

  useFrame(() => {
    if (group.current) group.current.rotation.y += 0.002
  })

  return (
    <group ref={group}>
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[1.2, 1.5, 2, 12]} />
        <meshStandardMaterial color={zoneColors[0]} />
      </mesh>
      <mesh position={[0, 2.5, 0]}>
        <cylinderGeometry args={[1, 1.2, 2, 12]} />
        <meshStandardMaterial color={zoneColors[1]} />
      </mesh>
      <mesh position={[0, 5, 0]}>
        <cylinderGeometry args={[1.2, 1, 1.5, 12]} />
        <meshStandardMaterial color={zoneColors[2]} />
      </mesh>
    </group>
  )
}

export function TowerScene({ zones, hasModel, scenario, now }) {
  const turistYogunluk = now?.turist_yogunluk ?? 0

  return (
    <Canvas
      camera={{ position: [8, 4, 8], fov: 45, near: 0.01, far: 2000 }}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
      dpr={[1, 2]}
    >
      <color attach="background" args={['#dce8ed']} />
      <OrbitControls
        enablePan
        enableZoom
        enableRotate
        minDistance={0.35}
        maxDistance={30}
        target={[0, 1.5, 0]}
      />
      <ambientLight intensity={scenario === 'firtina' ? 0.5 : 0.65} />
      <directionalLight position={[10, 10, 5]} intensity={scenario === 'firtina' ? 0.9 : 1.1} />
      <pointLight position={[-5, 5, 5]} intensity={0.5} />
      <StormWaves scenario={scenario} />
      <ShakeGroup scenario={scenario}>
        {hasModel ? (
          <TowerModel zones={zones} />
        ) : (
          <FallbackTower zones={zones} />
        )}
      </ShakeGroup>
      <Crowd scenario={scenario} turistYogunluk={turistYogunluk} />
    </Canvas>
  )
}
