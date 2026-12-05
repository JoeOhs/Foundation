// Builds the bundled Hitchcock's Bible Names Dictionary JSON that ships with
// the app.
//
// Source: the CrossWire SWORD "Hitchcock" module v2.0 (2022 build from the
// CCEL text) —
//   https://www.crosswire.org/ftpmirror/pub/sword/packages/rawzip/Hitchcock.zip
// Roswell D. Hitchcock (ed.), the proper-names dictionary
// from Hitchcock's New and Complete Analysis of the Holy Bible (1869),
// DistributionLicense=Public Domain.
//
// The module is SWORD zLD (parsed by parseZLD in ../shared/sword.mjs).
// Records are TEI: <entryFree n="Name"><def>meaning</def></entryFree>.
// Seven records carry a second name as bare text plus its own <def> — names
// that are separate lines in the CCEL text — and are split back out here.
// Two (AHIHUD, IBNEIAH) have two <def>s with no name between: one meaning.
//
// Usage:  node build.mjs [--refetch]
// Output: ../../public/library/reference/hitchcock.json

import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  assertClean, bundleJson, fetchZip, finishText, parseZLD, requirePublicDomain, unzip, writeBundle,
} from '../shared/sword.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ZIP_URL = 'https://www.crosswire.org/ftpmirror/pub/sword/packages/rawzip/Hitchcock.zip';
const BASE = 'modules/lexdict/zld/hitchcock/dict';
// v2.0 has 2,616 index records; with the 7 split names, 2,623 entries.
const MIN_ENTRIES = 2600;

// Record → name glued inside it. Anything else glued in fails the build.
const GLUED = {
  AIATH: 'Aijeleth-Shahar', CALEB: 'Caleb-Ephratah', ELEAZAR: 'El-elohe-Israel',
  PAGIEL: 'Pahath-Moab', PEREZ: 'Perez-Uzza', PHALLU: 'Phalti Palti',
  SHILOH: 'Shiloh (name of a city)',
};
// CCEL's closing note, carried into the last record.
const NO_WXY = /\s*There are no entries for [WXY]\./g;

const TITLE = "Hitchcock's Bible Names Dictionary (1869)";
const LICENSE_NOTE =
  "Roswell D. Hitchcock, Hitchcock's New and Complete Analysis of the Holy Bible (1869) — public domain. "
  + 'Text from the CrossWire SWORD "Hitchcock" module v2.0 (DistributionLicense: Public Domain); '
  + 'built by hitchcock-dictionary/build.mjs.';

// One record → one or two { word, text }. Raw markup passes through parseZLD
// untouched so the split can see the bare names between <def>s.
function splitRecord({ word, text: raw }) {
  let body = raw.replace(/^<entryFree n="[^"]*">|<\/entryFree>$/g, '');
  if (word === 'VOPHSI') body = body.replace(NO_WXY, '');
  const out = [];
  let name = word, defs = [];
  for (const [i, part] of body.split(/<def>|<\/def>/).entries()) {
    const p = part.trim();
    if (i % 2) { defs.push(p); continue; }
    if (!p) continue;
    if (i === 0 || GLUED[word] !== p) throw new Error(`${word}: unexpected bare text ${JSON.stringify(p)}`);
    out.push({ word: name, text: finishText(defs.join(' ')) });
    name = p.toUpperCase(); defs = [];
  }
  out.push({ word: name, text: finishText(defs.join(' ')) });
  return out;
}

async function main() {
  const refetch = process.argv.includes('--refetch');
  console.log('Fetching module…');
  const files = unzip(await fetchZip(ZIP_URL, join(HERE, 'raw', 'Hitchcock.zip'), refetch));
  requirePublicDomain(files, 'mods.d/hitchcock.conf');

  const { total, articles, aliases, skipped } = parseZLD(files, BASE, (raw) => raw.trim());
  if (aliases.length > 0) throw new Error(`${aliases.length} @LINK alias records found; decide how to ship them before building.`);
  if (skipped.length > 0) throw new Error(`${skipped.length} records skipped; v2.0 has none.`);

  const entries = articles.flatMap(splitRecord)
    .sort((a, b) => (a.word < b.word ? -1 : a.word > b.word ? 1 : 0));
  const split = entries.length - total;
  if (split !== Object.keys(GLUED).length) throw new Error(`Split out ${split} names, expected ${Object.keys(GLUED).length}.`);
  console.log(`Entries: ${total} records + ${split} split names = ${entries.length}`);
  if (entries.length < MIN_ENTRIES) throw new Error(`Only ${entries.length} entries — expected ${MIN_ENTRIES}+; refusing a partial build.`);
  const empty = entries.filter((a) => !a.text);
  if (empty.length > 0) throw new Error(`Entries with no text: ${empty.map((a) => a.word).join(', ')}`);
  if (entries.some((a) => a.text.includes("There are no entries"))) throw new Error('"There are no entries for …" left in an entry');
  assertClean(entries);

  const seen = new Map();
  for (const e of entries) seen.set(e.word, (seen.get(e.word) ?? 0) + 1);
  const dups = [...seen].filter(([, n]) => n > 1);
  console.log(`Duplicate headwords (all ship): ${dups.map(([w, n]) => `${w} ×${n}`).join(', ') || 'none'}`);

  const { json, letters } = bundleJson({ title: TITLE, license_note: LICENSE_NOTE, source_url: ZIP_URL }, entries);
  await writeBundle('hitchcock.json', json, letters, entries.length);
}

main().catch((e) => { console.error(e); process.exit(1); });
