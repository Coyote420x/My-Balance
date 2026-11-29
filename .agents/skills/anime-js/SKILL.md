---
name: anime-js
description: >-
  Use this skill when the user asks to create lightweight UI micro-interactions,
  SVG path animations, staggered text reveals, or timelines with Anime.js v4.
---

# Anime.js v4 Skill

Anime.js v4 uses modular ES named imports (`animate`, `createTimeline`, `stagger`) rather than the legacy v3 global `anime()` function.

## Installation

```bash
npm install animejs
```

## v4 API Pattern

```javascript
import { animate, createTimeline, stagger } from 'animejs'

animate('.card', {
  y: [20, 0],
  opacity: [0, 1],
  duration: 600,
  delay: stagger(80),
  ease: 'outQuint',
})
```

## Core Rules

1. **Use v4 Named Imports:** Always import `{ animate, createTimeline, stagger }` from `'animejs'` (or subpath `'animejs/animation'`, `'animejs/timeline'`). Never call legacy `anime({ targets: ... })`.
2. **React Cleanup:** Store the returned animation/timeline instance inside `useEffect` and call `.revert()` or `.pause()` on unmount.
3. **SVG & Micro-interactions:** Ideal for button feedback, SVG stroke-dashoffset drawing, number counters, and staggered list entrances.

## Verification

- Run `npm run build` to verify tree-shakeable ES imports compile without errors.
