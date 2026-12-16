import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { cached, useDisposable } from './props'
import { rbox, rng } from './geo'
import { radialGlow } from './glowTextures'
import { runtime } from './runtime'
import { shortestAngle } from './math'
import { GLITCH_POS } from '../data/finalLayout'
import { useProgress } from '../state/progress'

/**
 * "Глич": a cute-mischievous floating pixel creature (a ball of purple / magenta / cyan cubes) with cartoon eyes and a grin.
 * It flickers ("glitches") while wild and turns friendly (pastel, smile, cheeks, party hat) once stage 6 is completed.
 */

const WILD = ['#8a3ffc', '#ff3dcb', '#2fe6ff', '#5a22c8'].map((c) => new THREE.Color(c))
const FRIENDLY = ['#b9a2ff', '#ffa8dc', '#92f0ff', '#9a86ee'].map((c) => new THREE.Color(c))
const WHITE = new THREE.Color('#ffffff')
const GLOW_W = new THREE.Color('#a64bff')
const GLOW_F = new THREE.Color('#ff8fd0')
const INK = new THREE.Color('#1a0b33')
const SMILE = new THREE.Color('#8a1f55')
const CONFETTI = ['#ff7fb0', '#ffd23a', '#7be0ff', '#a98bff', '#8cf0a0'].map((c) => new THREE.Color(c).multiplyScalar(1.5))
const WILD_PIX = WILD.slice(0, 3).map((c) => c.clone().multiplyScalar(2))

const N_SURFACE = 36
const N_CORE = 10
const N_CUBES = N_SURFACE + N_CORE
const GROUP_PATTERN = [0, 0, 3, 1, 0, 2, 3, 0, 1, 3, 0, 2]
const ORBIT_N = 9
const GRIN_N = 9

interface CubeData {
  /** base xyz per cube */
  base: Float32Array
  size: Float32Array
  phase: Float32Array
  /** per group: indices of its cubes */
  groups: Int16Array[]
}

function buildCubes(): CubeData {
  const rand = rng(31337)
  const base = new Float32Array(N_CUBES * 3)
  const size = new Float32Array(N_CUBES)
  const phase = new Float32Array(N_CUBES)
  const group = new Int8Array(N_CUBES)
  const golden = Math.PI * (3 - Math.sqrt(5))
  for (let i = 0; i < N_SURFACE; i++) {
    const y = 1 - (i / (N_SURFACE - 1)) * 2
    const r = Math.sqrt(Math.max(0, 1 - y * y))
    const a = i * golden
    const rad = 0.86 + rand() * 0.14
    base[i * 3] = Math.cos(a) * r * rad
    base[i * 3 + 1] = y * rad
    base[i * 3 + 2] = Math.sin(a) * r * rad
    size[i] = 0.3 + rand() * 0.2
    group[i] = GROUP_PATTERN[i % GROUP_PATTERN.length]
    phase[i] = rand() * 6.28
  }
  for (let j = 0; j < N_CORE; j++) {
    const i = N_SURFACE + j
    base[i * 3] = (rand() - 0.5) * 0.8
    base[i * 3 + 1] = (rand() - 0.5) * 0.8
    base[i * 3 + 2] = (rand() - 0.5) * 0.8
    size[i] = 0.5
    group[i] = j % 2 ? 3 : 0
    phase[i] = rand() * 6.28
  }
  const groups = [0, 1, 2, 3].map((g) => {
    const idx: number[] = []
    for (let i = 0; i < N_CUBES; i++) if (group[i] === g) idx.push(i)
    return Int16Array.from(idx)
  })
  return { base, size, phase, groups }
}

interface OrbitData {
  r: Float32Array
  speed: Float32Array
  phase: Float32Array
  size: Float32Array
  eul: THREE.Euler[]
}

