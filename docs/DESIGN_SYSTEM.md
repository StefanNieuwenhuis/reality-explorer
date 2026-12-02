# Reality Explorer — Design System

Version: 1.0

## 1. Design philosophy

Scientific precision.
Intellectual curiosity.
Visual simplicity.
Immersive exploration.

The interface should feel like a modern scientific
observatory combined with a premium educational
publication.

Avoid unnecessary decoration, visual noise and
inconsistent component styling.

## 2. Color palette

### Core colors

| Token          | Hex     |
|----------------|---------|
| Background     | #0B1120 |
| Surface        | #141E30 |
| Elevated       | #1C2940 |
| Border         | #263247 |
| Primary text   | #F1F5F9 |
| Secondary text | #94A3B8 |
| Accent         | #818CF8 |
| Accent hover   | #A5B4FC |

### Semantic colors

| Token   | Hex     |
|---------|---------|
| Success | #34D399 |
| Warning | #FBBF24 |
| Error   | #F87171 |
| Info    | #38BDF8 |

### Scientific subject colors

| Subject     | Hex     |
|-------------|---------|
| Mathematics | #818CF8 |
| Physics     | #38BDF8 |
| Cosmology   | #C084FC |
| Philosophy  | #FBBF24 |

Never use color as the sole indicator of meaning.

## 3. Typography

Primary font: Geist
Monospace font: Geist Mono
Mathematical notation: KaTeX (future installation)

### Typography scale

| Element    | Size | Weight |
|------------|------|--------|
| Display    | 64px | 700    |
| Heading 1  | 48px | 700    |
| Heading 2  | 32px | 600    |
| Heading 3  | 24px | 600    |
| Heading 4  | 20px | 600    |
| Large body | 18px | 400    |
| Body       | 16px | 400    |
| Small      | 14px | 400    |
| Caption    | 12px | 500    |

Scale large headings down on mobile devices.

Body line height: 1.7
Heading line height: 1.2

## 4. Spacing system

Base unit: 4px

Allowed spacing values:

4, 8, 12, 16, 24, 32, 48, 64, 96, 128px.

Prefer consistent spacing tokens over arbitrary
individual values.

## 5. Border radius

Small: 6px
Medium: 8px
Large: 12px
Extra large: 16px
Pill: 9999px

## 6. Layout

Maximum website content width: 1280px.
Maximum scientific article width: 760px.

Horizontal page padding:
- Mobile: 16px
- Tablet: 24px
- Desktop: 32px

Default card padding: 24px.
Default section spacing: 64px.

Use responsive layouts and avoid horizontal
overflow on mobile devices.

## 7. Components

Initial reusable components:

- Header
- Navigation
- Footer
- Journey card
- Section heading
- Primary button
- Secondary button
- Scientific evidence label
- Simulation container
- Source reference

All components must use shared design tokens.

## 8. Interaction

Default transition duration: 200ms.

Use subtle transitions for:
- Hover states
- Focus states
- Button interactions
- Expandable content

Respect prefers-reduced-motion.

Avoid decorative animations that interfere
with scientific content or reading.

## 9. Accessibility

Target WCAG 2.2 AA.

- Maintain sufficient text contrast.
- Provide visible keyboard focus.
- Support keyboard navigation.
- Use semantic HTML.
- Label interactive controls.
- Provide alternatives to color-only indicators.
- Respect reduced-motion preferences.
- Test desktop and mobile layouts.

Verify compliance during implementation.

## 10. Theme strategy

Version 1.0 uses a consistent dark scientific theme.

Light mode and user-selectable themes are deferred.

## 11. Implementation

Define shared CSS custom properties in app/globals.css.

Expose relevant tokens through Tailwind CSS.

Retain the existing Geist font configuration.

Do not install additional UI frameworks unless
a concrete requirement justifies them.
