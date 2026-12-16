# Getting a public URL for the video

Instagram does not accept an uploaded file. It downloads the Reel from a **public https URL** you give it, so every video must be hosted somewhere first. This page only explains the options; it does not do anything.

## Option A: GitHub raw URL (recommended to start)

Commit the mp4 into the public repo `jenessabhathena-spec/startup-thinking-shorts`, for example at `reels/<slug>.mp4`. The URL is:

`https://raw.githubusercontent.com/jenessabhathena-spec/startup-thinking-shorts/main/reels/<slug>.mp4`

Pros: free, no new account, you already have it, every video is versioned.
Cons:
- Repo is public, so anyone can see and download every file (fine here, these are public videos anyway).
- Files over 100 MB are rejected by GitHub; a 30 s 1080x1920 Reel is normally 5-25 MB.
- Each video permanently grows the repo history.
- raw.githubusercontent.com is rate limited and sometimes slow; Instagram occasionally fails to fetch on the first try (the poster script retries and tells you).
- The commit and push must happen before posting, and it needs your GitHub login on this laptop.

## Option B: Vercel Blob

Upload to a Vercel Blob store (public access) and use the URL it returns.

Pros: built for serving files, fast, repo stays small, you can delete old videos.
Cons:
- Needs a Vercel account and a Blob store, plus a Blob token kept as an environment variable (another secret to protect).
- Free tier has storage and transfer limits; heavy use can cost money.
- One more service to maintain.

## Which one

Start with Option A. Move to Option B if the repo gets heavy or Instagram fetch errors become frequent.

## Rules for either option

- The URL must open in a logged-out browser window and play the video directly.
- It must end in a real video (content-type video/mp4). Share-page links do not work.
- After Instagram reports the post as published, the file can stay or be removed.
- Never host anything you would not want public.
