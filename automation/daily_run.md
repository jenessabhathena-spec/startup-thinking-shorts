# Scheduled run: one new vertical Reel

You are running unattended on a schedule. Work from the repo root (`first-principles-video`). Follow every step in order. If a step fails twice, stop, write the reason to `ideas/<slug>/RUN_NOTES.md`, set the idea's status to `failed` in the ledger, and do not post.

## HARD RULES
- **Only one render process at a time.** Before any `node` render or `ffmpeg` encode, check that none is already running (Windows: `Get-Process node,ffmpeg -ErrorAction SilentlyContinue`; also check for lock file `out/.render.lock`). If one is running, wait and re-check every 60 s for up to 30 min, then abort the run. Create `out/.render.lock` before rendering and delete it after, even on failure. Never run two renders in parallel, and never write into another film's folder (a parallel render once corrupted a file).
- Commit nothing. Do not run `git add/commit/push`; the owner publishes.
- Never put tokens or account IDs in files or chat. They come from environment variables only.
- Do not touch existing films: `first-principles/`, `reel-first-principles/` (read only), existing `out/` files.

## 1. Read the ledger and pick a unique idea
Read `automation/ideas.json` (`ideas`, `candidate_pool`, `reel_standard`).
An idea is **unique** only if ALL are true:
1. Its slug is not already in `ideas`.
2. Its title and hook do not mean the same thing as any existing idea (compare meaning, not just words; a "remake" of the same concept is not unique unless the angle is clearly different).
3. It is not an entry marked `failed` more than once.
4. It teaches ONE concept, taken from `candidate_pool` or from a real topic page in `../startup-business-guide/index.md` (read the topic page's `.md` for facts).

It must **build on** something already made: choose an existing idea with status `rendered` (or `v2` reel) that this one extends (a deeper example, the next step, a contrast, a misuse). Prefer ideas whose `builds_on` target has been extended least. Set `builds_on` to that slug and make the first line of the script reference the link ("Last time: ...").
Append the idea to `ideas` with `status: "planned"`, `version: "v2"`, `format: "9:16"`, `builds_on`, `hook`, and remove it from `candidate_pool` if it came from there. Create `ideas/<slug>/`.

## 2. Write the script (`ideas/<slug>/script.md`)
20-30 seconds total. Hook-first: the first 2 seconds are a bold claim or question on screen, no logo, no intro. Structure: hook (0-2 s) / tension (2-8 s) / one concrete example with a number or picture (8-20 s) / takeaway stamp (20-26 s) / end card with series name "Startup thinking, in 30 seconds" (26-30 s). Max ~45 words on screen overall, 3-6 words per slam. List per-shot: time, on-screen text, motion, sound hit. Mark any outside number or claim "verify" and verify it, or cut it.

## 3. Build the 9:16 reel
Use the `motion-reel` skill and the `impeccable` design principles.
- Check whether `reel-first-principles/film.js` exists. If it does, reuse its helpers (type stacks, shadows, stamps, wipes, palette) by importing/copying them into `reels/<slug>/` (a NEW folder; never edit the original). If it does not exist, scaffold from the motion-reel skill and build the helpers yourself.
- Spec is in `ideas.json` `reel_standard`: 1080x1920, 30 fps, palette BLUE #2433FF, CREAM #FFF3DC, YELLOW #FFE23B, INK #0C0C14, RED #FF5A3C only for wrong marks; Arial Black + Segoe UI Bold + Georgia Italic; slammed poster type stacks with hard offset shadows, stamps, circle/rect wipes; ALL text inside x 72..930, y 250..1490; synthesized score + SFX on hits; loudness about -14 LUFS.
- Take the lock (HARD RULES), render, release the lock. Output: `out/<slug>/reel.mp4`.

## 4. Critique, three rounds
Render a contact sheet (one frame per 0.5 s plus each hit frame). Each round, list the three worst problems (legibility on a phone, hook strength in the first 2 s, safe-area violations, clutter, dead time, weak contrast, off-palette colour, text popping without easing) and fix all three. Do 3 rounds; re-render each time under the lock. Stop early only if a round finds no real problem.

## 5. Validate the mp4
Run: `ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,duration -of default=nw=1 out/<slug>/reel.mp4` and require 1080x1920, h264 video, AAC audio, duration 20-30 s (hard fail if over 90 s or under 3 s). Then the decode check `ffmpeg -v error -i out/<slug>/reel.mp4 -f null -` which must print nothing. If either fails, re-render once; if it still fails, mark failed and stop.

## 6. Caption
Write `ideas/<slug>/caption.md`: one-line hook, two short lines of value, one question to the viewer, 3-5 hashtags (e.g. #startups #founders #thinking). Credit "Startup Business Guide (SixArm)" when a guide page was used. Under 2200 characters, plain text.

## 7. Update the ledger
Set the idea's `status` to `rendered` and `path` to `out/<slug>/reel.mp4`. Keep `ideas.json` valid JSON (re-parse it).

## 8. Post, gated by `automation/config.json`
Read `automation/config.json`.
- If `"autopost"` is not exactly `true`: do NOT post. Write `ideas/<slug>/WAITING_FOR_APPROVAL.md` saying the video is ready at `out/<slug>/reel.mp4` and stop.
- If `true`: follow `automation/host_video.md` to get a public https URL for the mp4 (the owner's setup determines the method; if no hosting is configured, write the waiting note instead), run `node automation/post_instagram.mjs --check` (must say Token OK), then `node automation/post_instagram.mjs --video-url <url> --caption-file ideas/<slug>/caption.md` (dry run, must print DRY RUN), then the same command with `--publish`. Record the published media id in the ledger entry (`posted: "<id>"`). Post at most ONE Reel per run.
