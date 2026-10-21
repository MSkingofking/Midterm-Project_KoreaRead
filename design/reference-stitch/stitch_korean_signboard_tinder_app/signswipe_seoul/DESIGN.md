---
name: SignSwipe Seoul
colors:
  surface: '#0b1326'
  surface-dim: '#0b1326'
  surface-bright: '#31394d'
  surface-container-lowest: '#060e20'
  surface-container-low: '#131b2e'
  surface-container: '#171f33'
  surface-container-high: '#222a3d'
  surface-container-highest: '#2d3449'
  on-surface: '#dae2fd'
  on-surface-variant: '#c3c6d7'
  inverse-surface: '#dae2fd'
  inverse-on-surface: '#283044'
  outline: '#8d90a0'
  outline-variant: '#434655'
  surface-tint: '#b4c5ff'
  primary: '#b4c5ff'
  on-primary: '#002a78'
  primary-container: '#2563eb'
  on-primary-container: '#eeefff'
  inverse-primary: '#0053db'
  secondary: '#4edea3'
  on-secondary: '#003824'
  secondary-container: '#00a572'
  on-secondary-container: '#00311f'
  tertiary: '#ffb3ad'
  on-tertiary: '#68000a'
  tertiary-container: '#cf2c30'
  on-tertiary-container: '#ffecea'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#dbe1ff'
  primary-fixed-dim: '#b4c5ff'
  on-primary-fixed: '#00174b'
  on-primary-fixed-variant: '#003ea8'
  secondary-fixed: '#6ffbbe'
  secondary-fixed-dim: '#4edea3'
  on-secondary-fixed: '#002113'
  on-secondary-fixed-variant: '#005236'
  tertiary-fixed: '#ffdad7'
  tertiary-fixed-dim: '#ffb3ad'
  on-tertiary-fixed: '#410004'
  on-tertiary-fixed-variant: '#930013'
  background: '#0b1326'
  on-background: '#dae2fd'
  surface-variant: '#2d3449'
typography:
  headline-xl:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '800'
    lineHeight: 40px
    letterSpacing: -0.03em
  headline-lg:
    fontFamily: Inter
    fontSize: 26px
    fontWeight: '700'
    lineHeight: 34px
    letterSpacing: -0.02em
  headline-sm:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '700'
    lineHeight: 28px
    letterSpacing: -0.01em
  hangul-display:
    fontFamily: Inter
    fontSize: 30px
    fontWeight: '800'
    lineHeight: 38px
    letterSpacing: -0.01em
  body-lg:
    fontFamily: Inter
    fontSize: 17px
    fontWeight: '400'
    lineHeight: 24px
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
    lineHeight: 20px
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
    letterSpacing: 0.06em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1rem
  margin: 1.25rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 0.875rem
  space-lg: 1.25rem
  space-xl: 1.75rem
---

## Brand & Style

The design system is engineered for foreign travelers, expats, and language learners navigating South Korea's vibrant urban landscape. Its mission is to transform real-world street signage—neon restaurant markers, metro transit warnings, bathroom labels, and cafe cues—into an intuitive, addictive micro-learning experience.

### Visual Style & Mood
The aesthetic balances **Modern High-Contrast Utility** with **Tactile Street Realism**:
- **Immersive Photo First**: Full-bleed real urban photography transports users immediately to the streets of Seoul, Busan, and beyond.
- **Hybrid Light/Dark Mode**: High-contrast dark backgrounds envelop the photographic card canvas to emphasize signage legibility, while crisp, surgical white bottom sheets and setup screens ground user interactions in clarity.
- **Tension & Resolution**: Gamified swiping pairs punchy sensory feedback—vibrant vermilion red for unfamiliar signs and bold emerald green for mastered ones—with a pure Seoul-electric blue for core interactive drivers.

## Colors

The palette directly reflects modern Seoul city aesthetics: neon displays, subway color systems, and modern mobile app cleanliness.

### Functional Color Breakdown
- **Primary (`#2563EB`)**: A vivid electric royal blue representing digital guidance and primary actions ("Get Started", "Start Learning", "Next"). Provides energetic contrast against both deep photo overlays and bright card bottoms.
- **Secondary / Know (`#10B981`)**: A vibrant street-sign emerald green for positive verification ("Know", right swipe, affirmative counter chips).
- **Tertiary / Don't Know (`#EF4444`)**: A punchy vermilion red for negative learning states ("Don't Know", left swipe, retry counter chips).
- **Neutral Foundation (`#0F172A`)**: Rich obsidian/ink backdrop ensuring neon street signs and full-bleed imagery pop with deep contrast.
- **Surface Elevation**:
  - `surface-overlay`: Semi-translucent dark overlays (`rgba(15, 23, 42, 0.75)`) for reading street photography text overlays.
  - `surface-sheet`: Crisp white (`#FFFFFF`) with neutral gray containers (`#F1F5F9`) for semantic breakdowns, Hangul syllable chips, and cultural insight cards.

## Typography

Typography prioritizes bilingual visual hierarchy and swift scanning under transit conditions.

