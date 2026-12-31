// Stops private data from reaching this public repository. No AI, no keys, no cost.
// Usage: node scripts/privacy-guard.mjs [--locked] [--web FOLDER] [files under system/data, such as cal.json]
//   Every file in system/data must be locked (encrypted). Named files: check only those.
//   Without --locked, the public files are also checked for private email addresses, phone numbers, and dollar amounts.
// It prints the file, the line, and what kind of thing it found, never the thing itself: this log is public.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';

const B64 = /^[A-Za-z0-9+/]+={0,2}$/, DAY = /^\d{4}-\d{2}-\d{2}$/;
const PACKED = ['1f8b', '504b', '25504446', '89504e47', 'ffd8ff', '28b52ffd', '425a68', '377abcaf', 'fd377a58', '52494646', '4f676753', '494433'];
const MAIL_OK = ['hello@daniel-lu.com'], STORY = ['index.html', 'work.html', 'projects.html', 'about.html', 'how-i-work.html'];
const TEXT = /\.(html|css|js|mjs|py|json|webmanifest|md|txt|xml|yml|svg)$/;

// Encrypted bytes look random: about 4 in 10 are readable characters. Text is nearly all readable.
export function looksRandom(bytes) {
  if (bytes.length < 17) return false;
  if (PACKED.some(m => bytes.subarray(0, 8).toString('hex').startsWith(m))) return false;
  let readable = 0, run = 0, longest = 0;
  for (const x of bytes) { if (x === 9 || x === 10 || x === 13 || (x > 31 && x < 127)) { readable++; longest = Math.max(longest, ++run); } else run = 0; }
  return longest < 40 && (bytes.length < 60 || readable / bytes.length < 0.6);
}

// Returns what is wrong with one file in system/data, or '' if it is locked.
export function lockedProblem(name, bytes) {
  if (name.endsWith('.bin')) return looksRandom(bytes) ? '' : 'is not locked';
  if (!name.endsWith('.json')) return 'is a kind of file that does not belong here';
  let d; try { d = JSON.parse(bytes.toString('utf8')); } catch { return 'is not a locked file'; }
  if (!d || typeof d !== 'object' || Array.isArray(d)) return 'is not a locked file';
  const keys = Object.keys(d);
  if (name === 'index.json') return keys.join() === 'days' && Array.isArray(d.days) && d.days.every(x => DAY.test(x)) ? '' : 'may hold only dates';
  if (keys.some(k => !['by', 'k', 'v', 'd'].includes(k)) || !['k', 'v', 'd'].every(k => typeof d[k] === 'string' && B64.test(d[k]))) return 'is not locked';
  if ('by' in d && d.by !== 'code') return 'is not locked';
  const [k, v, body] = [d.k, d.v, d.d].map(x => Buffer.from(x, 'base64'));
  return v.length === 12 && k.length === 384 && looksRandom(k) && looksRandom(body) ? '' : 'is not locked';
}

export function checkLocked(web, only = []) {
  const dir = path.join(web, 'system/data'), all = fs.readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter(e => !e.isDirectory()).map(e => path.relative(dir, path.join(e.parentPath, e.name)));
  const names = only.length ? only : all, bad = [];
  for (const n of names) {
    const file = path.join(dir, n), at = `system/data/${n}`;
    if (!fs.existsSync(file) || !fs.lstatSync(file).isFile()) { bad.push(`${at} is missing, or is a link`); continue; }
    const why = lockedProblem(n, fs.readFileSync(file)); if (why) bad.push(`${at} ${why}`);
  }
  return { count: names.length, bad };
}

// Private things in the text of one public file.
export function publicProblems(name, text) {
  const bad = [];
  text.split('\n').forEach((line, i) => {
    const say = what => bad.push(`${name}:${i + 1} has ${what}`);
    const mails = line.match(/[\w.%+-]+@[\w-]+(\.[\w-]+)*\.[a-z]{2,}\b/gi) || [];
    if (mails.some(m => !MAIL_OK.includes(m.toLowerCase()))) say('an email address that is not the public one');
    if (/(?<![\w.\-/])(\+?1[ .-]?)?(\(\d{3}\) ?|\d{3}[ .-])\d{3}[ .-]\d{4}(?![\w-])/.test(line)) say('a phone number');
    if (STORY.includes(name) && /\$ ?\d/.test(line)) say('a dollar amount');
  });
  return bad;
}

export function checkPublic(web) {
  const skip = new Set(['.git', 'node_modules']), files = [];
  const walk = d => { for (const e of fs.readdirSync(path.join(web, d), { withFileTypes: true })) {
    const n = path.join(d, e.name); if (skip.has(e.name) || n === path.join('system', 'data')) continue;
    if (e.isDirectory()) walk(n); else if (e.isFile() && TEXT.test(n) && !n.endsWith('privacy-guard.test.mjs')) files.push(n); } };
  walk('');
  return { count: files.length, bad: files.flatMap(n => publicProblems(n, fs.readFileSync(path.join(web, n), 'utf8'))) };
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), at = args.indexOf('--web');
  const web = at >= 0 ? args.splice(at, 2)[1] : path.dirname(path.dirname(fileURLToPath(import.meta.url)));
  const lockedOnly = args.includes('--locked'), only = args.filter(a => a !== '--locked');
  const a = checkLocked(web, only), b = lockedOnly ? { count: 0, bad: [] } : checkPublic(web), bad = [...a.bad, ...b.bad];
  for (const x of bad) console.log(`::error::${x}`);
  console.log(bad.length ? `Privacy guard: ${bad.length} to fix. Nothing should be sent.` : `Privacy guard: ${a.count} locked files${lockedOnly ? '' : ` and ${b.count} public files`} are fine.`);
  process.exit(bad.length ? 1 : 0);
}
