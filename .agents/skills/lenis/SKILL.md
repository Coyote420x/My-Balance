---
name: lenis
description: >-
  Use this skill when the user asks to add smooth scrolling with Lenis
  in vanilla JS or React (`lenis/react`).
---

# Lenis Smooth Scroll Skill

Use the unified `lenis` package (not the deprecated `@studio-freight/lenis`) as the single scroll authority.

## Installation

```bash
npm install lenis
```

Import the stylesheet in your app entry:
```javascript
import 'lenis/dist/lenis.css'
```

## React Setup

```jsx
import { ReactLenis, useLenis } from 'lenis/react'

export function SmoothScrollProvider({ children }) {
  return (
    <ReactLenis root options={{ duration: 1.2, smoothWheel: true }}>
      {children}
    </ReactLenis>
  )
}
```

## Core Rules

1. **Single Scroll Authority:** Do not mix `scroll-behavior: smooth` in CSS with Lenis.
2. **Programmatic Scroll:** Use `const lenis = useLenis()` and `lenis?.scrollTo('#section')`.
3. **GSAP Integration:** Set `options={{ autoRaf: false }}` on `<ReactLenis>` when driving `lenis.raf(time * 1000)` inside `gsap.ticker`.

## Verification

- Run `npm run build` and verify scrolling behaves smoothly without jitter.
