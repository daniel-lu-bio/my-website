// Tests for privacy-guard.mjs, on made-up data. Usage: node --test scripts/privacy-guard.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import zlib from 'node:zlib';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
import { webcrypto as c, randomBytes } from 'node:crypto';
import { lockedProblem, looksRandom, publicProblems, checkLocked } from './privacy-guard.mjs';

const b = x => Buffer.from(x).toString('base64'), J = o => Buffer.from(JSON.stringify(o) + '\n');
const pair = await c.subtle.generateKey({ name: 'RSA-OAEP', modulusLength: 3072, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['encrypt', 'decrypt']);
async function lock(o) { // the same steps as the real publishers
  const raw = randomBytes(32), v = randomBytes(12), key = await c.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt']);
  return { by: 'code', k: b(await c.subtle.encrypt({ name: 'RSA-OAEP' }, pair.publicKey, raw)), v: b(v), d: b(await c.subtle.encrypt({ name: 'AES-GCM', iv: v }, key, Buffer.from(JSON.stringify(o)))) };
}
const secret = { note: 'A made-up private note that nobody else should ever be able to read. '.repeat(5) };

test('locked files pass, at any size', async () => {
  for (const o of [{}, { a: 1 }, secret, { x: 'word '.repeat(20000) }]) for (let i = 0; i < 25; i++) assert.equal(lockedProblem('view-x.json', J(await lock(o))), '');
  for (let i = 0; i < 200; i++) assert.ok(looksRandom(randomBytes(17 + i * 40)));
});
test('readable data is stopped', async () => {
  const good = await lock(secret);
  assert.ok(lockedProblem('view-x.json', J(secret)));
  assert.ok(lockedProblem('view-x.json', J({ ...good, title: 'extra' })), 'a readable field beside the locked ones');
  assert.ok(lockedProblem('view-x.json', J({ ...good, by: 'a private name' })));
  assert.ok(lockedProblem('view-x.json', J({ ...good, d: b(JSON.stringify(secret)) })), 'base64 is not a lock');
  assert.ok(lockedProblem('view-x.json', J({ ...good, d: b(zlib.gzipSync(JSON.stringify(secret))) })), 'packed is not locked');
  assert.ok(lockedProblem('view-x.json', J({ ...good, k: b('short') })));
  assert.ok(lockedProblem('view-x.json', J([secret])));
  assert.ok(lockedProblem('view-x.json', Buffer.from('not json')));
  assert.ok(lockedProblem('x.bin', Buffer.from(JSON.stringify(secret))));
  assert.ok(lockedProblem('x.bin', zlib.gzipSync(JSON.stringify(secret))));
  assert.ok(lockedProblem('notes.txt', randomBytes(500)));
  assert.equal(lockedProblem('index.json', J({ days: ['2026-12-25'] })), '');
  assert.ok(lockedProblem('index.json', J({ days: ['dinner with someone'] })));
});
test('private things on public pages are found, and never printed', () => {
  assert.equal(publicProblems('about.html', 'Write to hello@daniel-lu.com. UCLA 2017 – 2023, 25 suppliers').length, 0);
  assert.equal(publicProblems('fields/x.html', 'a made-up price of $40').length, 0);
  for (const [n, t] of [['about.html', 'me@example.com'], ['fields/x.html', 'call (555) 010-1234'], ['x.md', '555-010-1234'], ['work.html', 'saved $2 million']]) {
    const [p] = publicProblems(n, t); assert.ok(p, t); assert.ok(!p.includes(t.split(' ').at(-1)));
  }
});
test('the command fails closed, and finds files in folders', async () => {
  const web = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-')), dir = path.join(web, 'system/data'); fs.mkdirSync(path.join(dir, 'deep'), { recursive: true });
  const run = (...a) => spawnSync(process.execPath, [new URL('./privacy-guard.mjs', import.meta.url).pathname, '--web', web, '--locked', ...a], { encoding: 'utf8' });
  fs.writeFileSync(path.join(dir, 'cal.json'), J(await lock(secret))); assert.equal(run().status, 0);
  fs.writeFileSync(path.join(dir, 'deep/x.json'), J(secret));
  const r = run(); assert.equal(r.status, 1); assert.ok(!r.stdout.includes('made-up')); assert.equal(checkLocked(web).bad.length, 1);
  assert.equal(run('cal.json').status, 0); assert.equal(run('gone.json').status, 1);
  fs.rmSync(web, { recursive: true });
});
