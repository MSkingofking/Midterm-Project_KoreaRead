---
name: Pure Pulse Light
colors:
  surface: '#f8f9ff'
  surface-dim: '#cbdbf5'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#eff4ff'
  surface-container: '#e5eeff'
  surface-container-high: '#E2E8F0'
  surface-container-highest: '#d3e4fe'
  on-surface: '#0b1c30'
  on-surface-variant: '#434655'
  inverse-surface: '#213145'
  inverse-on-surface: '#eaf1ff'
  outline: '#737686'
  outline-variant: '#c3c6d7'
  surface-tint: '#0053db'
  primary: '#004ac6'
  on-primary: '#ffffff'
  primary-container: '#2563eb'
  on-primary-container: '#eeefff'
  inverse-primary: '#b4c5ff'
  secondary: '#006c49'
  on-secondary: '#ffffff'
  secondary-container: '#6cf8bb'
  on-secondary-container: '#00714d'
  tertiary: '#ad0033'
  on-tertiary: '#ffffff'
  tertiary-container: '#d22348'
  on-tertiary-container: '#ffecec'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dbe1ff'
  primary-fixed-dim: '#b4c5ff'
  on-primary-fixed: '#00174b'
  on-primary-fixed-variant: '#003ea8'
  secondary-fixed: '#6ffbbe'
  secondary-fixed-dim: '#4edea3'
  on-secondary-fixed: '#002113'
  on-secondary-fixed-variant: '#005236'
  tertiary-fixed: '#ffdadb'
  tertiary-fixed-dim: '#ffb2b7'
  on-tertiary-fixed: '#40000d'
  on-tertiary-fixed-variant: '#92002a'
  background: '#f8f9ff'
  on-background: '#0b1c30'
  surface-variant: '#d3e4fe'
  surface-canvas: '#F8FAFC'
  surface-card: '#FFFFFF'
  surface-container-subtle: '#F1F5F9'
  content-primary: '#0F172A'
  content-secondary: '#475569'
  content-muted: '#94A3B8'
  accent-emerald-subtle: '#ECFDF5'
  accent-blue-subtle: '#EFF6FF'
  accent-rose-subtle: '#FFF1F2'
typography:
  display-xl:
    fontFamily: Inter
    fontSize: 36px
    fontWeight: '800'
    lineHeight: 44px
    letterSpacing: -0.03em
  headline-lg:
    fontFamily: Inter
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 36px
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '700'
    lineHeight: 28px
    letterSpacing: -0.01em
  hangul-display:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '800'
    lineHeight: 40px
    letterSpacing: -0.01em
  body-lg:
    fontFamily: Inter
    fontSize: 17px
    fontWeight: '400'
    lineHeight: 26px
  body-md:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: '400'
    lineHeight: 22px
  body-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
  label-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 22px
    letterSpacing: -0.01em
  label-md:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '600'
    lineHeight: 16px
  label-sm:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '700'
    lineHeight: 14px
    letterSpacing: 0.05em
rounded:
  sm: 0.5rem
  DEFAULT: 1rem
  md: 1.5rem
  lg: 2rem
  xl: 3rem
  full: 9999px
spacing:
  gutter: 1rem
  gutter-sm: 0.75rem
  margin: 1.25rem
  margin-mobile: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 0.875rem
  space-lg: 1.25rem
  space-xl: 2rem
---

## Brand & Style

This design system re-imagines street sign learning and bilingual travel navigation into an airy, welcoming, and high-clarity light mode experience. It strips away dark visual density in favor of radiant whitespace, crisp micro-interactions, and organic, friendly curvature.

### Target Audience & Emotional Intent
- **Audience:** Global travelers, expatriates, and modern language learners navigating fast-paced metropolitan environments in South Korea.
- **Emotional Arc:** Approachable, invigorating, and effortless. Interfaces feel like a modern lifestyle travel magazine rather than an intimidating study drill.

