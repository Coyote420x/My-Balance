---
name: react-bits
description: >-
  Use this skill when the user asks to use or build React Bits animated UI
  components, text effects, interactive cards, or shader backgrounds.
---

# React Bits Skill

React Bits (`reactbits.dev`) provides modular, copy-paste and CLI-installable animated React components (text animations, interactive cards, backgrounds, and micro-interactions).

## Installation via CLI

React Bits components can be added via `jsrepo` or `shadcn` CLI, or implemented directly with their required peer dependencies:

```bash
npx jsrepo@latest add <category>/<component>
```

Common peer dependencies depending on the component:
- `gsap` (for SplitText, BlurText, ScrollReveal)
- `three` / `ogl` (for Aurora, Silk, Iridescence, Particles backgrounds)
- `framer-motion` / `motion` (for interactive cards and dock/nav animations)

## Core Rules

1. **Check Peer Dependencies:** Verify which engine (`gsap`, `three`, `ogl`, `motion`) the chosen React Bits component requires and install it first.
2. **Explicit Container Sizing:** Background/canvas components require a parent container with explicit `position: relative` and defined `width` / `height`.
3. **Mobile Performance:** Reduce particle counts or disable heavy WebGL shaders on small mobile viewports (`window.innerWidth < 768`).

## Verification

- Run `npm run build` to confirm all component imports and peer dependencies resolve.
