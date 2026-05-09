---
name: claude-ui-style
description: >
  Use when building or restyling a web UI, HTML artifact, landing page, dashboard, chat surface,
  or reusable component to look like Claude / Anthropic. Especially relevant for CSS, Tailwind,
  React, or Next.js frontend tasks where the user asks for "Claude-style UI",
  "Anthropic aesthetic", warm minimalist AI-product design, off-white surfaces, restrained
  terracotta accents, pill-shaped CTAs, or Poppins/Lora typography instead of generic SaaS styling.
---

# Claude UI Style Skill

## Overview

This skill encodes Anthropic's / Claude's visual design language so you can reproduce it faithfully in HTML artifacts and web components.

**Keywords**: claude ui, anthropic design, warm minimalist, off-white, terracotta accent, poppins lora, claude aesthetic, anthropic style, clean ui, ai product design

---

## Design Principles

1. **Warm minimalism** — generous whitespace, cream/off-white surfaces, never cold-white
2. **Purposeful restraint** — accents are used sparingly; most of the canvas is neutral
3. **Typographic hierarchy** — Poppins for headlines, Lora for body; size and weight carry meaning
4. **Subtle motion** — hover lifts, fade-ins; always respect `prefers-reduced-motion`
5. **Depth through layers** — soft shadows and background tints, not hard borders
6. **Accessible contrast** — dark text on light surfaces, never pure black on pure white

---

## Color System

### Core Palette

| Token | Hex | Usage |
|-------|-----|-------|
| `--bg` | `#faf9f5` | Page / card background (warm off-white) |
| `--bg-secondary` | `#f0ede4` | Subtle section fills, code blocks |
| `--border` | `#e8e6dc` | Dividers, card borders (light gray) |
| `--text-primary` | `#141413` | Headlines, body copy |
| `--text-secondary` | `#6b6860` | Captions, meta, placeholders |
| `--text-muted` | `#b0aea5` | Disabled states, watermarks |
| `--accent-orange` | `#d97757` | Primary CTA, links, active states |
| `--accent-blue` | `#6a9bcc` | Secondary accent, info states |
| `--accent-green` | `#788c5d` | Success, tertiary accent |
| `--surface-dark` | `#141413` | Dark-mode surface, inverted cards |
| `--surface-dark-secondary` | `#1e1d1b` | Dark-mode secondary surface |

### Dark Mode Mapping

```css
@media (prefers-color-scheme: dark) {
  :root {
    --bg: #141413;
    --bg-secondary: #1e1d1b;
    --border: #2a2926;
    --text-primary: #faf9f5;
    --text-secondary: #b0aea5;
  }
}
```

---

## Typography

```css
@import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&family=Lora:ital,wght@0,400;0,500;1,400&display=swap');

:root {
  --font-heading: 'Poppins', Arial, sans-serif;
  --font-body: 'Lora', Georgia, serif;
  --font-mono: 'SF Mono', 'Fira Code', monospace;
}

/* Scale */
h1 { font-family: var(--font-heading); font-size: clamp(2rem, 4vw, 3.5rem); font-weight: 600; line-height: 1.15; }
h2 { font-family: var(--font-heading); font-size: clamp(1.5rem, 3vw, 2.25rem); font-weight: 600; line-height: 1.25; }
h3 { font-family: var(--font-heading); font-size: 1.25rem; font-weight: 500; }
p, li { font-family: var(--font-body); font-size: clamp(1rem, 1.5vw, 1.125rem); line-height: 1.75; }
small, caption { font-family: var(--font-body); font-size: 0.875rem; color: var(--text-secondary); }
code, pre { font-family: var(--font-mono); font-size: 0.875em; }
```

---

## Layout

```css
/* Container */
.container {
  width: min(90%, 1200px);
  margin-inline: auto;
  padding-inline: clamp(1rem, 5vw, 3rem);
}

/* 12-column grid */
.grid { display: grid; grid-template-columns: repeat(12, 1fr); gap: 1.5rem; }

/* Section spacing */
section { padding-block: clamp(3rem, 8vw, 6rem); }
```

---

## Component Patterns

### Base Reset + Variables

```css
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

:root {
  --bg: #faf9f5;
  --bg-secondary: #f0ede4;
  --border: #e8e6dc;
  --text-primary: #141413;
  --text-secondary: #6b6860;
  --text-muted: #b0aea5;
  --accent: #d97757;
  --accent-blue: #6a9bcc;
  --accent-green: #788c5d;
  --radius: 12px;
  --radius-sm: 6px;
  --shadow-sm: 0 1px 3px rgba(20,20,19,.06), 0 1px 2px rgba(20,20,19,.04);
  --shadow-md: 0 4px 16px rgba(20,20,19,.08), 0 2px 6px rgba(20,20,19,.05);
  --shadow-lg: 0 12px 40px rgba(20,20,19,.12);
  --transition: 200ms cubic-bezier(.4,0,.2,1);
}

body {
  background: var(--bg);
  color: var(--text-primary);
  font-family: 'Lora', Georgia, serif;
  -webkit-font-smoothing: antialiased;
}
```

