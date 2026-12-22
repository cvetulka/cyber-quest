import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { STRINGS } from '../../src/state/startup.mjs'

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8')
const html = read('index.html')
const css = read('src/ui/loading.css')
const overlay = read('src/ui/LoadingOverlay.tsx')
const splashSrc = read('src/ui/splash.ts')

test('index.html: #cq-splash after #root and before the module entry', () => {
  const root = html.indexOf('<div id="root">')
  const sp = html.indexOf('<div id="cq-splash" data-state="boot">')
  const mod = html.indexOf('<script type="module"')
  assert.ok(root >= 0 && sp > root && mod > sp)
})

test('index.html: style has reduced-motion and display:none for handed/hidden', () => {
  assert.match(html, /prefers-reduced-motion: reduce/)
  assert.match(html, /#cq-splash\[hidden\][^}]*display: none/)
})

test('index.html: status node and script contract', () => {
  assert.match(html, /role="status" aria-live="polite">Зареждане…</)
  assert.match(html, /fail\('stalled'\)[\s\S]*?20000/)
  assert.match(html, /addEventListener\(\s*'error'[\s\S]*true,?\s*\)/)
  assert.match(html, /'SCRIPT'/)
  assert.match(html, /'LINK'/)
  assert.match(html, /location\.reload\(\)/)
  assert.doesNotMatch(html, /'IMG'/)
})

test('index.html: no link in the splash; strings verbatim', () => {
  const splash = html.slice(html.indexOf('<div id="cq-splash"'), html.indexOf('<script type="module"'))
  assert.doesNotMatch(splash, /<a[\s>]|href|worca\.dev/)
  for (const k of ['loading', 'errorTitle', 'errorFailed', 'retry']) assert.ok(splash.includes(STRINGS[k]), k)
})

test('loading.css: reduced motion covers burst and robot; reward rules never loop', () => {
  const rm = css.slice(css.lastIndexOf('@media (prefers-reduced-motion'))
  assert.match(rm, /\.cq-burst \{ display: none/)
  assert.match(css, /\.cq-robot \{ animation: none/)
  const reward = css.slice(css.indexOf('startup reward'))
  assert.doesNotMatch(reward, /infinite/)
})

test('LoadingOverlay.tsx: uses startup module, hands over in a layout effect, no links or focus stops', () => {
  assert.match(overlay, /from '\.\.\/state\/startup\.mjs'/)
  assert.match(overlay, /useLayoutEffect\(\(\) => handOverSplash\(\)/)
  assert.match(overlay, /role="status" aria-live="polite"/)
  assert.match(overlay, /STRINGS\.rewardTitle/)
  assert.match(overlay, /STRINGS\.credit/)
  assert.match(overlay, /<svg/)
  assert.doesNotMatch(overlay, /<a[\s>]|href|tabIndex|worca\.dev/)
})

test('App.tsx: Canvas inside LoadErrorBoundary, overlay outside', () => {
  const app = read('src/App.tsx')
  const open = app.indexOf('<LoadErrorBoundary>')
  const close = app.indexOf('</LoadErrorBoundary>')
  assert.ok(open >= 0 && close > open)
  const inner = app.slice(open, close)
  assert.ok(inner.includes('<Canvas') && inner.includes('</Canvas>'))
  assert.ok(!inner.includes('<LoadingOverlay'))
  assert.ok(app.indexOf('<LoadingOverlay') > close)
})

test('LoadErrorBoundary.tsx reports through loadingFailed', () => {
  const b = read('src/ui/LoadErrorBoundary.tsx')
  assert.match(b, /getDerivedStateFromError/)
  assert.match(b, /componentDidCatch[\s\S]*loadingFailed\(\)/)
})

test('main.tsx: onUncaughtError set; showcase/boot stays first import', () => {
  const m = read('src/main.tsx')
  assert.match(m, /onUncaughtError/)
  assert.ok(m.indexOf("./showcase/boot") < m.indexOf("from 'react'"))
})

test('splash DOM contract appears in index.html and splash.ts', () => {
  for (const t of ['cq-splash', 'cq-splash-retry', 'boot', 'handed', 'error']) {
    assert.ok(html.includes(t) && splashSrc.includes(t), t)
  }
})

test('splash: a timeout hands over, a real failure stays; overlay key guard is capture + stopPropagation', () => {
  assert.match(html, /fail\('stalled'\)/)
  assert.match(html, /fail\('failed'\)/)
  assert.match(splashSrc, /reason === 'stalled'/)
  const ov = read('src/ui/LoadingOverlay.tsx')
  assert.match(ov, /addEventListener\(t, h, true\)/)
  assert.match(ov, /'keyup'/)
  assert.match(ov, /e\.stopPropagation\(\)/)
  assert.doesNotMatch(ov, /stopImmediatePropagation/)
})
