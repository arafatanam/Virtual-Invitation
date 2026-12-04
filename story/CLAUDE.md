# Storybook Wedding Invitation: how to build a new type

This folder (`story/` in the Virtual-Invitation repo) holds demo versions of an illustrated, scroll-animated wedding invitation (`type-1/`, `type-2/`, …), served by GitHub Pages from `main`. `our-story/` is a separate engine (auto-start, clouds pause) and is not built by these tools. **Run every command below from `story/`**; paths are relative to it. New types are made from an uploaded set of 21 pictures. **When the owner says "build type N" (or "I uploaded the pictures for Dhaka", etc.), follow these steps straight through without asking questions.** Push to `main` directly when done. Commit messages end with the attribution line the session gives (currently `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`).

## The planned types

| Type | Slug | Prompt | Uploads | Landing-page line |
|---|---|---|---|---|
| 3 | `dhaka` | `prompts/type-3-dhaka.md` | `uploads/type-3-dhaka/` | Old Dhaka lane, rickshaw ride, rooftop pavilion over the river |
| 4 | `chattogram` | `prompts/type-4-chattogram.md` | `uploads/type-4-chattogram/` | Hillside lane above the sea, sampan, hilltop pavilion |
| 5 | `sylhet` | `prompts/type-5-sylhet.md` | `uploads/type-5-sylhet/` | Tea-garden hill town, clear river, tea-estate veranda |
| 6 | `lantern` | `prompts/type-6-lantern.md` | `uploads/type-6-lantern/` | Lantern-lit lane, floating lanterns, sky-lantern night |

The pictures are numbered by their image number in the prompt (`1.jpg` … `21.jpg`). Image 1 (character sheet) is not shipped; image 17 is a landscape strip.

| # | Shipped as | # | Shipped as | # | Shipped as |
|---|---|---|---|---|---|
| 2 | `cover` | 9 | `a6` (her close-up) | 16 | `d2` (arrival, close) |
| 3–7 | `a1`–`a5` (the lane, golden → night) | 10–12 | `b1`–`b3` (room, envelope → card) | 17 | `garland` (cut-out) |
| 8 | `a5b` (her balcony, closer) | 13 | `c1` (journey from above) | 18 | `couple` (walking cut-out) |
| | | 14 | `boat` (vehicle cut-out) | 19–21 | `g1`, `g1b`, `g2` (swing: empty, standing, sitting) |
| | | 15 | `d1` (arrival, far) | | |

Every new type uses the Type 2 engine and text (copied from `type-2/` on the first build): the opening button, Kesariya, the same timing, the demo names shared by every invitation in the repo (Ayaan & Aisha), parents, events, calendar files in `cal/`. Only the pictures and the measurements change.

## Steps

**1. Local server.** Check `curl -s -o /dev/null -w "%{http_code}" http://localhost:8766/` gives 200; if not, start `python -m http.server 8766` from `story/` in the background (make sure port 8766 is not held by an older server for another folder: `curl -s http://localhost:8766/ | grep -c type-1` must be ≥ 1).

**2. Build.** `python tools/build.py <N> <slug>`. It copies `type-2/` to `type-<N>/` the first time (never overwrites it later), crops any plain light band Gemini left along an edge (crop sets that cross-fade into each other are cropped together so they stay aligned), exports `type-<N>/img/*.webp`, cuts out 14, 17 and 18, and writes previews and measuring grids to `_work/type-<N>/` (git-ignored). Read its report:
- a band crop: fine, nothing to do;
- `NOT aligned`: two pictures of one cross-fade group differ (Gemini moved something). Carry on, then tell the owner which number to regenerate;
- a cut-out touching an edge: for 18 on the right, run again with `--fade-right` (tapers the hem into a soft tail). Otherwise carry on and tell the owner to regenerate that picture with a margin.

Then look at `_work/type-<N>/sheet.jpg` (all pictures) and `cut_14.jpg`, `cut_17.jpg`, `cut_18.jpg` (cut-outs on green: no white left between the couple or inside the vehicle, no fabric eaten away).

