# Megha's Digital Universe

Interactive 3D portfolio of **Maria Megha L**: *Beyond Code. Building What's Next.*

Next.js (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Three.js · React Three Fiber · Drei ·
postprocessing · GSAP · Framer Motion · Lenis · Zustand · Lucide

## Run locally

```bash
npm install
npm run dev          # http://localhost:3000
npm run build && npm start   # production build
```

## What's inside

- **Cinematic intro**: particles converge into a violet singularity, the name is revealed letter by
  letter, and *Enter Experience* triggers a particle burst while the camera dives onto the island.
  Includes Skip Intro and an honest loader that shows the real loading stages.
- **3D world**: a floating island with a central statue (orbiting cards, tech badges, particle
  halo) and seven zones: Experience Towers, Project Lab, Skills Nebula, Achievement Arena,
  Coding Arena, Education Space and Contact Portal.
  - Controls: WASD / arrows to move, Shift to boost, drag to look, scroll to zoom, click the ground
    to move there, click a zone or press **E** nearby to enter, Space for an energy pulse that knocks
    the data blocks around, **M** for the menu, **H** for help, **Esc** to close.
  - Touch devices get a joystick and a pulse button. A minimap lets you click to travel.
- **Classic portfolio**: a fully readable scroll site (hero, about, experience timeline, project
  case studies, skills, achievements, certifications, coding stats, education, contact form).
  In the hero the statue stays the anchor, and scrolling swings the camera and shifts the lighting.
- Sound design is fully procedural (Web Audio), **off by default**, with a visible toggle.
- Respects `prefers-reduced-motion`, uses a lower-quality tier on phones and low-end devices, and
  falls back to the classic site when WebGL isn't available.

## Edit your content

| What | Where |
| --- | --- |
| All text, stats, links, projects, skills, achievements | `src/data/portfolio.ts` |
| Resume PDF | `public/resume/Maria-Megha-L-Resume.pdf` (keep the name or update `profile.resumeUrl`) |
| Profile photo | add `public/images/profile/maria-megha.jpg`, then set `profile.photo` |
| Project screenshots | add to `public/images/projects/`, list them in each project's `screenshots` |
| Real repo / demo links | set `github` / `demo` per project (buttons only appear when set) |
| 3D statue model | see [docs/STATUE-WORKFLOW.md](docs/STATUE-WORKFLOW.md) |
| World layout | `src/components/scene/layout.ts` |

## Contact form

The form validates input on the client **and** on the server (`src/app/api/contact/route.ts`).
It sends email through [Resend](https://resend.com) when these environment variables are set
(see `.env.example`):

```
RESEND_API_KEY=...
CONTACT_TO_EMAIL=you@example.com
CONTACT_FROM_EMAIL=onboarding@resend.dev
```

Without them, the form clearly tells visitors their message was **not** sent and offers a
pre-filled email instead. It never pretends to send.

## Deploy on Vercel

1. Push to GitHub (already connected: `Mariamegha/Portfolio`).
2. On vercel.com: **Add New → Project → Import** the repo. The framework is detected as Next.js.
3. Under *Environment Variables*, add the Resend variables above (optional).
4. Deploy. Later pushes to `main` redeploy automatically.
