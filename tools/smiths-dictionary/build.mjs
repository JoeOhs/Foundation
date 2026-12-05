// Builds the bundled Smith's Bible Dictionary JSON that ships with the app.
//
// Source: the CrossWire SWORD project's "Smith" module —
//   https://www.crosswire.org/ftpmirror/pub/sword/packages/rawzip/Smith.zip
// which is a hand-transcribed digital text of Smith's Bible Dictionary
// (Dr. William Smith, 1884), distributed with DistributionLicense=Public
// Domain in its module config. This was chosen over the archive.org page
// scans (e.g. dictionaryofbwi01smit) deliberately: those items are raw
// ABBYY OCR of two-column scans, full of character-level corruption
// ("I'-gj^pt" for "Egypt"), and each item covers only one volume of the
// four-volume unabridged edition. The CrossWire text is the complete 1884
// dictionary, transcribed (not OCRed), with headwords already structured.
//
// The build refuses to proceed unless the module config declares itself
// public domain, mirroring josephus/build.mjs's Whiston-only check.
//
// SWORD RawLD format: <name>.idx is an array of 6-byte records
// (uint32le offset into <name>.dat, uint16le length). Each dat slice is
// "HEADWORD\r\n" followed by the article in light ThML markup, which is
// reduced to plain text here (<scripRef> keeps its visible reference text,
// <term> keeps the referenced headword).
//
// Usage:  node build.mjs [--refetch]
// Output: smiths.json (here) and ../../public/library/reference/smiths.json

import { writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  assertClean, bundleJson, decode1252, fetchZip, finishText, requirePublicDomain, unzip, writeBundle,
} from '../shared/sword.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ZIP_URL = 'https://www.crosswire.org/ftpmirror/pub/sword/packages/rawzip/Smith.zip';

const TITLE = "Smith's Bible Dictionary (1884)";
const LICENSE_NOTE =
  "Dr. William Smith, Smith's Bible Dictionary (1884) — public domain. "
  + 'Text from the CrossWire SWORD "Smith" module (DistributionLicense: Public Domain), '
  + 'a hand-transcribed edition; built by smiths-dictionary/build.mjs.';

// ThML → plain text. Keeps the visible text of scripture references and
// cross-references; drops the markup.
function thmlToText(s) {
  return finishText(s
    .replace(/<scripRef[^>]*>/gi, '').replace(/<\/scripRef>/gi, '')
    .replace(/<term[^>]*>/gi, '').replace(/<\/term>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?p[^>]*>/gi, '\n\n')
    .replace(/<\/?(?:i|b|em|strong|sup|sub|small|font|span|div|a|ul|ol)[^>]*>/gi, '')
    .replace(/<li[^>]*>/gi, '\n• ').replace(/<\/li>/gi, ''));
}

function parseRawLD(dat, idx) {
  const entries = [];
  for (let p = 0; p + 6 <= idx.length; p += 6) {
    const off = idx.readUInt32LE(p);
    const len = idx.readUInt16LE(p + 4);
    if (len === 0) continue;
    const blob = decode1252(dat.subarray(off, off + len));
    const nl = blob.indexOf('\n');
    if (nl < 0) continue;
    const word = blob.slice(0, nl).replace(/\r$/, '').trim();
    const text = thmlToText(blob.slice(nl + 1));
    if (!word || !text) continue;
    entries.push({ word, text });
  }
  return entries;
}

async function main() {
  const refetch = process.argv.includes('--refetch');
  console.log('Fetching module…');
  const files = unzip(await fetchZip(ZIP_URL, join(HERE, 'raw', 'Smith.zip'), refetch));
  requirePublicDomain(files, 'mods.d/smith.conf');

  const dat = files.get('modules/lexdict/rawld/smith/smith.dat');
  const idx = files.get('modules/lexdict/rawld/smith/smith.idx');
  if (!dat || !idx) throw new Error('smith.dat / smith.idx missing from zip');

  const entries = parseRawLD(dat, idx);
  if (entries.length < 2000) throw new Error(`Only ${entries.length} entries parsed — expected ~4,500; refusing a partial build.`);
  assertClean(entries);

  const { json, letters } = bundleJson({ title: TITLE, license_note: LICENSE_NOTE, source_url: ZIP_URL }, entries);
  await writeFile(join(HERE, 'smiths.json'), json);
  await writeBundle('smiths.json', json, letters, entries.length);
}

main().catch((e) => { console.error(e); process.exit(1); });
