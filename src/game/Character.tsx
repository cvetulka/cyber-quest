import { useRef, type MutableRefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { DEFAULT_COLORS, type Gender, type HeroColors } from '../state/profile'

export interface CharacterRig {
  body: MutableRefObject<THREE.Group | null>
  legL: MutableRefObject<THREE.Group | null>
  legR: MutableRefObject<THREE.Group | null>
  armL: MutableRefObject<THREE.Group | null>
  armR: MutableRefObject<THREE.Group | null>
  walkT: MutableRefObject<number>
  walkAmt: MutableRefObject<number>
}

export function useCharacterRig(): CharacterRig {
  const body = useRef<THREE.Group | null>(null)
  const legL = useRef<THREE.Group | null>(null)
  const legR = useRef<THREE.Group | null>(null)
  const armL = useRef<THREE.Group | null>(null)
  const armR = useRef<THREE.Group | null>(null)
  const walkT = useRef(0)
  const walkAmt = useRef(0)
  return { body, legL, legR, armL, armR, walkT, walkAmt }
}

// STUB: capsule kid. The Lobby/HUD/characters plan replaces the body, keeping these exports.
export default function Character({
  gender,
  animate = false,
  rotate = animate,
  rig,
  colors,
}: {
  gender: Gender
  animate?: boolean
  rotate?: boolean
  rig?: CharacterRig
  colors?: HeroColors
}) {
  const own = useCharacterRig()
  const r = rig ?? own
  const c = colors ?? DEFAULT_COLORS[gender]
  const root = useRef<THREE.Group>(null)

  useFrame((_, rawDt) => {
    if (!animate) return
    const dt = Math.min(rawDt, 0.05)
    if (rotate && root.current) root.current.rotation.y += dt * 0.7
    r.walkT.current += dt * 3.2
    r.walkAmt.current = 0.45
    const swing = Math.sin(r.walkT.current) * 0.7 * 0.45
    if (r.legL.current) r.legL.current.rotation.x = swing
    if (r.legR.current) r.legR.current.rotation.x = -swing
    if (r.armL.current) r.armL.current.rotation.x = -swing * 0.9
    if (r.armR.current) r.armR.current.rotation.x = swing * 0.9
    if (r.body.current) r.body.current.position.y = Math.abs(Math.sin(r.walkT.current)) * 0.03
  })

  return (
    <group ref={root}>
      <group ref={r.body}>
        <mesh position={[0, 0.75, 0]}>
          <capsuleGeometry args={[0.25, 0.9, 6, 12]} />
          <meshStandardMaterial color={c.hoodie} />
        </mesh>
        <mesh position={[0, 1.25, 0]}>
          <sphereGeometry args={[0.18, 12, 10]} />
          <meshStandardMaterial color={c.skin} />
        </mesh>
        <group ref={r.legL} position={[-0.1, 0.58, 0]}>
          <mesh position={[0, -0.28, 0]}>
            <boxGeometry args={[0.14, 0.56, 0.16]} />
            <meshStandardMaterial color={c.shoes} />
          </mesh>
        </group>
        <group ref={r.legR} position={[0.1, 0.58, 0]}>
          <mesh position={[0, -0.28, 0]}>
            <boxGeometry args={[0.14, 0.56, 0.16]} />
            <meshStandardMaterial color={c.shoes} />
          </mesh>
        </group>
        <group ref={r.armL} position={[-0.255, 0.95, 0]}>
          <mesh position={[0, -0.22, 0]}>
            <boxGeometry args={[0.1, 0.44, 0.1]} />
            <meshStandardMaterial color={c.hoodie} />
          </mesh>
        </group>
        <group ref={r.armR} position={[0.255, 0.95, 0]}>
          <mesh position={[0, -0.22, 0]}>
            <boxGeometry args={[0.1, 0.44, 0.1]} />
            <meshStandardMaterial color={c.hoodie} />
          </mesh>
        </group>
      </group>
    </group>
  )
}
