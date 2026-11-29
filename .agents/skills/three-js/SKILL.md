---
name: three-js
description: >-
  Use this skill when the user asks to build 3D WebGL scenes, interactive
  3D backgrounds, shaders, or React Three Fiber experiences with Three.js.
---

# Three.js Skill

Use Three.js (`three`) for 3D WebGL scenes, interactive product previews, and shader-driven backgrounds, or `@react-three/fiber` + `@react-three/drei` in React apps.

## Installation

Vanilla Three.js:
```bash
npm install three
```

React Three Fiber (for React 19):
```bash
npm install three @react-three/fiber @react-three/drei
```

## Core Rules

1. **Proper Disposal:** In `useEffect` cleanup, always cancel `requestAnimationFrame`, remove `resize` listeners, and dispose geometries, materials, and `renderer.dispose()` to avoid WebGL context leaks.
2. **Pixel Ratio Cap:** Clamp `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))` so mobile devices (iPhone/Android) stay smooth and cool.
3. **Responsive Canvas:** Keep background canvases `position: fixed; inset: 0; pointer-events: none; z-index: 0` behind UI content, and update `camera.aspect` + `renderer.setSize` on resize.
4. **Mobile Optimization:** Keep polygon counts, shadow maps, and post-processing lightweight on mobile viewports.

## Verification

- Run `npm run build` and verify no WebGL context warnings or memory leaks occur on route/tab changes.
