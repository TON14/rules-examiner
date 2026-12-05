# Project Rules: Допуск к столу

## Product & UX Guardrails
- **Zero clutter text:** Keep every screen and the generated PNG certificate minimal. Never add developer notes, instruction hints, debug/MVP badges, long taglines, footers, or external rules links to the UI or PNG unless explicitly requested.
- **Exam selection (no checkboxes):** Clicking a game card opens a clean mode picker with «Полный экзамен» and one-click cards per topic (`src/components/GameScreen.tsx`). Do not expose multi-select topic checkboxes or shuffle toggles on the player UI.
- **Catalog layout:** Keep the start screen catalog in vertical `3:4` book-cover cards grouped alphabetically with a search bar (do not add redundant letter-filter buttons next to search).
- **Direct breadcrumbs & browser history:** Use left-aligned breadcrumbs above the card and hash routing (`src/utils/router.ts`) so browser Back/Forward works natively; do not place back buttons in the top-right masthead or show exit confirmation dialogs.
- **Deferred GM UI:** Keep `src/components/GmLinkScreen.tsx` in the repository for future use, but do not expose a "Для Ведущего" button in the header unless requested.

## Content & Assets
- **Copyright discipline:** Never copy paid rulebook prose or scrape copyrighted cover scans into the repo. Verify every new game's mechanics from open sources or user-provided documents before writing questions.
- **Cover assets:** Store rulebook covers in `public/covers/` and reference them via relative `./covers/<id>.png` paths (`vite.config.ts` uses `base: './'` for GitHub Pages).

## Verification
- After changing any system JSON in `src/data/systems/` or UI code, always run:
  `npm run validate-data && npm run build`
