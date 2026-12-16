# Setup: automatic Instagram posting

Plain-language steps for the account owner. Nothing here posts anything until the last step. Keep every password, token and ID private; do not paste them into chat, files or the repo.

## 1. Switch Instagram to a professional account
Instagram app > Settings > Account type and tools > Switch to professional account (Creator or Business). Free. You can switch back.
Risk: a professional account is public-facing in its category label and insights; nothing else changes.

## 2. Create a Facebook Page and link it
Instagram only allows API posting for accounts linked to a Facebook Page. Create a Page (any name, can be minimal), then in Instagram: Settings > Account center / Linked accounts > link the Page.
Cost: free. Risk: the Page is public unless you restrict it.

## 3. Create a Meta developer app
Go to developers.facebook.com, log in, create an app (type: Business), and add the Instagram API product. Add your own Instagram account as a tester/role if asked.
Cost: free. While the app is in Development mode, it can only post to accounts you own, which is exactly what you want; you do not need app review.

## 4. Find your Instagram account ID
In Graph API Explorer, with your app selected, ask for the linked Instagram business account of your Page. Write the numeric ID somewhere private. This is `IG_USER_ID`.

## 5. Make a long-lived access token
In Graph API Explorer, generate a user token with the permissions `instagram_basic`, `instagram_content_publish`, `pages_show_list`, `pages_read_engagement`, then exchange it for a long-lived token (about 60 days). This is `IG_ACCESS_TOKEN`.
Risk: anyone with the token can post as you. Treat it like a password. Put a reminder in your calendar to renew it before it expires (the `--check` step below tells you when it stops working).

## 6. Set the environment variables
Windows: Start menu > "Edit environment variables for your account" > New. Add `IG_USER_ID` and `IG_ACCESS_TOKEN`. Restart the Claude desktop app afterwards so it sees them.
Cost: free. Risk: variables are readable by programs you run as your user; do not do this on a shared computer.

## 7. Test the token (posts nothing)
```
node automation/post_instagram.mjs --check
```
Expect "Token OK". If you see an error, the message says what to fix.

## 8. Dry run
```
node automation/post_instagram.mjs --video-url https://example.com/x.mp4 --caption "test"
```
Expect "DRY RUN (nothing posted)". Also read `host_video.md` and choose where videos are hosted.

## 9. Approve a few videos by hand first
Let the scheduled run make videos with `autopost` still false (in `automation/config.json`). Watch each one. When you have approved three or four and are happy, change `"autopost": false` to `true`.
Risk: from then on, videos go live on your account without you reviewing them. Turn it back to false any time to stop.

## Recommended schedule
Weekdays at 09:00 local time (5 Reels a week is enough to be consistent without repeating yourself). Create it as a Claude scheduled task that follows `automation/daily_run.md`. A render takes several minutes of laptop CPU/GPU.

Important: scheduled runs only fire while the Claude desktop app is open and the laptop is awake on this machine. If the laptop is asleep or the app is closed at 09:00, the run is skipped or delayed.

## Costs, in short
Meta app, Page, token: free. GitHub hosting: free. Vercel Blob: free tier, then paid. The only real cost is your Claude usage for each daily run.

## Troubleshooting
- Token error code 190: token expired; redo step 5.
- "Media not ready" or fetch failure: the video URL is not public or not a direct mp4; see host_video.md.
- Instagram rejects the video: needs 9:16, 3-90 s, h264 video with AAC audio, under 300 MB.
