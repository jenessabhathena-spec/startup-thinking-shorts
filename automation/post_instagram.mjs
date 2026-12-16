// Publish a Reel via the Instagram Graph API. DRY RUN unless --publish is passed.
// Usage: node automation/post_instagram.mjs --video-url https://... --caption "text" [--publish]
//
// Needs (set as environment variables, never commit them):
//   IG_USER_ID       the Instagram professional account's numeric ID
//   IG_ACCESS_TOKEN  a long-lived token with instagram_content_publish
// The Graph API pulls the video from a PUBLIC https URL, so the file must be hosted first.
const args = process.argv.slice(2);
const get = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const videoUrl = get('--video-url'), caption = get('--caption') ?? '', publish = args.includes('--publish');
const { IG_USER_ID, IG_ACCESS_TOKEN } = process.env;
const G = 'https://graph.facebook.com/v21.0';

if (!videoUrl) { console.error('--video-url is required'); process.exit(1); }
if (!publish) { console.log('DRY RUN. Would post:', { videoUrl, caption }); process.exit(0); }
if (!IG_USER_ID || !IG_ACCESS_TOKEN) { console.error('Set IG_USER_ID and IG_ACCESS_TOKEN first.'); process.exit(1); }

const call = async (path, body) => {
  const r = await fetch(`${G}/${path}`, { method: 'POST', body: new URLSearchParams({ ...body, access_token: IG_ACCESS_TOKEN }) });
  const j = await r.json(); if (!r.ok) throw new Error(JSON.stringify(j)); return j;
};
const status = async (id) => (await (await fetch(`${G}/${id}?fields=status_code&access_token=${IG_ACCESS_TOKEN}`)).json()).status_code;

const { id } = await call(`${IG_USER_ID}/media`, { media_type: 'REELS', video_url: videoUrl, caption });
for (let i = 0; i < 40; i++) { const s = await status(id); if (s === 'FINISHED') break; if (s === 'ERROR') throw new Error('container failed'); await new Promise((r) => setTimeout(r, 5000)); }
const out = await call(`${IG_USER_ID}/media_publish`, { creation_id: id });
console.log('published', out);
