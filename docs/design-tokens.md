# Punorbunon Design Tokens

Style: rounded cards, green and amber, warm neutral background. Values below are starting points; adjust once the UI mockup is final.

## 1. Colors

### Brand
| Token | Hex | Use |
|---|---|---|
| `primary-50` | #F0F9F1 | Tinted backgrounds |
| `primary-100` | #DCF1DF | Hover backgrounds |
| `primary-200` | #BBE3C1 | Borders on green |
| `primary-300` | #8ACD96 | |
| `primary-400` | #55B268 | |
| `primary-500` | #2F9A4D | Main brand green |
| `primary-600` | #237A3C | Buttons (default) |
| `primary-700` | #1D6232 | Button hover |
| `primary-800` | #194E2A | |
| `primary-900` | #123B20 | Dark text on green |
| `accent-50` | #FFF8EB | |
| `accent-100` | #FEEFC9 | |
| `accent-300` | #FBCB6A | |
| `accent-500` | #F59E0B | Amber accent, highlights |
| `accent-600` | #D97706 | Accent buttons |
| `accent-700` | #B45309 | Demo banner text |

### Neutral
| Token | Hex | Use |
|---|---|---|
| `bg` | #FAF8F4 | Page background (warm off-white) |
| `surface` | #FFFFFF | Cards |
| `surface-muted` | #F3F0E9 | Table headers, chips |
| `border` | #E5E0D5 | Dividers and card borders |
| `text` | #1F2A24 | Main text |
| `text-muted` | #5B6760 | Secondary text |
| `text-subtle` | #8A948E | Hints (not for essential text) |
| `text-on-primary` | #FFFFFF | Text on green buttons |

### Semantic
| Token | Hex | Use |
|---|---|---|
| `success` | #237A3C | Done, paid, delivered |
| `info` | #2563EB | In progress |
| `warning` | #D97706 | Attention, held, remake |
| `danger` | #DC2626 | Errors, failed, negative contribution |
| `success-bg` | #E8F5EA | Chip backgrounds |
| `info-bg` | #E6EEFD | |
| `warning-bg` | #FEF3DC | |
| `danger-bg` | #FDE8E8 | |

Contrast check: `text` on `bg`, `text-on-primary` on `primary-600`, and `accent-700` on `accent-100` all pass 4.5:1.

## 2. Typography
| Token | Value |
|---|---|
| `font-sans` | "Inter", "Noto Sans Bengali", system-ui, sans-serif |
| `font-display` | "Poppins", "Noto Sans Bengali", sans-serif (headings) |
| `font-mono` | ui-monospace, monospace (bundle codes) |

| Size token | rem / px | Line height | Use |
|---|---|---|---|
| `text-xs` | 0.75 / 12 | 1.4 | Captions, chips |
| `text-sm` | 0.875 / 14 | 1.5 | Secondary text, table cells |
| `text-base` | 1 / 16 | 1.6 | Body |
| `text-lg` | 1.125 / 18 | 1.5 | Lead text |
| `text-xl` | 1.25 / 20 | 1.4 | Card titles |
| `text-2xl` | 1.5 / 24 | 1.3 | Section headings |
| `text-3xl` | 1.875 / 30 | 1.2 | Page titles |
| `text-4xl` | 2.25 / 36 | 1.15 | Hero (mobile) |
| `text-5xl` | 3 / 48 | 1.1 | Hero (desktop) |

Weights: 400 regular, 500 medium, 600 semibold, 700 bold. Bangla text needs about 10% more line height than English; use `lang="bn"` styles to set it.

## 3. Spacing (4 px base)
`1`=4, `2`=8, `3`=12, `4`=16, `5`=20, `6`=24, `8`=32, `10`=40, `12`=48, `16`=64, `20`=80 px.

Page padding: 16 px (mobile), 24 px (tablet), 32 px (desktop). Section gap: 48 px mobile, 80 px desktop. Card padding: 16 px mobile, 24 px desktop.

## 4. Radius
| Token | Value | Use |
|---|---|---|
| `radius-sm` | 6 px | Chips, small inputs |
| `radius-md` | 12 px | Buttons, inputs |
| `radius-lg` | 16 px | Cards |
| `radius-xl` | 24 px | Hero blocks, modals |
| `radius-full` | 9999 px | Avatars, pills |

## 5. Shadows
| Token | Value |
|---|---|
| `shadow-sm` | 0 1px 2px rgba(31,42,36,0.06) |
| `shadow-md` | 0 4px 12px rgba(31,42,36,0.08) |
| `shadow-lg` | 0 12px 28px rgba(31,42,36,0.12) |

## 6. Breakpoints
`sm` 640, `md` 768, `lg` 1024, `xl` 1280, `2xl` 1440 px. Design base is 360 px.

## 7. Motion
| Token | Value |
|---|---|
| `duration-fast` | 120 ms |
| `duration-base` | 200 ms |
| `duration-slow` | 350 ms |
| `ease-standard` | cubic-bezier(0.2, 0, 0, 1) |

Respect `prefers-reduced-motion`: turn off non-essential animation.

## 8. Z-index
`dropdown` 20, `sticky` 30, `banner` 40, `modal` 50, `toast` 60, `role-switcher` 45.

## 9. Tailwind config (plain JS)
```js
// tailwind.config.js
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#F0F9F1', 100: '#DCF1DF', 200: '#BBE3C1', 300: '#8ACD96',
          400: '#55B268', 500: '#2F9A4D', 600: '#237A3C', 700: '#1D6232',
          800: '#194E2A', 900: '#123B20',
        },
        accent: {
          50: '#FFF8EB', 100: '#FEEFC9', 300: '#FBCB6A',
          500: '#F59E0B', 600: '#D97706', 700: '#B45309',
        },
        bg: '#FAF8F4',
        surface: { DEFAULT: '#FFFFFF', muted: '#F3F0E9' },
        line: '#E5E0D5',
        ink: { DEFAULT: '#1F2A24', muted: '#5B6760', subtle: '#8A948E' },
        success: { DEFAULT: '#237A3C', bg: '#E8F5EA' },
        info: { DEFAULT: '#2563EB', bg: '#E6EEFD' },
        warning: { DEFAULT: '#D97706', bg: '#FEF3DC' },
        danger: { DEFAULT: '#DC2626', bg: '#FDE8E8' },
      },
      fontFamily: {
        sans: ['Inter', 'Noto Sans Bengali', 'system-ui', 'sans-serif'],
        display: ['Poppins', 'Noto Sans Bengali', 'sans-serif'],
      },
      borderRadius: { sm: '6px', md: '12px', lg: '16px', xl: '24px' },
      boxShadow: {
        sm: '0 1px 2px rgba(31,42,36,0.06)',
        md: '0 4px 12px rgba(31,42,36,0.08)',
        lg: '0 12px 28px rgba(31,42,36,0.12)',
      },
    },
  },
  plugins: [],
};
```

## 10. CSS variables (optional, for non-Tailwind use)
```css
:root {
  --color-primary: #237A3C;
  --color-primary-hover: #1D6232;
  --color-accent: #F59E0B;
  --color-bg: #FAF8F4;
  --color-surface: #FFFFFF;
  --color-border: #E5E0D5;
  --color-text: #1F2A24;
  --color-text-muted: #5B6760;
  --color-danger: #DC2626;
  --radius-md: 12px;
  --radius-lg: 16px;
}
```
