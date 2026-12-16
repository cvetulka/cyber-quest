import { Suspense, useEffect } from 'react'
import { Canvas } from '@react-three/fiber'
import { NoToneMapping } from 'three'
import { SCENES, SCENE_DEFS } from './scenes/registry'
import { preloadAfter } from './scenes/preload'
import { MaterialsProvider } from './game/materials'
import { AdaptiveQuality, Lighting, PostFx, ShaderWarmup } from './game/SceneKit'
import { LoadingFlag, useLoading } from './state/loading'
import { useUI } from './state/ui'

// start fetching the first scene's code right away (in parallel with the vendor chunks and textures)
void SCENE_DEFS[useUI.getState().scene].load()

export default function App() {
  const scene = useUI((s) => s.scene)
  const sceneNonce = useUI((s) => s.sceneNonce)
  const ready = useLoading((s) => s.started && s.pending === 0)
  // once the current scene is on screen, warm up the next likely scene
  useEffect(() => {
    if (ready) preloadAfter(scene)
  }, [ready, scene])
  // safety: never leave the loading state un-started if no Suspense fallback ever appeared
  useEffect(() => {
    const t = setTimeout(() => useLoading.setState({ started: true }), 10_000)
    return () => clearTimeout(t)
  }, [])
  const Scene = SCENES[scene]
  return (
    <div className="fixed inset-0">
      <Canvas
        shadows="percentage"
        dpr={[1, 1.75]}
        camera={{ fov: 52, near: 0.3, far: 600, position: [0, 2.5, 5.6] }}
        gl={{ antialias: false, toneMapping: NoToneMapping, powerPreference: 'high-performance' }}
      >
        <AdaptiveQuality />
        <Suspense fallback={<LoadingFlag />}>
          <MaterialsProvider>
            <Lighting />
            <Suspense fallback={<LoadingFlag />}>
              <Scene key={`${scene}:${sceneNonce}`} />
              <ShaderWarmup key={`${scene}:${sceneNonce}`} />
            </Suspense>
            <PostFx />
          </MaterialsProvider>
        </Suspense>
      </Canvas>
      {/* later plans add Hud, StartScreen, LoadingOverlay here and `useEffect(() => initAudio(), [])` above */}
    </div>
  )
}
