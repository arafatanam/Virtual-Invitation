# Story invitations

Demo versions of an illustrated, scroll-animated wedding invitation, built phone-first and served by GitHub Pages from `main` of the Virtual-Invitation repo. Everything here lives in `story/`; run the tools from this folder.

| Folder | What it is | Link |
|---|---|---|
| `story/` | Landing page that links to every story type | https://arafatanam.github.io/Virtual-Invitation/story/ |
| `type-1/` | **Type 1**: old-town lane with a domed skyline, a palace ghat, and a marble pavilion with a domed view | https://arafatanam.github.io/Virtual-Invitation/story/type-1/ |
| `type-2/` | **Type 2**: seaside lane with the sun setting into the sea, plain river steps, and a swing by the sea | https://arafatanam.github.io/Virtual-Invitation/story/type-2/ |
| `our-story/` | **Our Story**: an ivory, illustrated film that starts by itself (about 70 s), with the families written on a bank of clouds. Its own engine, not built by `tools/` | https://arafatanam.github.io/Virtual-Invitation/story/our-story/ |

## Coming next: Types 3 to 6
| Type | Theme | Prompt for Gemini | Upload the 21 pictures to |
|---|---|---|---|
| 3 | Dhaka: Old Dhaka lane, rickshaw ride, rooftop pavilion over the river | `prompts/type-3-dhaka.md` | `uploads/type-3-dhaka/` |
| 4 | Chattogram: hillside lane above the sea, sampan, hilltop pavilion | `prompts/type-4-chattogram.md` | `uploads/type-4-chattogram/` |
| 5 | Sylhet: tea-garden hill town, clear river, tea-estate veranda | `prompts/type-5-sylhet.md` | `uploads/type-5-sylhet/` |
| 6 | Lantern night: lantern-lit lane, floating lanterns, sky lanterns | `prompts/type-6-lantern.md` | `uploads/type-6-lantern/` |

- Make the pictures one per reply in prompt order, with the couple photo attached, and name them `1.jpg` to `21.jpg` by their image number.
- Then ask Claude to "build type 3" (and so on). The full procedure is in `CLAUDE.md`; the scripts are in `tools/`:
  - `build.py` prepares the pictures (crops stray bands, cut-outs, WebP export) and creates the type's page;
  - `apply.py` writes the measured positions into the page;
  - `grid.py` and `overlay.py` help with measuring;
  - `shots.sh` and `og.sh` take the check screenshots and the link preview.

## How it plays
- Each type is one continuous timeline, driven by the scroll position.
- After "Open the invitation" it plays itself, about 1 minute end to end.
- Touching or scrolling hands control to the guest; it resumes 1.5 s after they let go.
- If a picture hasn't arrived yet, the autoplay waits just before its scene (at most 8 s).
- The events list is the last section, with a "Watch again" button.
- The story:
  1. The lane, from golden hour to night.
  2. The blessings with the parents' names.
  3. A camera push to the bride at her balcony, then into her room.
  4. The card in her hand.
  5. A fly-through into the card's picture, onto the river with the couple's boat.
  6. The ghat at night.
  7. The pavilion: the couple walk in and sit on the swing.
  8. The celebrations.

## Customising for a couple
- **Text:** names, parents, events, dates, venues, map and calendar links are in each type's `index.html`.
- **Calendar files:** the iPhone "Save the date" files are in `cal/`.
- **Paintings:** go in `<type>/img/`, as WebP at 1080 × 1935.
- **Measurements:** the positions the camera relies on are constants near the top of `<type>/js/main.js`. They are fractions of the painting:
  - `CARDQ` and `THUMB`: the card in her hand.
  - The landmarks `a`, `b` and `c`: the bride in the lane, at her balcony and in the close-up.
  - The doorway dive point.
  - `RIV`: the river's centre line.
  - The walk's horizon and end point.
- **Music:** `<type>/audio/kesariya.mp3`, looping. The page falls back to a built-in synthesized tune if the file is missing.

## Test hooks
- Append `#settle&dp=7.3` to a type's URL to jump to that point on the timeline (positions are in screens of scrolling, 0 to 17.4).
- Append `#og` for the link-preview layout.
