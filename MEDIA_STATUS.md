# Media Library Status & Future Plans

## Current Library

- **Total installed**: 427 items in `static/posters/` and `shared/poster-data.ts`
- **Movie posters (`kind: 'movie'`)**: 324 (`m001`–`m324`)
  - 196 from the initial Wikipedia batch (`scripts/download-posters.mjs`)
  - 39 recovered from `retry-*` files (`scripts/retry-posters.mjs` reconciled by `scripts/fetch-more-movies.mjs`)
  - 89 new films added via `scripts/fetch-more-movies.mjs`
- **Album covers (`kind: 'album'`)**: 103 (`a001`–`a103`)
  - Downloaded via the iTunes Search API (`scripts/fetch-albums.mjs`, 600×600px artwork)

## Game & UI Support

- **Deck selector**: Players can choose **Mixed**, **Movies**, or **Albums** in `Menu.svelte` (passed through `RoomSettings.category` for both local and online rooms).
- **Decoy matching**: `makeChoices()` in `shared/posters.ts` selects decoys from the same `kind` (`movie` vs `album`) and prefers nearby release years.
- **Framing**: `UnblurRenderer` in `src/lib/game/unblur.ts` uses `cover` for movie posters and `contain` (fit) for album covers inside the 480×720 frame so square album art is never cropped.
- **Labels**: Album choices display the album title only (e.g., `Abbey Road`).

## Known Gaps (Failed / Missed in Latest Run)

- **Albums (44 missed/403)**: Logged in `albums/manifest.json` (`failed`), mostly due to iTunes CDN `HTTP 403` rate-limiting or title/artist mismatch (e.g. *The Dark Side of the Moon*, *Nevermind*, *OK Computer*, *Exile on Main St.*, *Blonde*).
- **Movies (11 missed/failed)**: Logged in `posters/manifest.json` (`failed`) — *Roman Holiday*, *The Graduate*, *Rosemary's Baby*, *Saturday Night Fever*, *Platoon*, *Point Break*, *The Fifth Element*, *Amélie*, *Hot Fuzz*, *Soul*, and *Spider-Man: Across the Spider-Verse* (matched *Beyond the Spider-Verse* as duplicate).

## How to Add or Refresh Media

1. **Movies**: Add `[title, year]` entries to `scripts/fetch-more-movies.mjs` and run `node scripts/fetch-more-movies.mjs`.
2. **Albums**: Add `[title, artist, year]` entries to `scripts/fetch-albums.mjs` and run `node scripts/fetch-albums.mjs`.
3. **Install**: Run `npm run posters` (`node scripts/install-posters.mjs`) to sync `posters/` and `albums/` into `static/posters/` and regenerate `shared/poster-data.ts`.

## Future Plans

- **Album fallback & retry script**: Add a retry/fallback script (using Wikipedia `pageimages` or MusicBrainz Cover Art Archive) to recover the 44 albums that hit iTunes `HTTP 403` or `MISS`, then expand to 200+ albums.
- **Movie retry**: Re-run a targeted retry for the 11 missed films (e.g. explicit Wikipedia page titles like `Amélie` or `The Graduate (film)`).
- **Reveal metadata**: Optionally display the artist name below the album title on the reveal card (`Race.svelte`) while keeping the 4 choices as album titles only.
- **Image QA**: Spot-check newly fetched posters/covers for any mis-matched editions (e.g. soundtrack vs. film poster) or low-contrast thumbnails.