function buildOrbit(): OrbitData {
  const rand = rng(4242)
  const o: OrbitData = {
    r: new Float32Array(ORBIT_N),
    speed: new Float32Array(ORBIT_N),
    phase: new Float32Array(ORBIT_N),
    size: new Float32Array(ORBIT_N),
    eul: [],
  }
  for (let i = 0; i < ORBIT_N; i++) {
    o.r[i] = 1.55 + rand() * 0.55
    o.eul.push(new THREE.Euler((rand() - 0.5) * 1.2, 0, (rand() - 0.5) * 1.2))
    o.speed[i] = (0.5 + rand() * 0.6) * (i % 2 ? 1 : -1)
    o.phase[i] = rand() * 6.28
    o.size[i] = 0.1 + rand() * 0.07
  }
  return o
}

// per-cube mutable jitter state (module-level scratch; one Glitch exists at a time)
const OFF = new Float32Array(N_CUBES * 3)
const SJ = new Float32Array(N_CUBES).fill(1)
const DUMMY = new THREE.Object3D()
const TMP = new THREE.Color()

class GroupMats {
  readonly list = WILD.map(
    (c, i) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i === 2 ? 1.25 : 0.55, roughness: 0.4, metalness: 0.1 }),
  )
  dispose() {
    for (let i = 0; i < this.list.length; i++) this.list[i].dispose()
  }
}