### Design Movement: Modern Soft Minimal + Pill Aesthetic
- **Pill & Organic Soft Curvatures:** Sweeping corner radii (`rounded-3xl` and full pill shapes) define interactive affordances, bottom sheets, navigation islands, and action triggers.
- **Vibrant Modern Luminescence:** Pure crystalline whites (`#FFFFFF`) layered atop crisp cool off-whites (`#F8FAFC`), punctured by electric blue directional cues and fresh emerald validation accents.
- **Micro-tactile Feedback:** Floating navigation pods and card surfaces rest on soft atmospheric shadows, yielding immediate spatial hierarchy and thumb-friendly ergonomics.

## Colors

The color palette centers on a pure, clean light aesthetic that guarantees contrast, readability in direct daylight, and energetic feedback loops.

### Key Chromatic Roles
- **Primary (`#2563EB`):** Dynamic Royal Blue. Used for core progression triggers, active bottom navigation selections, key interactive focal points, and branded badges.
- **Secondary (`#10B981`):** Vivid Emerald. Represents successful mastery, rightward "Know" gestures, success snackbars, and affirmative metrics.
- **Tertiary (`#F43F5E`):** Bright Rose. Powers leftward "Review / Don't Know" swipes, error prompts, and retry indicators without feeling overly punishing.
- **Neutral (`#64748B`):** Cool Slate. Anchors text hierarchy, subtle outlines, and background canvas variations.

### Surface Architecture
- **Canvas Base (`#F8FAFC`):** An airy off-white canvas that minimizes eye fatigue while setting off pure white surfaces.
- **Card & Sheet Surface (`#FFFFFF`):** High-clarity white for active cards, floating island bars, modal sheets, and quiz answer items.
- **Subtle Surface Container (`#F1F5F9`):** Neutral foundation for inactive inputs, chip backgrounds, syllable breakdown tags, and dividers.

## Typography

The type system utilizes `Inter` for unified global metrics, precise Korean/Latin height parity, and clean geometric rhythm in bright light interfaces.

### Typographic Hierarchy & Usage
- **`display-xl` & `headline-lg`:** Reserved for screen introductions, major milestone modals, and victory overviews. Uses tighter tracking for a confident editorial voice.
- **`hangul-display`:** Extra-bold weight optimized for high-speed scanning of Korean characters on flashcards, bottom sheets, and quiz prompts.
- **`body-lg` / `body-md`:** Generous line heights ensure readability against crisp white surfaces for translations and cultural background snippets.
- **`label-sm`:** Uppercase tracked micro-labels for metadata chips, category flags, and photo location tags.

## Layout & Spacing

Layouts follow an ergonomic, thumb-first architecture with strict safe zones for floating bottom elements and sheets.

### Layout Principles
- **Grid Structure:** Fluid column grid (4 columns on mobile up to 600px; 8 columns on tablet; 12 columns on desktop) with a strict maximum content width of 480px for mobile learning containers.
- **Bottom Navigation Dock:** Floating navigation bar and interactive action pills maintain a persistent `space-lg` distance from bottom safe area margins, floating above content.
- **Vertical Rhythm:** Structural blocks step in intervals of `0.25rem` (4px baseline), with major interactive groupings separated by `space-lg` (20px) or `space-xl` (32px).

## Elevation & Depth

Depth is established through soft, diffused ambient light drops combined with subtle, crisp boundary lines rather than heavy physical drops.

### Elevation Hierarchy
- **Level 0 (Base Canvas):** Pure flat `#F8FAFC` foundation.
- **Level 1 (Card & Section Containers):** Crisp `#FFFFFF` surfaces with a 1px border (`#E2E8F0`) and an extra-soft ambient shadow: `0 2px 8px -2px rgba(15, 23, 42, 0.04), 0 1px 4px -1px rgba(15, 23, 42, 0.02)`.
- **Level 2 (Interactive Floating Cards & HUD):** Primary swipe cards and pill badges: `0 12px 24px -6px rgba(15, 23, 42, 0.08), 0 4px 12px -2px rgba(15, 23, 42, 0.03)`.
- **Level 3 (Floating Bottom Nav & Overlays):** Detached island bars and bottom sheets: `0 20px 35px -8px rgba(15, 23, 42, 0.12), 0 1px 3px 0 rgba(15, 23, 42, 0.05)`, with `backdrop-filter: blur(20px)` and 92% surface opacity.

