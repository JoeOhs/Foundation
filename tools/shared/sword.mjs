// Helpers shared by the CrossWire SWORD module builders
// (smiths-dictionary, easton-dictionary, isbe-encyclopedia,
// hitchcock-dictionary): download/cache, a minimal zip
// reader, the public-domain license gate, text cleanup and the letter-grouped
// bundle writer, and the zLD index parser. Per-module markup handling stays in
// each build script.

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateRawSync, inflateSync } from 'node:zlib';

export const REFERENCE_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'public', 'library', 'reference');

export async function fetchZip(url, cachedPath, refetch) {
  if (!refetch && existsSync(cachedPath)) return readFile(cachedPath);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download failed: HTTP ${res.status} for ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await mkdir(dirname(cachedPath), { recursive: true });
  await writeFile(cachedPath, buf);
  return buf;
}

// Minimal zip reader: walk the central directory (found via the end-of-
// central-directory record) and inflate each file. Enough for CrossWire's
// plain deflate/store zips; anything fancier fails loudly.
export function unzip(buf) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= 0; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('Not a zip file (no end-of-central-directory record)');
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const files = new Map();
  for (let i = 0; i < count; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('Corrupt zip central directory');
    const method = buf.readUInt16LE(p + 10);
    const csize = buf.readUInt32LE(p + 20);
    const nlen = buf.readUInt16LE(p + 28);
    const elen = buf.readUInt16LE(p + 30);
    const clen = buf.readUInt16LE(p + 32);
    const lho = buf.readUInt32LE(p + 42);
    const name = buf.toString('latin1', p + 46, p + 46 + nlen);
    // local header: skip its own (possibly different-length) name+extra
    const lnlen = buf.readUInt16LE(lho + 26);
    const lelen = buf.readUInt16LE(lho + 28);
    const start = lho + 30 + lnlen + lelen;
    const raw = buf.subarray(start, start + csize);
    if (method === 0) files.set(name, Buffer.from(raw));
    else if (method === 8) files.set(name, inflateRawSync(raw));
    else throw new Error(`Unsupported zip compression method ${method} for ${name}`);
    p += 46 + nlen + elen + clen;
  }
  return files;
}

// Refuses to build anything whose module config is not public domain or
// that ships a cipher key (an encrypted, i.e. licensed, module).
export function requirePublicDomain(files, confPath) {
  const conf = files.get(confPath);
  if (!conf) throw new Error(`Module config ${confPath} missing from zip`);
  const text = conf.toString('latin1');
  if (!/^DistributionLicense=Public Domain\r?$/m.test(text)) {
    throw new Error('Module config does not declare DistributionLicense=Public Domain. '
      + 'Refusing to build: only the public-domain text may ship.');
  }
  if (/^CipherKey=/m.test(text)) throw new Error('Module config has a CipherKey; refusing to build an encrypted module.');
  return text;
}

// SWORD zLD format (verified against the Easton and ISBE module bytes):
//   .idx  uint32le offset + uint32le size into .dat
//   .dat  "HEADWORD\r\n" + uint32le block number + uint32le entry number
//   .zdx  uint32le offset + uint32le size into .zdt
//   .zdt  zlib blocks; each inflated block is a uint32le count, then count
//         offset/size pairs, then the entry data (UTF-8, NUL-padded)
function inflateBlocks(zdx, zdt) {
  const blocks = [];
  for (let p = 0; p + 8 <= zdx.length; p += 8) {
    const off = zdx.readUInt32LE(p);
    blocks.push(inflateSync(zdt.subarray(off, off + zdx.readUInt32LE(p + 4))));
  }
  return blocks;
}

