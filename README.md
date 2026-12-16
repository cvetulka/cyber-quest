# Cyber Quest

A 3D browser adventure that teaches kids internet safety through 19 missions.

Requires Node 20+.

## Run

```
npm install
npm run dev       # http://localhost:5173
npm run build
npm run preview
```

## Controls

- Move: WASD or arrow keys
- Look/orbit: drag (no pointer lock, by design)
- Interact: E
- Touch: on-screen joystick

## Dev shortcuts (dev builds only)

- Shift+1..9 jump to missions 1-9, Shift+0 to mission 10
- Alt+1..9 jump to missions 11-19
- Console handle: `window.__cq`

## Assets

- `npm run assets:fetch` downloads raw sources into `assets_raw/` (gitignored)
- `npm run assets:build` writes optimized `.glb` models into `public/assets/models/`
- `npm run assets:optimize` optimizes textures

Optimized assets are committed, so these scripts are only needed to regenerate them.

## Docs

- [REFINE_SPEC.md](REFINE_SPEC.md)
- [SHOWCASE.md](SHOWCASE.md)
- [ASSET_CREDITS.md](ASSET_CREDITS.md)
- [docs/spec/](docs/spec/)

There are no automated tests, by design.
