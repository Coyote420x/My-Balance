---
name: barba-js
description: >-
  Use this skill when the user asks to add seamless page transitions using
  Barba.js (`@barba/core`) on multi-page HTML/vanilla JS sites.
---

# Barba.js Page Transitions Skill

Barba.js (`@barba/core`) creates smooth SPA-like transitions between multi-page HTML documents without full page reloads.

## Installation

```bash
npm install @barba/core
```

## HTML Structure

Every page must share a `data-barba="wrapper"` outer container and swap only the `data-barba="container"`:

```html
<body data-barba="wrapper">
  <header>Persistent Navigation</header>
  <main data-barba="container" data-barba-namespace="home">
    <!-- Page-specific content -->
  </main>
</body>
```

## Core Rules

1. **Initialization:**
   ```javascript
   import barba from '@barba/core'
   import gsap from 'gsap'

   barba.init({
     transitions: [
       {
         name: 'fade-transition',
         leave(data) {
           return gsap.to(data.current.container, { opacity: 0, duration: 0.3 })
         },
         enter(data) {
           return gsap.from(data.next.container, { opacity: 0, duration: 0.3 })
         },
       },
     ],
   })
   ```
2. **Re-bind Scripts on `enter`:** Use `barba.hooks.after(() => { ... })` to re-initialize ScrollTrigger, Lenis, or event listeners for newly entered DOM nodes.
3. **Not for React SPAs:** Do not use Barba.js inside React/Vite SPAs that already manage routing via state or React Router; use it for multi-page static/SSR sites.

## Verification

- Verify `data-barba="wrapper"` and `data-barba="container"` exist on every target HTML page and run `npm run build`.