// Sorts every index record of the zLD module at `base` (zip path without
// extension) into articles (converted by `toText`), @LINK aliases (raw, for
// the caller to resolve or reject) and skipped records; throws on any record
// that cannot be decoded.
export function parseZLD(files, base, toText) {
  const get = (ext) => {
    const f = files.get(`${base}.${ext}`);
    if (!f) throw new Error(`${base}.${ext} missing from zip`);
    return f;
  };
  const idx = get('idx'), dat = get('dat');
  const blocks = inflateBlocks(get('zdx'), get('zdt'));
  const total = idx.length / 8;
  if (!Number.isInteger(total)) throw new Error(`.idx length ${idx.length} is not a multiple of 8`);

  const articles = [], aliases = [], skipped = [];
  for (let i = 0; i < total; i++) {
    const off = idx.readUInt32LE(i * 8), size = idx.readUInt32LE(i * 8 + 4);
    const rec = dat.subarray(off, off + size);
    const crlf = rec.indexOf('\r\n');
    if (crlf < 0 || crlf + 10 !== size) throw new Error(`Index record ${i} is not "key\\r\\n" + block + entry`);
    const key = rec.toString('utf8', 0, crlf);
    const b = rec.readUInt32LE(crlf + 2), e = rec.readUInt32LE(crlf + 6);
    const block = blocks[b];
    if (!block || e >= block.readUInt32LE(0)) throw new Error(`Index record ${i} (${key}) points past block ${b} entry ${e}`);
    const eo = block.readUInt32LE(4 + e * 8), es = block.readUInt32LE(8 + e * 8);
    if (eo + es > block.length) throw new Error(`Index record ${i} (${key}) runs past the end of block ${b}`);
    const raw = block.toString('utf8', eo, eo + es).replace(/\0+$/, '');
    if (key.includes('�') || raw.includes('�')) throw new Error(`Index record ${i} (${key}) is not valid UTF-8`);

    if (raw.startsWith('@LINK')) aliases.push({ key, raw });
    else if (!key.trim() || !raw.trim()) skipped.push({ key, why: 'empty key or body' });
    else articles.push({ word: key.trim(), text: toText(raw) });
  }
  if (articles.length + aliases.length + skipped.length !== total) throw new Error('Index records do not add up');
  console.log(`Index records: ${total} = ${articles.length} articles + ${aliases.length} aliases + ${skipped.length} skipped`);
  for (const s of skipped) console.log(`  skipped ${JSON.stringify(s.key)}: ${s.why}`);
  return { total, articles, aliases, skipped };
}

// Windows-1252: Buffer's latin1 covers all of it except the 0x80–0x9F block
// (curly quotes, dashes) which cp1252 remaps.
const CP1252 = {
  0x80: '€', 0x82: '‚', 0x83: 'ƒ', 0x84: '„', 0x85: '…', 0x86: '†', 0x87: '‡',
  0x88: 'ˆ', 0x89: '‰', 0x8a: 'Š', 0x8b: '‹', 0x8c: 'Œ', 0x8e: 'Ž', 0x91: '‘',
  0x92: '’', 0x93: '“', 0x94: '”', 0x95: '•', 0x96: '–', 0x97: '—', 0x98: '˜',
  0x99: '™', 0x9a: 'š', 0x9b: '›', 0x9c: 'œ', 0x9e: 'ž', 0x9f: 'Ÿ',
};
export function decode1252(buf) {
  let out = '';
  for (const b of buf) out += b >= 0x80 && b <= 0x9f ? (CP1252[b] ?? '') : String.fromCharCode(b);
  return out;
}

// Final pass after a format's tags are stripped: decode the basic entities
// and normalize whitespace, keeping blank lines as paragraph breaks.
export function finishText(s) {
  return s
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&nbsp;/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// Fails the build if any markup or entity survived into the shipped text.
export function assertClean(entries) {
  for (const [what, re] of [['markup', /<[a-zA-Z/][^>]*>/], ['entities', /&#?[a-zA-Z0-9]+;/]]) {
    const bad = entries.filter((e) => re.test(e.text) || re.test(e.word));
    if (bad.length > 0) {
      console.error(`${what} left in:`, bad.slice(0, 5).map((e) => e.word));
      throw new Error(`${bad.length} entries still contain ${what}; refusing to ship.`);
    }
  }
}

// Groups entries by initial letter (the source's books) and returns the
// bundle JSON string in the shape the app's dictionary importer reads.
export function bundleJson(metadata, entries) {
  const byLetter = new Map();
  for (const e of entries) {
    const letter = /^[A-Z]/i.test(e.word) ? e.word[0].toUpperCase() : '#';
    if (!byLetter.has(letter)) byLetter.set(letter, []);
    byLetter.get(letter).push(e);
  }
  const letters = [...byLetter.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([letter, es]) => ({ letter, entries: es }));
  return { json: JSON.stringify({ metadata, letters }), letters };
}

export async function writeBundle(fileName, json, letters, count) {
  await mkdir(REFERENCE_DIR, { recursive: true });
  await writeFile(join(REFERENCE_DIR, fileName), json);
  console.log(`Wrote ${count} entries across ${letters.length} letters (${(json.length / 1024 / 1024).toFixed(1)} MB)`);
  for (const l of letters) console.log(`  ${l.letter}: ${l.entries.length}`);
}