### Card

```html
<div class="card">
  <h3>Card Title</h3>
  <p>Card body text goes here.</p>
</div>
```

```css
.card {
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 1.75rem;
  box-shadow: var(--shadow-sm);
  transition: transform var(--transition), box-shadow var(--transition);
}
.card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}
```

### Primary Button

```css
.btn-primary {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  background: var(--text-primary);
  color: var(--bg);
  font-family: 'Poppins', Arial, sans-serif;
  font-size: 0.9375rem;
  font-weight: 500;
  padding: 0.75rem 1.5rem;
  border-radius: 999px;   /* pill shape — signature Claude style */
  border: none;
  cursor: pointer;
  transition: opacity var(--transition), transform var(--transition);
}
.btn-primary:hover { opacity: 0.85; transform: translateY(-1px); }
```

### Accent Button (CTA)

```css
.btn-accent {
  background: var(--accent);
  color: #fff;
  /* same shape as .btn-primary */
}
```

### Ghost / Outline Button

```css
.btn-ghost {
  background: transparent;
  color: var(--text-primary);
  border: 1.5px solid var(--border);
  /* same shape */
}
.btn-ghost:hover { background: var(--bg-secondary); }
```

### Input / Textarea

```css
.input {
  width: 100%;
  background: var(--bg);
  border: 1.5px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 0.75rem 1rem;
  font-family: 'Lora', Georgia, serif;
  font-size: 1rem;
  color: var(--text-primary);
  transition: border-color var(--transition);
  outline: none;
}
.input:focus { border-color: var(--accent); }
.input::placeholder { color: var(--text-muted); }
```

### Tag / Badge

```css
.tag {
  display: inline-block;
  background: var(--bg-secondary);
  color: var(--text-secondary);
  font-family: 'Poppins', Arial, sans-serif;
  font-size: 0.75rem;
  font-weight: 500;
  letter-spacing: 0.02em;
  padding: 0.25rem 0.75rem;
  border-radius: 999px;
  border: 1px solid var(--border);
}
.tag-accent { background: rgba(217,119,87,.12); color: var(--accent); border-color: rgba(217,119,87,.25); }
```

### Divider

```css
hr.divider {
  border: none;
  border-top: 1px solid var(--border);
  margin-block: 2rem;
}
```

### Navigation Bar

```css
nav.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem clamp(1.5rem, 5vw, 3rem);
  background: rgba(250,249,245,.85);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--border);
  position: sticky;
  top: 0;
  z-index: 100;
}
```

### Code Block

```css
pre {
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 1.25rem 1.5rem;
  overflow-x: auto;
  font-family: var(--font-mono);
  font-size: 0.875rem;
  line-height: 1.7;
  color: var(--text-primary);
}
```

---

## Motion

```css
/* Fade + slide up (used for cards, sections) */
@keyframes fadeUp {
  from { opacity: 0; transform: translateY(16px); }
  to   { opacity: 1; transform: translateY(0); }
}
.animate-fade-up {
  animation: fadeUp 0.5s cubic-bezier(.4,0,.2,1) both;
}

/* Always respect user preference */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## Full Boilerplate (copy-paste starter)

```html
<!DOCTYPE html>
<html lang="zh">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Claude UI Style</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&family=Lora:ital,wght@0,400;0,500;1,400&display=swap" rel="stylesheet" />
  <style>
    /* — paste the Base Reset + Variables block here — */
    /* — paste component CSS as needed — */
  </style>
</head>
<body>
  <!-- content -->
</body>
</html>
```

---

## How to Apply This Skill

When a user asks to style something "like Claude" or "Anthropic-style":

1. **Start with the Base Reset + Variables** — inject into `<style>` or a CSS file.
2. **Load Google Fonts** — Poppins + Lora via the `<link>` tags above.
3. **Apply typography classes** — h1–h3 get Poppins, body/paragraphs get Lora.
4. **Use the color tokens** — never hardcode hex values; reference `var(--accent)` etc.
5. **Add motion sparingly** — only `fadeUp` on page-load; hover transitions on interactive elements.
6. **Dark mode** — include the `@media (prefers-color-scheme: dark)` block automatically.
7. **Pill-shaped CTAs** — use `border-radius: 999px` on primary buttons; it's the signature detail.

### Checklist before delivering

- [ ] Background is warm `#faf9f5`, not cold `#ffffff`
- [ ] Primary font is Poppins (headings) + Lora (body)
- [ ] At least one terracotta `#d97757` accent visible
- [ ] Shadows are soft (no hard `box-shadow: 0 0 0 1px black`)
- [ ] Hover states have subtle lift (`translateY(-2px)`)
- [ ] `prefers-reduced-motion` respected
- [ ] Dark mode variables defined
