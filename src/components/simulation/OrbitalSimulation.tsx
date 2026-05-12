"use client"

import { Canvas, useFrame } from "@react-three/fiber"
import { Stars, OrbitControls, PerspectiveCamera, Sphere, Trail } from "@react-three/drei"
import { Physics, RigidBody } from "@react-three/rapier"
import { Suspense, useRef, useEffect } from "react"
import * as THREE from "three"
import { EffectComposer, Bloom, ChromaticAberration, Noise, Vignette, ToneMapping } from "@react-three/postprocessing"
import { sharedState } from "@/lib/yjs"

function Earth() {
  const earthRef = useRef<THREE.Mesh>(null)
  const cloudsRef = useRef<THREE.Mesh>(null)

  useFrame((_state, delta) => {
    if (earthRef.current) earthRef.current.rotation.y += delta * 0.05
    if (cloudsRef.current) cloudsRef.current.rotation.y += delta * 0.07
  })

  return (
    <RigidBody type="fixed" colliders="ball" name="earth">
      <Sphere ref={earthRef} args={[5, 64, 64]}>
        <meshStandardMaterial
          color="#1a2b4c"
          emissive="#050a14"
          roughness={0.7}
          metalness={0.2}
        />
      </Sphere>
      <Sphere ref={cloudsRef} args={[5.05, 64, 64]}>
        <meshStandardMaterial
          color="#ffffff"
          transparent
          opacity={0.2}
          depthWrite={false}
        />
      </Sphere>
      <Sphere args={[5.3, 64, 64]}>
        <meshBasicMaterial
          color="#4287f5"
          transparent
          opacity={0.05}
          side={THREE.BackSide}
        />
      </Sphere>
    </RigidBody>
  )
}

function Satellite() {
  const satelliteRef = useRef<any>(null)

  useEffect(() => {
    const handleSync = () => {
      const command = sharedState.get('command') as any
      if (command && satelliteRef.current) {
        if (command.type === 'SET_VELOCITY') {
          satelliteRef.current.setLinearVelocity(command.value, true)
        }
        if (command.type === 'SET_POSITION') {
          satelliteRef.current.setTranslation(command.value, true)
        }
        sharedState.delete('command')
      }
    }
    sharedState.observe(handleSync)
    return () => sharedState.unobserve(handleSync)
  }, [])

  useFrame(() => {
    if (satelliteRef.current) {
      const position = satelliteRef.current.translation()
      const velocity = satelliteRef.current.linvel()
      const distSq = position.x ** 2 + position.y ** 2 + position.z ** 2
      const dist = Math.sqrt(distSq)

      const GM = 500
      const forceMagnitude = GM / distSq

      const force = {
        x: (-position.x / dist) * forceMagnitude,
        y: (-position.y / dist) * forceMagnitude,
        z: (-position.z / dist) * forceMagnitude
      }

      satelliteRef.current.applyImpulse(force, true)

      const speed = Math.sqrt(velocity.x ** 2 + velocity.y ** 2 + velocity.z ** 2)
      const altitude = dist - 5

      sharedState.set('telemetry', {
        velocity: speed.toFixed(2),
        altitude: altitude.toFixed(2),
        eccentricity: "0.0004"
      })
    }
  })

  return (
    <RigidBody
      ref={satelliteRef}
      position={[12, 0, 0]}
      linearVelocity={[0, 0, 6.5]}
      colliders="cuboid"
      linearDamping={0}
      angularDamping={0}
    >
      <mesh>
        <boxGeometry args={[0.4, 0.15, 0.2]} />
        <meshStandardMaterial color="#00ffff" emissive="#00ffff" emissiveIntensity={4} metalness={1} roughness={0} />
      </mesh>
      <mesh position={[0, 0, 0.35]}>
        <boxGeometry args={[0.2, 0.02, 0.5]} />
        <meshStandardMaterial color="#222" metalness={0.8} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0, -0.35]}>
        <boxGeometry args={[0.2, 0.02, 0.5]} />
        <meshStandardMaterial color="#222" metalness={0.8} roughness={0.2} />
      </mesh>
      <Trail width={1.5} length={20} color={new THREE.Color("#00ffff")} attenuation={(t) => t * t} />
    </RigidBody>
  )
}

export default function OrbitalSimulation() {
  return (
    <div className="w-full h-full bg-[#020202]">
      <Canvas shadows gl={{ antialias: false, stencil: false, depth: true }}>
        <Suspense fallback={null}>
          <PerspectiveCamera makeDefault position={[15, 15, 15]} fov={45} />
          <OrbitControls makeDefault enablePan={false} minDistance={8} maxDistance={50} />
          <color attach="background" args={["#000000"]} />
          <Stars radius={100} depth={50} count={7000} factor={4} saturation={0} fade speed={0.5} />
          <ambientLight intensity={0.1} />
          <directionalLight position={[10, 10, 5]} intensity={2} color="#ffffff" />
          <pointLight position={[-10, -10, -10]} intensity={0.5} color="#4287f5" />
          <Physics gravity={[0, 0, 0]}>
            <Earth />
            <Satellite />
          </Physics>
          <EffectComposer>
            <Bloom intensity={1.0} luminanceThreshold={0.8} luminanceSmoothing={0.1} mipmapBlur />
            <ToneMapping />
            <ChromaticAberration offset={new THREE.Vector2(0.0015, 0.0015)} />
            <Noise opacity={0.03} />
            <Vignette eskil={false} offset={0.1} darkness={1.1} />
          </EffectComposer>
        </Suspense>
      </Canvas>
    </div>
  )
}
