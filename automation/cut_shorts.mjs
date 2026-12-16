// Cut the full film into the short videos listed in segments.json.
// Usage: node automation/cut_shorts.mjs <final.mp4> <outDir>
import { readFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const [src, outDir = 'out/shorts'] = process.argv.slice(2);
if (!src) { console.error('usage: node cut_shorts.mjs <final.mp4> [outDir]'); process.exit(1); }
const seg = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'segments.json'), 'utf8'));
mkdirSync(outDir, { recursive: true });
const sec = (u) => (seg.offset + u * seg.period).toFixed(3);

for (const s of seg.shorts) {
  const inputs = [], filters = [];
  s.parts.forEach(([a, b], i) => {
    inputs.push('-ss', sec(a), '-to', sec(b), '-i', src);
    filters.push(`[${i}:v]setpts=PTS-STARTPTS[v${i}];[${i}:a]asetpts=PTS-STARTPTS,afade=t=in:d=0.05[a${i}]`);
  });
  const n = s.parts.length;
  const cat = `${s.parts.map((_, i) => `[v${i}][a${i}]`).join('')}concat=n=${n}:v=1:a=1[v][a]`;
  const out = join(outDir, `${s.slug}.mp4`);
  execFileSync('ffmpeg', ['-y', ...inputs, '-filter_complex', `${filters.join(';')};${cat}`, '-map', '[v]', '-map', '[a]',
    '-c:v', 'libx264', '-crf', '17', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', out], { stdio: 'inherit' });
  console.log('->', out);
}
