# Math Practice for Kids

An interactive math practice app for elementary school kids and their teachers, built with Next.js and React.

## Features

- **Four operations**: addition, subtraction, multiplication, division
- **Clickable answer options** or direct text input
- **Teacher settings**: configure operand ranges, a largest result, operations, number of answer options, and sorting
- **Ready-made sets**: one tap for common exercises such as the times tables or plus and minus up to 100
- **Shareable settings**: short links such as `/s/multi-100` that can be read aloud or written on the board
- **Multi-language support**: English, German, Italian, French, Albanian
- **Neo-brutalist theme**: Neo Yellow light mode and Cosmic dark mode, with system preference detection
- **Installable**: add it to your home screen or desktop; works offline after the first visit
- **Accessible**: screen reader support, keyboard navigation, reduced-motion support

## Share links

The settings travel in the path of the link, always under `/s/`, which keeps every other path free for the rest of the app. Opening a link applies its settings, saves them on that device and leaves the address at `/`.

| Link                     | What it opens                                                              |
| ------------------------ | -------------------------------------------------------------------------- |
| `/s/multi-100`           | a ready-made set                                                           |
| `/s/multi-100-n4-sorted` | the same set with four answers, sorted                                     |
| `/s/add-sub-1-20-max20`  | hand-made settings: plus and minus, both operands 1–20, results up to 20   |

### Ready-made sets

| Link              | Exercise                                             | Example      |
| ----------------- | ---------------------------------------------------- | ------------ |
| `/s/add-sub-50`   | plus and minus, every number stays within 50         | 23 + 19      |
| `/s/add-sub-100`  | plus and minus within 100                            | 84 − 27      |
| `/s/add-sub-1000` | plus and minus within 1000                           | 365 + 480    |
| `/s/multi-100`    | times tables up to 10 × 10                           | 4 × 7        |
| `/s/multi-6789`   | the tables of 6, 7, 8 and 9, without ×1 and ×10      | 7 × 8        |
| `/s/div-100`      | the times tables backwards                           | 56 ÷ 8       |
| `/s/multi-1000`   | one digit times two digits                           | 6 × 34       |
| `/s/div-1000`     | three digits divided by one digit, no remainder      | 504 ÷ 8      |
| `/s/round-1000`   | three-digit numbers rounded to tens and hundreds     | 347 ≈ 300    |
| `/s/compare-1000` | three-digit numbers compared with <, = and >         | 347 < 512    |

The sets live in `app/presets.ts`. Settings that match a set are shared under its name, whether they were picked from the list or entered by hand. A set name can be followed by answer options (`/s/multi-100-n4`); followed by another number it is a range instead (`/s/multi-100-650` multiplies numbers from 100 to 650).

### Hand-made links

Any other settings are written after `/s/` as words joined by hyphens, in this order. Whatever is left out keeps its default.

| Part       | Words                                                                              |
| ---------- | ---------------------------------------------------------------------------------- |
| Operations | `add` `sub` `multi` `div` `round` `compare`                                        |
| Ranges     | nothing (both operands 1–10), `1-20` (both operands), `5-50-3-25` (first, second)  |
| Exercise   | `max50` largest result · `to10` `to100` `to1000` rounding targets · `nums` `sums`  |
| Answers    | `n4` number of answers · `r4` four rounding answers · `line` number line · `sorted` |

Links are read generously: capitals, underscores, spaces and a trailing full stop are fine, and options a version does not know are skipped. A link that cannot be read at all gets a not-found page instead of silently starting something else. Links in the old `?fm=1&fx=10…` format still open.

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Scripts

| Command           | Description                      |
| ----------------- | -------------------------------- |
| `npm run dev`     | Start development server         |
| `npm run build`   | Production build                 |
| `npm run start`   | Start production server          |
| `npm run lint`    | Run ESLint                       |
| `npm run test`    | Run unit tests (Vitest)          |
| `npm run checks`  | TypeScript + lint checks         |

## Tech Stack

- [Next.js](https://nextjs.org) 16 with Turbopack
- [React](https://react.dev) 19
- [Tailwind CSS](https://tailwindcss.com) 3
- [Vitest](https://vitest.dev) + React Testing Library for unit tests
- [Playwright](https://playwright.dev) for end-to-end tests

## Docker

```bash
docker build -t math-practice .
docker run -p 3000:3000 math-practice
```

## Project Structure

```
app/
├── components/       # Reusable UI components
├── settings/         # Teacher settings page
├── utils/            # Math logic, serialization utilities
├── *Context.tsx      # React context providers (language, theme, test parameters)
├── translations.ts   # i18n translation strings
├── page.tsx          # Main practice page
└── layout.tsx        # Root layout with providers
docs/                 # Implementation plans
e2e/                  # Playwright end-to-end tests
```

## App Icons

The install icons in `public/icons/` and `app/apple-icon.png` are drawn from the mascot. To regenerate them:

```bash
CHROMIUM_PATH=/path/to/chromium node scripts/generate-icons.mjs
```

`CHROMIUM_PATH` is optional; without it Playwright's own browser is used.
