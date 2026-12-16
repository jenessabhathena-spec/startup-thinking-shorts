# Scheduled run: one new short video

You are running unattended on a schedule. Work in the repo root. Do exactly this:

1. **Pick the idea.** Read `automation/ideas.json`. Choose ONE new idea that (a) is not already in `ideas` by slug or meaning, (b) builds on an existing idea (set `builds_on`), and (c) comes from `candidate_pool` or the Startup Business Guide topics. Add it to `ideas` with status `planned`.
2. **Write it.** A 20-45 s script and shot list in `ideas/<slug>/script.md`, reusing the series look in `ideas.json` (`style`). Open with a hook in the first 2 s. Mark any number or claim from outside the repo with "verify".
3. **Build it.** Scaffold a new film with the motion-reel skill, reuse the helpers and palette from `first-principles/film.js`, render 16x9, run the contact-sheet critique at least twice, fix the three worst problems each round.
4. **Caption.** Write `ideas/<slug>/caption.md`: one-line hook, two short lines of value, a question, 3-5 hashtags. Credit the Startup Business Guide when its page was used.
5. **Record.** Set the idea's status to `rendered` and save the final path.
6. **Stop before posting** unless `automation/config.json` has `"autopost": true`. When it is false, write a note saying the video is waiting for approval. When true, host the file at a public URL, then run `node automation/post_instagram.mjs --video-url <url> --caption "<caption>" --publish`.

Never put tokens or account IDs in files or chat. They come from environment variables.
