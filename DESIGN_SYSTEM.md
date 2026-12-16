# Design system — Midnight Amber

## Purpose and authority

Apply this design system to all frontend work in this guitar-learning web application (scales, chords, inversions and arpeggios). The target is a warm, dark, premium music-dashboard aesthetic inspired by the supplied Muify screenshot, not a clone of its branding or music-player functionality.

**Required:** Before changing or creating UI, inspect the existing frontend structure, styling stack, components and routes. Use the existing technology and behavior. Do not introduce a new UI framework, replace working features, change APIs, or invent functionality merely to reproduce the reference. If present, inspect `docs/design-reference.webp` as the visual reference. This document defines implementation defaults; explicit user instructions take precedence.

## 1. Visual direction

- Near-black, neutral (hue-free) app shell and navigation; layered dark grey content surfaces. The palette follows the logo (`docs/logo-reference.webp`): black-grey, warm white, amber.
- Warm amber/orange is the primary interaction color, with pale warm white text and muted warm-grey secondary text.
- Use subtle atmospheric gradients, a dark grey to slightly lighter grey progression down larger panels. Maintain readable text throughout.
- Compact, information-rich dashboard layout; refined rather than corporate, playful or neon.
- Rounded content cards, restrained borders, minimal shadows, small labels and clear, bold headings.
- The screenshot's peach-to-lilac outer backdrop is presentation framing: do not make it the default application background. A subdued version may be used for a landing page or optional decorative area only.
- Avoid generic blue SaaS themes, large white cards, excessive glass blur, fluorescent accents, thick outlines, full-page bright gradients and oversized pill-shaped containers.

## 2. Design tokens

The palette is a practical interpretation of the supplied screenshot, not its original CSS. Some colors were sampled from the image; contrast and functional states were adjusted for an interactive learning app. Centralize tokens in the project's existing theme layer (CSS custom properties, Tailwind theme, or equivalent). Do not scatter hex codes through components.

```css
:root {
	color-scheme: dark;
	--color-bg: #0b0b0c;
	--color-sidebar: #0f0f10;
	--color-header: #0d0d0e;
	--color-main: #161617;
	--color-surface: #1e1e20;
	--color-surface-raised: #28282b;
	--color-surface-hover: #323235;
	--color-border: #38383c;
	--color-border-strong: #5c5c61;
	--color-text: #f4f2ee;
	--color-text-secondary: #cfccc7;
	--color-text-muted: #aaa7a2;
	--color-primary: #f4a437;
	--color-primary-hover: #ffba59;
	--color-primary-active: #de8525;
	--color-on-primary: #241306;
	--color-primary-soft: #473025;
	--color-focus: #ffd784;
	--color-success: #8ad2ae;
	--color-warning: #ffd784;
	--color-danger: #ff9aab;
	--color-info: #9dc5e9;
	--gradient-panel: linear-gradient(155deg, #1b1b1d 0%, #252528 70%, #303033 100%);
	--gradient-main: linear-gradient(155deg, #161617 0%, #1e1e20 65%, #28282b 100%);
	--gradient-accent: linear-gradient(110deg, #e78f28 0%, #ffb84d 100%);
	--radius-sm: 6px;
	--radius-md: 10px;
	--radius-lg: 16px;
	--radius-pill: 999px;
	--space-1: 4px;
	--space-2: 8px;
	--space-3: 12px;
	--space-4: 16px;
	--space-5: 20px;
	--space-6: 24px;
	--space-8: 32px;
	--shadow-panel: 0 8px 24px rgb(0 0 0 / 18%);
	--font-ui: Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
	--font-mono: 'SFMono-Regular', Consolas, monospace;
}
```

Use solid tokens as fallbacks for gradients. Reserve gradients for large surfaces and select primary actions; do not make every card or button a gradient. Use dark text on filled amber controls (not white). Do not use the low-contrast border token as the only way to distinguish essential controls.

## 3. Typography and density

Use the existing sans-serif font if suitable; prefer Inter for a new theme. Use monospace or tabular numerals sparingly for fret numbers, BPM and intervals, not for general text. Do not fetch a font from an external CDN unless the project already uses that approach.

| Role                   | Size / weight / line-height |
| ---------------------- | --------------------------- |
| Page title             | 26–30px / 700 / 1.2         |
| Section heading        | 18–22px / 650–700 / 1.3     |
| Card heading           | 15–17px / 600 / 1.4         |
| Body and form controls | 14–16px / 400–500 / 1.5     |
| Supporting labels      | 12–13px / 500 / 1.4         |
| Fret / note labels     | 12–15px / 600 / 1.2         |

Use a 4px spacing scale. Typical card padding 16–20px, gaps 12–16px, page padding 20–28px. Keep hierarchy crisp; avoid oversized marketing typography in the practice workspace.

## 4. App shell and layout

The reference has a narrow left sidebar, compact top toolbar, asymmetric card grid and a bottom playback bar. Adapt these to the guitar app's actual features.