## Shapes

The shape system adopts a prominent, hyper-smooth curvature philosophy (Pill & Rounded-3XL) to deliver friendly, tactile, and modern mobile touch targets.

### Radius Token Scale
- **Small Radii (`rounded-md` / 0.75rem):** Syllable character chips, badges, and inline status markers.
- **Medium Radii (`rounded-xl` / 1.5rem):** Secondary option cards, multi-choice containers, and nested dialogs.
- **Deep Curvature (`rounded-3xl` / 2rem):** Outer bounds of vocabulary detail bottom sheets, stacked flashcards, and modal dialogue containers.
- **Full Curvatures (`rounded-full` / 9999px):** Primary buttons, floating bottom navigation bars, counter badges, audio roundels, and search pills.

## Components

### 1. Floating Bottom Navigation Island
- **Structure:** Detached, floating navigation pill dock anchored `1.25rem` above the bottom safe area.
- **Styling:** Pill-shaped (`rounded-full`), white translucent background (`rgba(255, 255, 255, 0.92)`), `1px` subtle outline (`rgba(226, 232, 240, 0.8)`), and Level 3 ambient shadow.
- **Items:** Active item highlighted by a soft blue background pill (`#EFF6FF`) with deep blue icon/text (`#2563EB`). Inactive items rendered in `#64748B`.

### 2. Primary & Action Buttons
- **Primary CTA:** Full-width or inline pill (`rounded-full`), rich `#2563EB` fill, crisp white typography (`label-lg`), height 54px. Gentle scale press state (`transform: scale(0.98)`).
- **Secondary / Success CTA:** Pill shape, `#10B981` fill with white text, or soft pill container with `#ECFDF5` background and `#047857` text.
- **Floating Reveal Pill:** Pill button (`rounded-full`) floating over cards, featuring a `#FFFFFF` core, subtle border (`#E2E8F0`), `#0F172A` text, and elevated Level 2 shadow.

### 3. Flashcards & Swipe Canvas
- **Container:** Rounded corners (`rounded-3xl` / 2rem), white border rim (`#FFFFFF` with `1px` inner stroke), Level 2 ambient drop.
- **Image Treatment:** Full-bleed photograph clipped cleanly within the 2rem radius, overlaid at the base with a subtle white-to-transparent or crisp dark-to-transparent text-protection gradient.

### 4. Bottom Sheet (Vocabulary & Translation)
- **Geometry:** Top edges sculpted with `rounded-t-[2.5rem]`, flat base, `#FFFFFF` surface.
- **Drag Handle:** Centered pill bar (`w-12 h-1.5 bg-slate-200 rounded-full my-3`).
- **Syllable Roots & Morpheme Chips:** Pill containers (`rounded-full`) filled with `#F1F5F9`, `#334155` text, and subtle hover/active states.
- **Audio Play Button:** 44px circular trigger (`rounded-full`), `#EFF6FF` background with `#2563EB` sound wave glyph.

### 5. Multi-Choice Quiz & Option Cards
- **Geometry:** Ergonomic `rounded-2xl` pill-like card styling.
- **Idle State:** Crisp `#FFFFFF` surface, `1.5px solid #E2E8F0`, deep slate text (`#0F172A`).
- **Selected State:** `#EFF6FF` background, `2px solid #2563EB` active perimeter, radio dot filled with `#2563EB`.
- **Validation State:** Green stroke (`#10B981`) and soft mint fill (`#ECFDF5`) on correct selection.

### 6. Badges & Reaction Chips
- **Know Counter:** Pill (`rounded-full`) featuring `#ECFDF5` background, `#059669` bold label, and checkmark icon.
- **Review Counter:** Pill (`rounded-full`) featuring `#FFF1F2` background, `#E11D48` bold label, and cross icon.