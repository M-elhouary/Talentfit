# Home page

## How the page loads

1. `main.tsx` mounts `App` inside React Router's `BrowserRouter`. [main.tsx](../../main.tsx)
2. `App` maps `/` to `Home` and passes it to `PublicLayout` with `isHome` enabled. [App.tsx](../../App.tsx)
3. `PublicLayout` checks the session through `getSession` (`GET /api/v1/auth/session`). Signed-in Talent users go to `/talent/dashboard`. Guests see the landing page once the check finishes. [PublicLayout.tsx](../../layouts/PublicLayout.tsx) · [api.ts](../../services/api.ts)

## How the code is split

| Where | Responsibility |
| --- | --- |
| [Home.tsx](./Home.tsx) | `Home` assembles the hero, practice questions, interview checklist, and sample feedback. `PracticeExample` is a separate component in the same file and owns topic selection. The `practiceExamples` and `checklist` arrays keep the content together above the components. |
| [PublicLayout.tsx](../../layouts/PublicLayout.tsx) | Wraps the page with the navbar, footer, and privacy dialog. Exports `homeFrame` for consistent section widths and `homeScrollReveal` for scroll-triggered animations. |
| [BrandLink.tsx](../../assets/components/BrandLink.tsx) and [ui.ts](../../assets/components/ui.ts) | Provide the shared logo and Tailwind classes for the navbar and primary button. |
| [index.css](../../index.css) | Defines the light and dark theme colors and the `home-reveal` animation. `App` applies the theme and stores the user's preference as `talentfit-theme`. |

## How the sections connect

- **Start practicing** links to `#practice-example`. **Create account** uses React Router to open `/sign-up`. The footer links to the practice example and `#practice-tips`, and opens the privacy dialog with `showModal()`. [Home.tsx](./Home.tsx) · [PublicLayout.tsx](../../layouts/PublicLayout.tsx)
- **Practice questions** start with React. Clicking a topic updates the selected item in `PracticeExample`. The filename, question, code, and explanation all come from that item. The explanation uses a native `<details>` keyed by topic, so it closes when the topic changes. Code snippets and sample feedback are local content. [Home.tsx](./Home.tsx)
- **Reveal animations** use a staggered entrance for the hero. The checklist, feedback, and footer start with `data-home-reveal="pending"`. The layout's `IntersectionObserver` changes the value to `visible` as each section enters the viewport. Tailwind's `motion-safe` variant respects reduced-motion preferences. [Home.tsx](./Home.tsx) · [PublicLayout.tsx](../../layouts/PublicLayout.tsx) · [index.css](../../index.css)
