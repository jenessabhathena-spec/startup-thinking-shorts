# Startup thinking, in 30 seconds

Short animated explainers about startup thinking, built from code and the
[Startup Business Guide](https://github.com/SixArm/startup-business-guide) topics.

- `first-principles/` the first film (16:9 canvas animation rendered frame by frame)
- `automation/` the system that makes and posts one new vertical Reel on a schedule

## Format: vertical 9:16 Reels

The first four shorts (`v1`) are 16:9. The standard from now on is a **9:16, 1080x1920, 20-30 s Reel** in a poster / neo-brutalist look: blue `#2433FF`, cream `#FFF3DC`, yellow `#FFE23B`, ink `#0C0C14`, red `#FF5A3C` only for wrong marks; Arial Black + Segoe UI Bold + Georgia Italic; slammed type stacks with hard offset shadows, stamps and wipes; text kept inside x 72..930, y 250..1490 so Instagram's UI never covers it. The full spec lives in `automation/ideas.json` under `reel_standard`.

## How the automation works

```
schedule -> daily_run.md: Claude reads ideas.json, picks a NEW idea that builds_on an earlier one
         -> hook-first script -> 9:16 reel built with the motion-reel skill (one render at a time)
         -> 3 critique rounds -> mp4 validated with ffprobe + ffmpeg decode check
         -> caption.md written -> ledger updated
         -> autopost true? host video (public https URL) -> post_instagram.mjs --check -> dry run -> --publish
```

| File | Job |
|---|---|
| `automation/ideas.json` | ledger of every idea (nothing repeats; each new one sets `builds_on`), the `reel_standard` style, and the `candidate_pool` of topics from the guide |
| `automation/daily_run.md` | the full unattended playbook the scheduled Claude run follows |
| `automation/post_instagram.mjs` | Instagram Graph API Reels poster: dry run by default, `--check` verifies the token only, refuses anything but a public https video URL |
| `automation/host_video.md` | options for getting a public URL (GitHub raw URL or Vercel Blob) and their trade-offs |
| `automation/SETUP.md` | step-by-step owner setup (Instagram, Meta app, token, env vars, tests, turning autopost on) and schedule |
| `automation/config.json` | schedule and the `autopost` switch (off until you approve) |
| `automation/cut_shorts.mjs` + `segments.json` | cut the long 16:9 film into the four v1 shorts |
| `ideas/<slug>/` | per-idea script, caption, and notes written by each run |

## Setup for posting

Read `automation/SETUP.md`. In short: an Instagram professional account linked to a Facebook Page, a Meta app with `instagram_content_publish`, a long-lived token, `IG_USER_ID` and `IG_ACCESS_TOKEN` set as environment variables (never committed), then:

```
node automation/post_instagram.mjs --check        # verifies the token, posts nothing
node automation/post_instagram.mjs --video-url https://... --caption "test"   # dry run
```

Keep `autopost: false` until you have approved a few videos by hand. Scheduled runs only work while the Claude desktop app is open on this laptop. Only one render may run at a time.

Cut the four v1 shorts from a rendered film:

```
node automation/cut_shorts.mjs out/first-principles/final.mp4 out/shorts
```
