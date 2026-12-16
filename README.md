# Startup thinking, in 30 seconds

Short animated explainers about startup thinking, built from code and the
[Startup Business Guide](https://github.com/SixArm/startup-business-guide) topics.

- `first-principles/` the first film (canvas animation rendered frame by frame)
- `automation/` the system that makes and posts one new short on a schedule

## How the automation works

```
schedule -> daily_run.md (Claude picks a NEW idea that builds on ideas.json)
         -> script + film built and critiqued -> caption written
         -> ledger updated -> (autopost? host video -> post_instagram.mjs)
```

| File | Job |
|---|---|
| `automation/ideas.json` | ledger of every idea, so nothing repeats; each new one `builds_on` an old one |
| `automation/daily_run.md` | the instructions the scheduled Claude run follows |
| `automation/cut_shorts.mjs` + `segments.json` | cut the long film into the short videos |
| `automation/post_instagram.mjs` | publish a Reel with the Instagram Graph API (dry run by default) |
| `automation/config.json` | schedule and the `autopost` switch (off until you approve) |

## Setup for posting

1. An Instagram **professional** account linked to a Facebook Page, and a Meta app with `instagram_content_publish`.
2. Set `IG_USER_ID` and `IG_ACCESS_TOKEN` as environment variables. Never commit them.
3. Videos must be at a public https URL for the API to fetch them.
4. Keep `autopost: false` until you've approved a few videos by hand.

Cut the four shorts from a rendered film:

```
node automation/cut_shorts.mjs out/first-principles/final.mp4 out/shorts
```