**3. Measure.** Every value is a fraction of the painting (x across, y down, 0 to 1). The grids in `_work/type-<N>/` are labelled with those fractions (red x lines, blue y lines): `m_b3_card.jpg`, `m_a5.jpg`, `m_a5b.jpg`, `m_a6.jpg`, `m_c1.jpg`, `m_g1b.jpg`. Zoom anywhere with `python tools/grid.py <N> <picture> x0 y0 x1 y1 step` (writes `_work/type-<N>/grid_<picture>.jpg`). Write the values to `type-<N>/measure.json` (format at the top of `tools/apply.py`; `.62` style numbers are fine):
- **`cardq`**: the four corners of the blank card in `b3`: top-left, top-right, bottom-right, bottom-left. If her thumb hides a corner, extend the two card edges to where they meet.
- **`thumb`**: zoom to about .08 wide around the thumb tip, step .01. Trace 12–16 points around the part of her thumb that lies in front of the card: start below the card on the thumb's left side, go up its left edge, over the tip, down its right edge, and end below the card again. (It is drawn over the inked card; extra hand below the card does no harm.)
- **`face_a5`, `face_a5b`, `face_a6`**: zoom on her face in each (about .1 wide in `a5`, .12 in `a5b`, .24 in `a6`). Point = x of her nose, y halfway between the eye line and the mouth.
- **`push1`, `push2`**: eye-to-eye distance in `a5b` ÷ in `a5`, and in `a6` ÷ in `a5b` (typically 1.7–1.9 and 2.0–2.4).
- **`dive`**: a point in the lit room behind and above her head in `a6`, not on her face; the camera flies into it.
- **`river`**: in `m_c1.jpg`, for y = 0, .1, … 1 read where the water (or the lane, for Dhaka) starts and ends; the centre is their average. Give `[[y, x], …]`. The vehicle follows this line and turns with it.
- **`horizon`**: in `g1b`, the y of the sea, far bank or hill line behind the couple; the walk vanishes toward it.
- **`walk_end`**: where the couple stand in `g1b`: `x` = centre of their outline (his outer sleeve to the end of her train), `feet` = their lowest point (usually the hem of her train), `height` = lowest point minus the top of his head. Check with `python tools/overlay.py <N>` → `_work/type-<N>/overlay.jpg`: the walking cut-out is laid half-transparent over `g1b` and must sit exactly on the couple with no double image. Adjust with `python tools/overlay.py <N> x feet height` until it does, then put those numbers in the file.
- **`boat_height`**: the vehicle's height on screen as a fraction of the frame, .34 for a boat; .30–.32 for the Dhaka rickshaw so it stays inside the lane.

Then `python tools/apply.py <N>` writes them into `type-<N>/js/main.js` (it can be run again after any change).

**4. Check.** `bash tools/shots.sh <N> all 0 2.0 2.9 3.6 4.3 5.0 7.6 8.2 9.8 10.4 11.2 12.3 13.9 14.6 15.4 16.0 17.4` and look at `_work/type-<N>/all_sheet.jpg`:

| dp | What must be true |
|---|---|
| 0 | Names over a calm sky, no blank band at the top |
| 2.0, 2.9 | Night lane; she's at her window; the parents' names are readable |
| 3.6, 4.3, 5.0 | The push goes lane → balcony → close-up with her face staying put on screen, no painting edge showing |
| 7.6, 8.2 | The inked card sits exactly on the blank card, her thumb in front of it; then the journey picture inside the card |
| 9.8, 10.4 | The vehicle is inside the river / lane and turned along it |
| 11.2, 12.3 | The arrival: far, then close |
| 13.9, 14.6 | The couple walk in, feet on the floor, shrinking toward the swing |
| 15.4, 16.0 | Standing before the swing (no jump from 14.6), then sitting |
| 17.4 | The events list and "Watch again" |

For a closer look at one moment, shoot just that dp. Headless Edge can't go narrower than about 490 px and doesn't run the autoplay, which is why the shots are 500 × 1082 and jump straight to a position.

**5. Link preview.** `bash tools/og.sh <N>` → `type-<N>/img/og.jpg`.

**6. Landing page and README.** In `index.html` add `<a class="main" href="type-<N>/"><b>Type N</b><span>…</span></a>` after the last type (the line from the table above) and add the type to the meta description and `og:description`. In `README.md` (this folder's, and the story table in the repo-root `README.md`) add the type's row to the table (folder, description, link).

**7. Publish.** `git add -A`, commit ("Type N: <theme>" plus a short body), `git push origin main`. Then trigger and wait for Pages: `gh api -X POST repos/arafatanam/Virtual-Invitation/pages/builds`, poll `gh api repos/arafatanam/Virtual-Invitation/pages/builds/latest -q .status` until `built`, and confirm `https://arafatanam.github.io/Virtual-Invitation/story/type-<N>/` returns 200 and serves the new `js/main.js`.

**8. Report** to the owner: the link, what was fixed automatically (bands, cut-outs), and any picture that should be regenerated and why.

## Timeline reference (Type 2 engine)
Positions are screens of scrolling (`dp`), 0 to 17.4; `#settle&dp=7.3` jumps there, `#og` shows the link-preview layout.
0 lane, names · 0.4–2.2 golden → night · 2.2 she appears, parents' names · 3.2 push to her balcony · 4.1 to her close-up · 5.5 into the room · 6.0 room, envelope → card · 7.4 the card is inked · 7.7 its picture opens · 8.2 fly into it · 9.0–11.0 the journey · 10.8 arrival · 12.9 the pavilion, they walk in · 14.95 standing · 15.45 sitting · 16.2 the events.

## Things to know
- Gemini sometimes leaves an ivory band along the top of some pictures. When the rest of the picture is unchanged, the build crops it off the whole cross-fade group. Never repaint the band from another picture: the tops are drawn differently and it ghosts.
- The cut-outs remove the white paper connected to the edge and neutral-white pockets enclosed by the figure (ivory clothes are warmer and stay).
- `tools/apply.py` fails loudly if `type-<N>/js/main.js` no longer has one of the lines it edits; don't hand-edit those lines.
- GitHub Pages sometimes doesn't build after a push; the POST above starts it.
- Music (Kesariya) is copyrighted: fine for demos, but a sold invitation needs licensed music.