export default function GlitchNpc() {
  const friendlyTarget = useProgress((s) => s.stagesCompleted.includes(6))
  const body = useRef<THREE.Group>(null)
  const m0 = useRef<THREE.InstancedMesh>(null)
  const m1 = useRef<THREE.InstancedMesh>(null)
  const m2 = useRef<THREE.InstancedMesh>(null)
  const m3 = useRef<THREE.InstancedMesh>(null)
  const orbit = useRef<THREE.InstancedMesh>(null)
  const eyeL = useRef<THREE.Group>(null)
  const eyeR = useRef<THREE.Group>(null)
  const pupL = useRef<THREE.Group>(null)
  const pupR = useRef<THREE.Group>(null)
  const browL = useRef<THREE.Mesh>(null)
  const browR = useRef<THREE.Mesh>(null)
  const grin = useRef<(THREE.Mesh | null)[]>([])
  const teeth = useRef<THREE.Group>(null)
  const cheeks = useRef<THREE.Group>(null)
  const hat = useRef<THREE.Group>(null)
  const floorGlow = useRef<THREE.MeshBasicMaterial>(null)

  const st = useRef({
    t: 0,
    fr: 0,
    yaw: 0,
    tick: 0,
    nextGlitch: 2.5,
    glitchEnd: 0,
    nextBlink: 3,
    blinkEnd: 0,
    orbitAng: 0,
    orbitSnap: 0,
    colorsFor: -1,
  })

  const cubes = cached('glitch:cubes', buildCubes)
  const orbitData = cached('glitch:orbit', buildOrbit)
  const cubeGeo = cached('glitch:cube', () => rbox(1, 1, 1, 0.12, 2))
  const glow = radialGlow()
  const gm = useDisposable(() => new GroupMats(), [])
  const mats = gm.list
  const grinM = useDisposable(() => new THREE.MeshStandardMaterial({ color: INK, roughness: 0.5 }), [])
  const cheekM = useDisposable(() => new THREE.MeshBasicMaterial({ color: '#ff7fb0', transparent: true, opacity: 0, toneMapped: false }), [])

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const s = st.current
    s.t += dt
    const t = s.t
    s.fr += ((friendlyTarget ? 1 : 0) - s.fr) * (1 - Math.exp(-1.6 * dt))
    const fr = s.fr
    const wild = 1 - fr

    if (t > s.nextGlitch && fr < 0.3) {
      s.glitchEnd = t + 0.12 + Math.random() * 0.14
      s.nextGlitch = t + 2.0 + Math.random() * 3.2
    }
    const glitching = t < s.glitchEnd && fr < 0.3
    s.tick += dt
    const ticked = s.tick > 0.09
    if (ticked) s.tick = 0

    const b = body.current
    if (b) {
      const target = Math.atan2(runtime.player.x - GLITCH_POS.x, runtime.player.z - GLITCH_POS.z)
      const dyaw = shortestAngle(s.yaw, target)
      s.yaw += dyaw * (1 - Math.exp(-2.2 * dt))
      b.rotation.y = s.yaw
      const hover = wild * (Math.sin(t * 1.8) * 0.17 + (ticked ? (Math.random() - 0.5) * 0.06 : 0)) + fr * Math.sin(t * 1.05) * 0.3
      b.position.y = GLITCH_POS.y + hover
      b.position.x = glitching ? (Math.random() - 0.5) * 0.3 : 0
      b.rotation.z = wild * Math.sin(t * 1.3) * 0.04 + fr * Math.sin(t * 1.05) * 0.1
      b.scale.set(glitching ? 1 + Math.random() * 0.2 : 1, glitching ? 0.85 + Math.random() * 0.1 : 1 + fr * Math.sin(t * 2.1) * 0.03, 1)

      const look = THREE.MathUtils.clamp(dyaw * 0.35, -0.1, 0.1) + Math.sin(t * 0.9) * 0.025
      const lookY = -0.05 + Math.sin(t * 0.7) * 0.02
      if (pupL.current) pupL.current.position.set(look, lookY, 0)
      if (pupR.current) pupR.current.position.set(look, lookY, 0)
      if (t > s.nextBlink) {
        s.blinkEnd = t + 0.14
        s.nextBlink = t + 2.4 + Math.random() * 3
      }
      const blink = t < s.blinkEnd ? 0.12 : 1
      const eL = eyeL.current
      const eR = eyeR.current
      if (eL) eL.scale.y = THREE.MathUtils.lerp(eL.scale.y, blink, 0.6)
      if (eR) eR.scale.y = THREE.MathUtils.lerp(eR.scale.y, blink, 0.6)
    }

    if (ticked) {
      for (let i = 0; i < N_CUBES; i++) {
        const j = Math.random() < 0.3 && wild > 0.5
        OFF[i * 3] = j ? (Math.random() - 0.5) * 0.3 : 0
        OFF[i * 3 + 1] = j ? (Math.random() - 0.5) * 0.3 : 0
        OFF[i * 3 + 2] = j ? (Math.random() - 0.5) * 0.3 : 0
        SJ[i] = 1 + (Math.random() - 0.5) * 0.34
      }
    }
    const sliceY = Math.sin(t * 9) * 0.8
    for (let gi = 0; gi < 4; gi++) {
      const mesh = gi === 0 ? m0.current : gi === 1 ? m1.current : gi === 2 ? m2.current : m3.current
      if (!mesh) continue
      const list = cubes.groups[gi]
      for (let k = 0; k < list.length; k++) {
        const c = list[k]
        const bx = cubes.base[c * 3]
        const by = cubes.base[c * 3 + 1]
        const bz = cubes.base[c * 3 + 2]
        const ph = cubes.phase[c]
        const wob = 1 + fr * 0.035 * Math.sin(t * 1.6 + ph)
        const sx = glitching && Math.abs(by - sliceY) < 0.28 ? 0.5 * Math.sign(Math.sin(ph)) : 0
        DUMMY.position.set(bx * wob + OFF[c * 3] * wild + sx, by * wob + OFF[c * 3 + 1] * wild + fr * Math.sin(t * 1.9 + ph) * 0.02, bz * wob + OFF[c * 3 + 2] * wild)
        DUMMY.rotation.set(0, 0, 0)
        DUMMY.scale.setScalar(cubes.size[c] * (wild * SJ[c] + fr))
        DUMMY.updateMatrix()
        mesh.setMatrixAt(k, DUMMY.matrix)
      }
      mesh.instanceMatrix.needsUpdate = true
    }

    const flash = glitching ? (Math.sin(t * 90) > 0 ? 1 : 0.35) : 0
    for (let i = 0; i < 4; i++) {
      const m = mats[i]
      m.color.copy(WILD[i]).lerp(FRIENDLY[i], fr)
      m.emissive.copy(m.color).lerp(WHITE, flash * 0.7)
      m.emissiveIntensity = THREE.MathUtils.lerp(i === 2 ? 1.25 : 0.55, 0.3, fr) + flash * 1.4
    }

    const bl = browL.current
    if (bl) {
      bl.rotation.z = THREE.MathUtils.lerp(-0.38, 0.16, fr)
      bl.position.y = 0.66 + fr * 0.1
    }
    const br = browR.current
    if (br) br.rotation.z = THREE.MathUtils.lerp(0.18 + Math.sin(t * 2.6) * 0.04, -0.16, fr)
    for (let i = 0; i < GRIN_N; i++) {
      const m = grin.current[i]
      if (!m) continue
      const u = (i / (GRIN_N - 1)) * 2 - 1
      const x = u * (0.5 + fr * 0.08)
      const y = THREE.MathUtils.lerp(-0.36 + 0.2 * u * u + 0.07 * u, -0.28 + 0.3 * u * u, fr)
      const z = Math.sqrt(Math.max(0.1, 1.44 - x * x - y * y))
      m.position.set(x, y, z - 0.02)
      m.scale.setScalar(0.1 + fr * 0.035)
      m.rotation.set(-Math.atan2(y, Math.hypot(x, z)), Math.atan2(x, z), 0)
    }
    grinM.color.copy(INK).lerp(SMILE, fr)
    if (teeth.current) teeth.current.position.y = THREE.MathUtils.lerp(-0.3, -0.2, fr)
    const ch = cheeks.current
    if (ch) ch.visible = fr > 0.01
    cheekM.opacity = 0.75 * fr
    const h = hat.current
    if (h) {
      h.visible = fr > 0.01
      h.scale.setScalar(fr * (1 + Math.sin(Math.min(1, fr) * 9) * 0.06 * (1 - fr)))
      h.rotation.z = -0.28 + Math.sin(t * 1.05) * 0.06
    }
    if (floorGlow.current) {
      floorGlow.current.color.copy(GLOW_W).lerp(GLOW_F, fr).multiplyScalar(1.4)
      floorGlow.current.opacity = 0.42 + Math.sin(t * 2) * 0.05
    }

    const o = orbit.current
    if (o) {
      s.orbitAng += dt
      if (ticked) s.orbitSnap = s.orbitAng
      const want = friendlyTarget ? 1 : 0
      if (s.colorsFor !== want) {
        s.colorsFor = want
        for (let i = 0; i < ORBIT_N; i++) o.setColorAt(i, want ? TMP.copy(CONFETTI[i % CONFETTI.length]) : TMP.copy(WILD_PIX[i % 3]))
        if (o.instanceColor) o.instanceColor.needsUpdate = true
      }
      const base = THREE.MathUtils.lerp(s.orbitSnap, s.orbitAng, fr)
      for (let i = 0; i < ORBIT_N; i++) {
        const ang = orbitData.phase[i] + base * orbitData.speed[i]
        DUMMY.position.set(Math.cos(ang) * orbitData.r[i], Math.sin(ang * 1.3) * 0.5, Math.sin(ang) * orbitData.r[i])
        DUMMY.position.applyEuler(orbitData.eul[i])
        DUMMY.rotation.set(ang, ang * 0.7, 0)
        DUMMY.scale.setScalar(orbitData.size[i] * (glitching ? 1.6 : 1))
        DUMMY.updateMatrix()
        o.setMatrixAt(i, DUMMY.matrix)
      }
      o.instanceMatrix.needsUpdate = true
    }
  })

  const meshRefs = [m0, m1, m2, m3]
  return (
    <group position={[GLITCH_POS.x, 0, GLITCH_POS.z]}>
      <mesh position={[0, 0.26, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[7.5, 7.5]} />
        <meshBasicMaterial ref={floorGlow} map={glow} color="#a64bff" transparent opacity={0.45} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      <group ref={body} position={[0, GLITCH_POS.y, 0]}>
        {meshRefs.map((r, gi) => (
          <instancedMesh key={gi} ref={r} args={[cubeGeo, mats[gi], cubes.groups[gi].length]} castShadow frustumCulled={false} />
        ))}
        <instancedMesh ref={orbit} args={[cubeGeo, undefined, ORBIT_N]} frustumCulled={false}>
          <meshBasicMaterial toneMapped={false} />
        </instancedMesh>

        <group ref={eyeL} position={[-0.4, 0.2, 0.9]}>
          <mesh scale={[1, 1.12, 0.78]} castShadow>
            <sphereGeometry args={[0.36, 24, 18]} />
            <meshStandardMaterial color="#ffffff" roughness={0.25} emissive="#ffffff" emissiveIntensity={0.25} />
          </mesh>
          <group ref={pupL} position={[0, -0.05, 0]}>
            <mesh position={[0, 0, 0.2]} scale={[1, 1.08, 0.6]}>
              <sphereGeometry args={[0.19, 20, 14]} />
              <meshStandardMaterial color="#120826" roughness={0.2} />
            </mesh>
            <mesh position={[0.06, 0.07, 0.32]}>
              <sphereGeometry args={[0.055, 10, 8]} />
              <meshBasicMaterial color="#ffffff" toneMapped={false} />
            </mesh>
          </group>
        </group>
        <group ref={eyeR} position={[0.4, 0.2, 0.9]}>
          <mesh scale={[1, 1.12, 0.78]} castShadow>
            <sphereGeometry args={[0.36, 24, 18]} />
            <meshStandardMaterial color="#ffffff" roughness={0.25} emissive="#ffffff" emissiveIntensity={0.25} />
          </mesh>
          <group ref={pupR} position={[0, -0.05, 0]}>
            <mesh position={[0, 0, 0.2]} scale={[1, 1.08, 0.6]}>
              <sphereGeometry args={[0.19, 20, 14]} />
              <meshStandardMaterial color="#120826" roughness={0.2} />
            </mesh>
            <mesh position={[0.06, 0.07, 0.32]}>
              <sphereGeometry args={[0.055, 10, 8]} />
              <meshBasicMaterial color="#ffffff" toneMapped={false} />
            </mesh>
          </group>
        </group>
        <mesh ref={browL} position={[-0.4, 0.66, 0.98]}>
          <boxGeometry args={[0.46, 0.085, 0.1]} />
          <meshStandardMaterial color="#1a0b33" roughness={0.6} />
        </mesh>
        <mesh ref={browR} position={[0.4, 0.78, 0.98]}>
          <boxGeometry args={[0.46, 0.085, 0.1]} />
          <meshStandardMaterial color="#1a0b33" roughness={0.6} />
        </mesh>
        {Array.from({ length: GRIN_N }, (_, i) => (
          <mesh
            key={i}
            ref={(m) => {
              grin.current[i] = m
              if (m) m.rotation.order = 'YXZ'
            }}
          >
            <boxGeometry args={[1, 1, 1]} />
            <primitive object={grinM} attach="material" />
          </mesh>
        ))}
        <group ref={teeth} position={[0, -0.3, 1.1]}>
          {[-0.09, 0.09].map((x) => (
            <mesh key={x} position={[x, 0, 0]}>
              <boxGeometry args={[0.1, 0.1, 0.07]} />
              <meshStandardMaterial color="#ffffff" roughness={0.3} emissive="#ffffff" emissiveIntensity={0.3} />
            </mesh>
          ))}
        </group>
        <group ref={cheeks} visible={false}>
          {[-1, 1].map((sd) => (
            <mesh key={sd} position={[sd * 0.68, -0.06, 0.88]} rotation={[0, sd * 0.6, 0]}>
              <circleGeometry args={[0.15, 16]} />
              <primitive object={cheekM} attach="material" />
            </mesh>
          ))}
        </group>
        <group ref={hat} position={[0.12, 1.05, 0]} visible={false}>
          <mesh position={[0, 0.15, 0]}>
            <cylinderGeometry args={[0.28, 0.44, 0.3, 16]} />
            <meshStandardMaterial color="#ff5fa8" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.45, 0]}>
            <cylinderGeometry args={[0.14, 0.28, 0.3, 16]} />
            <meshStandardMaterial color="#ffd23a" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.75, 0]}>
            <cylinderGeometry args={[0.02, 0.14, 0.3, 16]} />
            <meshStandardMaterial color="#38d9ff" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.93, 0]}>
            <sphereGeometry args={[0.1, 12, 10]} />
            <meshStandardMaterial color="#ffe27a" emissive="#ffb81f" emissiveIntensity={0.8} />
          </mesh>
        </group>
      </group>
    </group>
  )
}
