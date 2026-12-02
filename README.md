# BTB — Becoming the Best

Live: https://becomingthebest.vercel.app

A static site: home, four pillar pages (Brain, Behaviour, Looks, Body), a blog, and a searchable protocol library.
Two looks (dark and light) switch with the button in the header.

## How it deploys

Pushing to the `main` branch of GitHub (kzgerman5-prog/btb) redeploys automatically on Vercel.
During the deploy, `scripts/build.sh` copies the site into `dist/` and downloads the photos listed in
`images.txt` from Unsplash into `dist/img/`, so the live site serves its own copies.

## Files

| File | What it is |
| --- | --- |
| `index.html` | Home |
| `brain.html`, `behaviour.html`, `looks.html`, `body.html` | The four pillars |
| `blog/` | Blog index and posts |
| `protocols.html` | All 700 methods, searchable |
| `styles.css` | Styles for both looks |
| `main.js` | Look toggle, Beginner filter, calculators, library search |
| `images.txt` | Photo list (name + Unsplash photo id) |
| `og.png` | Image shown when the link is shared |

## Previewing locally

Photos only appear after the build step. Run `bash scripts/build.sh`, then `npx serve dist`.
