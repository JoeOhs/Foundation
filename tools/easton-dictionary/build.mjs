// Builds the bundled Easton's Bible Dictionary JSON that ships with the app.
//
// Source: the CrossWire SWORD "Easton" module v2.0.1 —
//   https://www.crosswire.org/ftpmirror/pub/sword/packages/rawzip/Easton.zip
// M. G. Easton, Illustrated Bible Dictionary, 3rd ed., Thomas Nelson, 1897
// (text via CCEL), DistributionLicense=Public Domain. Illustrations are not
// in the module and are not sourced elsewhere.
//
// SWORD zLD format (verified against the module bytes):
//   .idx  uint32le offset + uint32le size into .dat
//   .dat  "HEADWORD\r\n" + uint32le block number + uint32le entry number
//   .zdx  uint32le offset + uint32le size into .zdt
//   .zdt  zlib blocks; each inflated block is a uint32le count, then count
//         offset/size pairs, then the entry data (UTF-8, NUL-padded)
// Entries are TEI: <entryFree><title>Word</title><p>…</p></entryFree>, with
// <ref osisRef="…">visible text</ref> and <foreign>. Refs keep their visible
// text; the osisRef attribute is dropped (some are wrong in the source).
//
// Usage:  node build.mjs [--refetch]
// Output: ../../public/library/reference/easton.json

import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';
import {
  assertClean, bundleJson, fetchZip, finishText, requirePublicDomain, unzip, writeBundle,
} from '../shared/sword.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ZIP_URL = 'https://www.crosswire.org/ftpmirror/pub/sword/packages/rawzip/Easton.zip';
const BASE = 'modules/lexdict/zld/easton/easton';
// The 2.0.1 module has 3,963 index records, all articles.
const MIN_ENTRIES = 3900;

const TITLE = "Easton's Bible Dictionary (1897)";
const LICENSE_NOTE =
  "M. G. Easton, Illustrated Bible Dictionary, 3rd ed. (Thomas Nelson, 1897) — public domain. "
  + 'Text from the CrossWire SWORD "Easton" module v2.0.1 (DistributionLicense: Public Domain), '
  + 'without the illustrations; built by easton-dictionary/build.mjs.';

// TEI → plain text. The <title> repeats the headword, so it is dropped;
// every other known tag is unwrapped. Unknown tags are left in place so
// assertClean fails the build rather than silently losing their text.
function teiToText(s) {
  return finishText(s
    .replace(/<title>[^<]*<\/title>/g, '')
    .replace(/<\/?p>/g, '\n\n')
    .replace(/<\/?(?:entryFree|ref|foreign)(?:\s[^>]*)?>/g, ''));
}

function inflateBlocks(zdx, zdt) {
  const blocks = [];
  for (let p = 0; p + 8 <= zdx.length; p += 8) {
    const off = zdx.readUInt32LE(p);
    blocks.push(inflateSync(zdt.subarray(off, off + zdx.readUInt32LE(p + 4))));
  }
  return blocks;
}

// Returns every index record as an article, alias or skipped record;
// throws on any record that cannot be decoded.
function parseZLD(files) {
  const get = (ext) => {
    const f = files.get(`${BASE}.${ext}`);
    if (!f) throw new Error(`${BASE}.${ext} missing from zip`);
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
    const raw = block.toString('utf8', eo, eo + es).replace(/\0+$/, '');
    if (raw.includes('�')) throw new Error(`Index record ${i} (${key}) is not valid UTF-8`);

    if (raw.startsWith('@LINK')) aliases.push({ key, raw });
    else if (!key.trim() || !raw.trim()) skipped.push({ key, why: 'empty key or body' });
    else articles.push({ word: key.trim(), text: teiToText(raw) });
  }
  return { total, articles, aliases, skipped };
}

async function main() {
  const refetch = process.argv.includes('--refetch');
  console.log('Fetching module…');
  const files = unzip(await fetchZip(ZIP_URL, join(HERE, 'raw', 'Easton.zip'), refetch));
  requirePublicDomain(files, 'mods.d/easton.conf');

  const { total, articles, aliases, skipped } = parseZLD(files);
  console.log(`Index records: ${total} = ${articles.length} articles + ${aliases.length} aliases + ${skipped.length} skipped`);
  for (const s of skipped) console.log(`  skipped ${JSON.stringify(s.key)}: ${s.why}`);
  if (articles.length + aliases.length + skipped.length !== total) throw new Error('Index records do not add up');
  // None exist in 2.0.1; a new module version with aliases needs a decision first.
  if (aliases.length > 0) throw new Error(`${aliases.length} @LINK alias records found; decide how to ship them before building.`);
  if (articles.length < MIN_ENTRIES) throw new Error(`Only ${articles.length} articles parsed — expected ${MIN_ENTRIES}+; refusing a partial build.`);
  const empty = articles.filter((a) => !a.text);
  if (empty.length > 0) throw new Error(`Articles with no text after cleanup: ${empty.map((a) => a.word).join(', ')}`);
  assertClean(articles);

  const { json, letters } = bundleJson({ title: TITLE, license_note: LICENSE_NOTE, source_url: ZIP_URL }, articles);
  await writeBundle('easton.json', json, letters, articles.length);
}

main().catch((e) => { console.error(e); process.exit(1); });
