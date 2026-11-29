---
name: gsap
description: >-
  Use this skill when the user asks to add GSAP animations, timelines,
  ScrollTrigger effects, or React useGSAP() integrations.
---

# GSAP Animation Skill

Use GSAP for timeline-based choreographies, scroll-driven animations (`ScrollTrigger`), and GPU-accelerated UI transitions.

## Installation

```bash
npm install gsap @gsap/react
```

## Core Rules

1. **React Cleanup:** Always use `useGSAP()` from `@gsap/react` (or `gsap.context()` inside `useEffect` with `ctx.revert()`) to prevent memory leaks and StrictMode double-runs.
2. **Register Plugins Once:**
   ```javascript
   import gsap from 'gsap'
   import { ScrollTrigger } from 'gsap/ScrollTrigger'
   import { useGSAP } from '@gsap/react'

   gsap.registerPlugin(ScrollTrigger, useGSAP)
   ```
3. **Performance:** Animate `transform` (`x`, `y`, `scale`, `rotation`) and `opacity` / `autoAlpha` instead of layout properties (`top`, `left`, `width`, `height`).
4. **Lenis Sync:** When paired with Lenis, bind `lenis.on('scroll', ScrollTrigger.update)` and drive Lenis from `gsap.ticker.add((time) => lenis.raf(time * 1000))` with `gsap.ticker.lagSmoothing(0)`.

## Verification

- Run `npm run build` to verify imports and bundling succeed cleanly.
