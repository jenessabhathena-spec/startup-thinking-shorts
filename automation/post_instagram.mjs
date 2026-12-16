// Publish a Reel via the Instagram Graph API. DRY RUN unless --publish is passed.
//
// Usage:
//   node automation/post_instagram.mjs --check
//   node automation/post_instagram.mjs --video-url https://... --caption "text"            (dry run)
//   node automation/post_instagram.mjs --video-url https://... --caption-file ideas/x/caption.md --publish
//   node automation/post_instagram.mjs --video-file out/x.mp4 --video-url https://... (file is only sanity-checked locally;
//        the API still fetches the PUBLIC https URL, see automation/host_video.md)
//
// Credentials come ONLY from environment variables (never from flags or files):
//   IG_USER_ID       the Instagram professional account's numeric ID
//   IG_ACCESS_TOKEN  a long-lived token with instagram_content_publish
// The token is never printed.
import { existsSync, statSync, readFileSync } from 'node:fs';

const args = process.argv.slice(2);
const get = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const has = (k) => args.includes(k);
const { IG_USER_ID, IG_ACCESS_TOKEN } = process.env;
const G = 'https://graph.facebook.com/v21.0';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const die = (msg) => { console.error('ERROR: ' + msg); process.exit(1); };
const scrub = (s) => (IG_ACCESS_TOKEN ? String(s).split(IG_ACCESS_TOKEN).join('[token hidden]') : String(s));

// Graph API call with retries on network errors and 5xx / rate limits. Never logs the token.
async function api(method, path, params = {}, tries = 3) {
  const p = new URLSearchParams({ ...params, access_token: IG_ACCESS_TOKEN });
  const url = `${G}/${path}`;
  let lastErr;
  for (let t = 1; t <= tries; t++) {
    try {
      const r = method === 'GET' ? await fetch(`${url}?${p}`) : await fetch(url, { method, body: p });
      const j = await r.json().catch(() => ({}));
      if (r.ok) return j;
      const e = j.error || {};
      const msg = `HTTP ${r.status} from ${path.replace(IG_USER_ID || '\0', '<IG_USER_ID>')}: ${e.message || 'no message'}` +
        (e.code ? ` (code ${e.code}${e.error_subcode ? '/' + e.error_subcode : ''})` : '');
      lastErr = new Error(scrub(msg));
      lastErr.hint = e.code === 190 ? 'Token expired or invalid. Make a new long-lived token (SETUP.md step 5).'
        : e.code === 10 || e.code === 200 ? 'Missing permission: the token needs instagram_content_publish.'
        : e.code === 9007 ? 'Media not ready yet.' : undefined;
      if (r.status < 500 && r.status !== 429 && e.code !== 4 && e.code !== 17) break; // not retryable
    } catch (err) { lastErr = new Error(scrub('network error: ' + err.message)); }
    if (t < tries) await sleep(2000 * t);
  }
  throw lastErr;
}
const fail = (e) => { console.error('ERROR: ' + e.message); if (e.hint) console.error('HINT: ' + e.hint); process.exit(1); };

// --check: verify the token only. Posts nothing.
if (has('--check')) {
  if (!IG_ACCESS_TOKEN) die('IG_ACCESS_TOKEN is not set.');
  try {
    const me = await api('GET', 'me', { fields: 'id' });
    console.log('Token OK. /me id =', me.id);
    if (IG_USER_ID) console.log(IG_USER_ID === me.id ? 'IG_USER_ID matches the token owner.' : 'Note: IG_USER_ID differs from /me id (normal when /me is a Facebook user or Page; the IG account id is separate).');
    else console.log('IG_USER_ID is not set yet (needed for posting).');
  } catch (e) { fail(e); }
  process.exit(0);
}

const videoUrl = get('--video-url');
const videoFile = get('--video-file');
const captionFile = get('--caption-file');
const caption = captionFile ? readFileSync(captionFile, 'utf8').trim() : (get('--caption') ?? '');
const publish = has('--publish');

if (videoFile) {
  if (!existsSync(videoFile)) die(`--video-file not found: ${videoFile}`);
  const mb = statSync(videoFile).size / 1048576;
  console.log(`Local file OK: ${videoFile} (${mb.toFixed(1)} MB). Instagram cannot read local files; it needs a public https URL.`);
  if (mb > 300) die('File is over 300 MB; Reels must be smaller.');
  if (!videoUrl) die('--video-file given but no --video-url. Host the file first (automation/host_video.md) and pass its public https URL with --video-url. Refusing to continue.');
}
if (!videoUrl) die('--video-url (a public https URL) is required. See automation/host_video.md.');
let u; try { u = new URL(videoUrl); } catch { die('--video-url is not a valid URL.'); }
if (u.protocol !== 'https:') die('--video-url must be https. Local paths and http URLs are refused.');
if (['localhost', '127.0.0.1', '::1'].includes(u.hostname) || /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(u.hostname)) die('--video-url points at a private address; it must be publicly reachable.');
if (caption.length > 2200) die(`Caption is ${caption.length} characters; Instagram allows 2200.`);

if (!publish) { console.log('DRY RUN (nothing posted). Would post Reel:', { videoUrl, caption }); process.exit(0); }
if (!IG_USER_ID || !IG_ACCESS_TOKEN) die('Set IG_USER_ID and IG_ACCESS_TOKEN as environment variables first (SETUP.md).');

try {
  // Confirm the URL is really reachable and a video before asking Instagram to fetch it.
  const head = await fetch(videoUrl, { method: 'HEAD', redirect: 'follow' }).catch((e) => { throw new Error('video URL not reachable: ' + e.message); });
  if (!head.ok) throw new Error(`video URL returned HTTP ${head.status}; it must be publicly downloadable.`);
  const ct = head.headers.get('content-type') || '';
  if (!/video|octet-stream/.test(ct)) throw new Error(`video URL content-type is "${ct}", expected video/mp4.`);

  const { id } = await api('POST', `${IG_USER_ID}/media`, { media_type: 'REELS', video_url: videoUrl, caption });
  console.log('Container created:', id);
  let done = false, last = '';
  for (let i = 0; i < 60; i++) { // up to ~5 min
    const s = await api('GET', id, { fields: 'status_code,status' });
    if (s.status_code !== last) { console.log('Processing status:', s.status_code, s.status || ''); last = s.status_code; }
    if (s.status_code === 'FINISHED') { done = true; break; }
    if (s.status_code === 'ERROR' || s.status_code === 'EXPIRED') throw new Error(`Instagram rejected the video (${s.status_code}): ${s.status || 'no detail'}. Check 9:16, 3-90 s, h264/AAC, under 300 MB.`);
    await sleep(5000);
  }
  if (!done) throw new Error('Timed out waiting for Instagram to process the video. Nothing was published; safe to retry.');
  const out = await api('POST', `${IG_USER_ID}/media_publish`, { creation_id: id });
  console.log('PUBLISHED. media id:', out.id);
} catch (e) { fail(e); }