- Desktop: 216–240px sidebar; 56–64px header; flexible main workspace (`min-width: 0`). Main region should have a wide focal card and optional smaller supporting cards, using roughly a 2:1 ratio where space allows.
- Sidebar: logo/project title, grouped icon + text navigation, active item on a dark raised surface with amber icon/text or a small amber indicator. Inactive items use muted text. Keep existing routes and labels.
- Header: page context, search if implemented, settings and relevant controls. Keep the header visually quiet.
- Main: prioritize the interactive fretboard above decorative content. Allow the fretboard to occupy full available width when necessary. Use cards for scale/chord selectors, theory details, interval legends and existing practice tools.
- Optional bottom bar: only if actual playback, metronome or persistent practice controls exist. Do not add a music-player UI just because the screenshot contains one. Avoid obscuring content; account for bar height and safe-area insets.
- Below ~1024px: collapse sidebar or use an accessible drawer, and simplify multi-column layouts.
- Below ~768px: stack cards, wrap selectors, reduce page padding to 12–16px. Keep touch targets approximately 44px. Keep horizontal scrolling local to the fretboard where needed; never force whole-page horizontal scrolling. Adapt to existing breakpoints if they differ.

## 5. Component rules

- **Cards:** dark grey surfaces, 10–16px radius, subtle 1px border or tonal separation; restrained shadows. Larger hero/workspace cards may use the panel gradient. No ornamental borders.
- **Primary buttons:** amber fill, dark text, 8–10px radius, medium/semibold weight; clear hover, pressed, disabled and focus states. Use a single dominant action per region.
- **Secondary buttons:** raised grey surface or transparent dark background, subtle border, warm-white label. Use ghost buttons for tertiary actions.
- **Inputs and selects:** dark fill, visible boundaries, 8–10px radius, clear text and placeholder. Amber focus outline with offset. Menus must be opaque enough to remain readable over other content.
- **Tabs and chips:** compact, muted inactive states; selected state uses an amber tinted background plus readable amber label and/or underline. Never communicate selection by hue alone.
- **Tables and lists:** compact rows, quiet separators, strong primary text and muted metadata; hovered row subtly lightens. Keep headers readable.
- **Icons:** use existing consistent outline icon library (e.g. Lucide if already installed), ~16–20px, 1.5–2px stroke. Provide accessible labels for icon-only controls.
- **Sliders and switches:** amber active track, muted inactive track, visible thumb; use for existing playback/tempo controls. Include keyboard interaction.
- **Feedback:** use semantic colors only for status. Keep error/empty/loading states styled consistently; disabled controls should remain legible.

## 6. Guitar-specific visualization

The fretboard is the main learning tool. The following extensions are not in the reference image; they adapt its aesthetic to the application.

- Fretboard: near-black neutral wood-inspired surface, subtle frets and strings, clear nut, visible fret numbers. Avoid photographic wood textures that interfere with legibility.
- Root / tonic: solid amber marker, dark label, optionally a distinct outline or shape.
- Other scale/chord tones: muted grey marker with a readable light label and clear outline. Give selected or emphasized notes a lighter outline.
- Optional interval distinction: soft teal `#83c8ba` and lavender `#c9a7ea` for additional categories only where useful. Always pair color with interval text or a legend; use consistent semantics across all pages.
- Out-of-scale notes: dim/hide according to the existing feature, without making interactive controls inaccessible.
- Markers must stay legible on all strings and fret positions. Support note names and interval labels if the app already supports them. Do not change tuning, fret calculations, chord logic or enharmonic spelling to fit the design.
- Do not use orange for every note: preserve its meaning as tonic/primary emphasis. Use labels, shape, outline or text to distinguish states (root, selected, focused, disabled).
- Practice tables and theory summaries should use the same surfaces, typography and spacing as the fretboard workspace.

## 7. Interaction, accessibility and performance

- Transition colors, opacity and subtle transforms in 120–200ms. Avoid slow or decorative motion on the practice surface. Respect `prefers-reduced-motion`.
- Target WCAG 2.2 AA: normal text contrast ≥ 4.5:1; large text and essential non-text control boundaries ≥ 3:1. Verify actual rendered colors, including gradient surfaces and state changes.
- Visible keyboard focus, logical tab order, semantic HTML and accessible control names. Do not rely solely on color. Use appropriate ARIA states for tabs/toggles when required.
- Ensure dialogs, dropdowns and mobile navigation work with keyboard and touch.
- Avoid expensive backdrop filters, animated gradients, unnecessary assets and dependencies. Keep existing app performance and business logic intact.

## 8. Implementation workflow and acceptance checklist

1. Inspect existing frontend and theme files. Identify reusable components and design token entry points.
2. Add/map the tokens centrally using the existing styling solution. Prefer shared components over per-page overrides.
3. Apply the shell, typography, navigation, controls and cards consistently, then adapt the fretboard visualization.
4. Preserve current functionality, routing, data fetching and music theory calculations. Do not introduce fictitious dashboard content.
5. Run the existing lint, type-check, tests and build commands if available. Fix regressions introduced by the UI change.
6. If a browser or screenshot tool is available, inspect desktop and mobile layouts (e.g. 1440, 1024, 768 and 390px). Otherwise state what could not be visually verified.

A UI change is complete when:

- [ ] The dominant palette is neutral near-black/grey with restrained amber highlights, no plum or blue tint.
- [ ] Cards and navigation visually match the reference's warm, layered dashboard character without copying its branding or features.
- [ ] Fretboard and music theory controls remain the visual and functional priority.
- [ ] Theme tokens and shared component rules are reused; no conflicting ad-hoc themes.
- [ ] Text, focus, selection and disabled states are accessible and distinguishable.
- [ ] Existing functionality still works; layouts adapt to smaller viewports.

If a necessary implementation decision conflicts with this guide or existing project conventions, explain the trade-off rather than silently redesigning the app.
