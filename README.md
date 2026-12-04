# Virtual Invitation

Interactive wedding invitations, built mobile-first. Each folder is a self-contained static site with no build step and no dependencies to install.

The invitations are in three collections:

- **`desi/`**: Bangladeshi and South Asian Muslim weddings.
- **`western/`**: classic Western-style weddings.
- **`story/`**: illustrated, scroll-animated story invitations, plus the prompts and tools for the next story types.

## Demo details (the same in every invitation)

| | |
|---|---|
| Couple | **Ayaan & Aisha** (Ayaan Rahman & Aisha Chowdhury where a surname is needed) |
| Families | Ayaan, son of Mr Rafiq Rahman & Mrs Nasreen Rahman · Aisha, daughter of Mr Kamal Chowdhury & Mrs Farhana Chowdhury |
| Holud | Thursday, 11 February 2027 · 4 pm · Ivory Garden Courtyard, Lake Road, Gulshan, Dhaka · women in burnt orange or terracotta, men in white Panjabi |
| Wedding / Reception | Saturday, 13 February 2027 · 7 pm · The Grand Pearl Ballroom, Banani, Dhaka |
| Walima | Monday, 15 February 2027 · 8 pm · Rosewood Lawn, Dhanmondi, Dhaka |
| Reply by | 15 January 2027 |

Single-day invitations (the Western ones) use the Wedding / Reception date and venue.

## Desi collection

| # | Invitation | Live link | What happens |
|---|---|---|---|
| 06 | Gaye Holud | [open](https://arafatanam.github.io/Virtual-Invitation/desi/06-holud/) | Holud only. A bright daytime design with blooming 3D marigolds, swinging garland ropes and turmeric splashes on every tap. |
| 10 | Gold Foil (royal) | [open](https://arafatanam.github.io/Virtual-Invitation/desi/10-gold-foil/) | A luxury stationery suite. Break the gold seal and the card slides out of an emerald envelope. The gold foil catches the light as you tilt your phone, and the remaining cards are dealt out as you scroll. |

## Western collection

| # | Invitation | Live link | What happens |
|---|---|---|---|
| 01 | Stardust | [open](https://arafatanam.github.io/Virtual-Invitation/western/01-stardust/) | An invitation written in stars, with bloom-lit 3D starfields for each chapter. |
| 03 | Garden | [open](https://arafatanam.github.io/Virtual-Invitation/western/03-garden/) | Break the wax seal on an envelope; petals and butterflies drift over a rose arch. |
| 10 | Disco | [open](https://arafatanam.github.io/Virtual-Invitation/western/10-disco/) | Neon sign, mirror ball and a dance floor that lights up on tap. |
| 11 | Curtain | [open](https://arafatanam.github.io/Virtual-Invitation/western/11-curtain/) | A draped stage opens on tap and re-dresses itself for each celebration as you scroll (Three.js). One-event versions: [holud](https://arafatanam.github.io/Virtual-Invitation/western/11-curtain/holud/), [reception](https://arafatanam.github.io/Virtual-Invitation/western/11-curtain/reception/), [walima](https://arafatanam.github.io/Virtual-Invitation/western/11-curtain/walima/). |

## Story collection

| Invitation | Live link | What happens |
|---|---|---|
| All story types | [open](https://arafatanam.github.io/Virtual-Invitation/story/) | Landing page. |
| Type 1 | [open](https://arafatanam.github.io/Virtual-Invitation/story/type-1/) | Old-town lane with a domed skyline, a palace ghat, and a marble pavilion. |
| Type 2 | [open](https://arafatanam.github.io/Virtual-Invitation/story/type-2/) | Seaside lane with the sun setting into the sea, river steps, and a swing by the sea. |
| Our Story | [open](https://arafatanam.github.io/Virtual-Invitation/story/our-story/) | An ivory illustrated film that plays by itself, with the families written on a bank of clouds. |

Types 3 to 6 (Dhaka, Chattogram, Sylhet, Lantern night) are planned. Their Gemini prompts are in `story/prompts/`, the pictures go in `story/uploads/type-N-<slug>/`, and `story/CLAUDE.md` has the full build procedure ("build type N").

## Folder layout

```
desi/ and western/<0X-name>/
  index.html     ← all the text (names, dates, venues, events)
  css/style.css  ← colours and fonts (design tokens at the top, in :root)
  js/main.js     ← animation, countdown date, RSVP handling, music
  vendor/        ← three.js add-ons (where used) + music.js (music generated in code)
story/
  type-N/        ← one story type (index.html, css, js, img, audio)
  our-story/     ← the self-playing story film
  cal/           ← "Save the date" calendar files shared by the story types
  prompts/ uploads/ tools/ CLAUDE.md  ← for building the next types
```

## Editing details

- **Text:** edit `index.html`.
- **Countdown:** in `js/main.js`, search for `new Date('20` (or `START` in `western/11-curtain`).
- **Calendar and map buttons:** update the `href` links in `index.html`, and the `.ics` files in `story/cal/` and `western/11-curtain/cal/`.
- **Names drawn on canvas:** `western/01-stardust` — `nameLines` and `dateLines` in `js/main.js`.
- **Link previews:** `story/*/img/og.jpg` and `western/11-curtain/og*.jpg` show the names; recapture them after a change (open the page with `#og` at 1200 × 630).

## RSVP

The forms validate input and play their thank-you animations, but **they don’t send replies anywhere yet**. To make them save replies, find the `// NOTE: connect a form backend here` comment in each `main.js` and post the reply from there to Google Forms, Formspree, Supabase or a similar service.

## Running locally

Serve the repo root with any static server, for example `python -m http.server`, and open a folder. Open the links on a phone with the sound on; every invitation starts with a tap, because browsers only allow audio after the user interacts with the page.

## Deploying

GitHub Pages serves the site from the root of the `main` branch. Pushing to `main` redeploys it automatically within a minute or two.
