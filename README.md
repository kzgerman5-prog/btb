# BTB — Becoming the Best

A static website with five pages: Home, Brain, Behaviour, Looks and Body. No build step and no dependencies.

## Files

| File | What it is |
| --- | --- |
| `index.html` | Home: manifesto, why BTB, the four pillars, the rules |
| `brain.html` | Pillar 01: brain-training routine, tools, evidence, supplements |
| `behaviour.html` | Pillar 02: inner-control training, discipline, speaking, presence, social, family |
| `looks.html` | Pillar 03: skin, even tone, hair, beard, grooming, face, style |
| `body.html` | Pillar 04: sleep, exercise, diet, hydration, supplements, South Asian health, sports |
| `404.html` | Page-not-found page |
| `styles.css` | Shared styles for every page |
| `main.js` | Mobile menu, light/dark switch, copy buttons, table-of-contents highlighting |
| `vercel.json` | Vercel settings (clean URLs like `/brain` instead of `/brain.html`) |

## Deploy to Vercel

### Option A: Vercel CLI (fastest)

You need Node.js installed. In a terminal, from this folder:

```
npx vercel login
npx vercel
npx vercel --prod
```

The first `npx vercel` asks a few questions. Accept the defaults; there is no build command and the output directory is the folder itself. `--prod` gives you the live URL.

### Option B: GitHub + Vercel dashboard

1. Create a new GitHub repository and upload every file in this folder.
2. Go to vercel.com, choose **Add New → Project**, and import the repository.
3. Leave Framework Preset as **Other**, no build command, then **Deploy**.

Every push to the repository redeploys the site automatically.

## Editing

Each page is plain HTML. To change text, open the page in any editor and edit it. The header and footer are repeated in each page, so a change there needs making in all five pages.

## Preview locally

Pages use links like `/brain`, which need a local server rather than double-clicking the file:

```
npx vercel dev
```

or

```
npx serve .
```