### Font Role & Behavior
- **Primary Typeface (`Inter`)**: Deployed across all UI layers, offering precise tabular figures, tall x-height, and seamless bilingual alignment alongside standard Korean system typefaces (such as Pretendard or Apple SD Gothic Neo).
- **Hierarchy Structure**:
  - `hangul-display`: Bold, prominent weight tailored specifically for Korean script legibility inside sheets and flashcards.
  - `label-sm`: Uppercase tracking used exclusively for category badges (e.g., `NOT YET - HERE'S THE ANSWER`, `SIGNSWIPE KOREA`).
  - `body-sm` / `label-md`: Subordinate breakdown metadata (romanization, literal word roots, cultural travel tips).

## Layout & Spacing

The layout is built for single-handed mobile dexterity and rapid card swiping.

### Grid & Boundaries
- **Mobile-First Fixed Canvas**: Standardized around 390px–430px base viewports with tight `1.25rem` screen margins.
- **Card Ratio & Safe Zones**:
  - Flashcard canvas occupies 100% viewport height or fixed 4:5 swipe ratio, floating with minimum `0.75rem` padding from edges.
  - Top bar houses dismiss actions, segmented progression line, and split know/don't know score pills with `0.5rem` gaps.
- **Bottom Anchors**:
  - Main floating action triggers ("Get started", "Tap to reveal answer", "Next") stay anchored within the bottom ergonomic reach zone, respecting the system home indicator with `1.5rem` bottom clearance.

## Elevation & Depth

Visual depth combines atmospheric photographic layering with crisp sheet elevations.

### Elevation Levels
- **Level 0 (App Shell)**: Flat base canvas (`#0F172A` in study sessions; `#FFFFFF` in onboarding).
- **Level 1 (Interactive Deck Cards)**: Deep ambient shadow on stacked swipe cards (`0 14px 28px rgba(0, 0, 0, 0.25)`) to communicate physical depth and swipe readiness.
- **Level 2 (HUD Floating Controls & Pill Triggers)**: Frosted glass effect (`backdrop-filter: blur(16px)`) with 85% opacity (`rgba(255, 255, 255, 0.9)`) on dark photography, rimmed with a subtle `1px` translucent border (`rgba(255, 255, 255, 0.2)`).
- **Level 3 (Vocabulary Detail Modal Sheets)**: Solid background (`#FFFFFF`) with a top soft drop-shadow (`0 -8px 30px rgba(15, 23, 42, 0.12)`), accompanied by a dimming backdrop overlay (`rgba(0, 0, 0, 0.6)`).

## Shapes

The design system incorporates smooth, organic radii calibrated to mimic modern device silhouettes and street signage panels.

### Radius Assignments
- **Core Surface Cards & Bottom Sheets**: Large curvature (`rounded-xl` / `1.5rem` top radius on sheets; `1.25rem` on flashcards) providing a friendly, tactile container.
- **Primary Buttons & Floating Triggers**: Pill styling (`rounded-full` / `2rem`) for floating discovery buttons ("Tap to reveal", "Get started"), ensuring tactile tap affordance.
- **Option Containers & Syllable Breakdowns**: Soft rounded corners (`rounded-md` / `0.5rem` - `0.75rem`) for survey cards, Hangul morpheme tags, and audio play buttons.

## Components

### 1. Primary & Floating Action Buttons
- **Primary Action (Blue)**: Full-width button with `#2563EB` background, white bold text (`label-lg`), height `52px`, pill radius (`rounded-full`). Smooth scale-down press state (`scale(0.98)`).
- **Ghost / Inactive State**: Filled `#E2E8F0` with `#94A3B8` text during incomplete quiz steps.
- **Floating Reveal Trigger**: Pill-shaped button floating over active card imagery (`bg-white/95 text-slate-900 shadow-lg px-5 py-2.5 label-md`).

### 2. Status Indicators & Counter Badges
- **Swipe Reaction Badges**:
  - `Don't Know (X)`: `#EF4444` background, white label, pill shape, prefixed with count.
  - `Know (✓)`: `#10B981` background, white label, pill shape, prefixed with count.
- **Swipe Cue Circles**: Dual 48px round action indicators displaying high-contrast icon glyphs (Red cross with orange outline, Green check with emerald fill).

### 3. Flashcards (Swipe Canvas)
- Edge-to-edge photography card with subtle edge rounding (`16px`).
- Built-in linear gradient mask at base (`from-black/80 via-black/30 to-transparent`) for reading overlaid teaser titles and undo controls.

### 4. Vocabulary Breakdown Bottom Sheet
- Top pull handle (`w-10 h-1 bg-slate-300 rounded-full mx-auto mb-3`).
- **Category Super-header**: Small caps bold colored indicator (`#EA580C` or `#2563EB`).
- **Main Term Row**: Large Hangul headline accompanied by an inline circular audio pronounce button (`w-9 h-9 bg-slate-100 rounded-full`).
- **Pronunciation & Romanization**: Bracketed IPA or phonetic spelling in secondary gray (`#64748B`).
- **Syllable Breakdown Chips**: Sub-pills breaking compound words into roots (e.g., `지하 underground` + `철 rail`), styled with `#F1F5F9` background and `#334155` text.
- **Cultural Insight Tip Box**: Muted wheat/amber or cool gray container with lightbulb/pin emoji, delivering localized travel etiquette.

### 5. Multi-Choice Selection Cards
- Vertical list of choices with `0.5rem` gap.
- White background, `1px solid #E2E8F0` border, `14px` border-radius, left-aligned circular radio dot, and `16px` inner padding.