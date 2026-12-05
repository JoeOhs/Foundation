// Builds the bundled Easton's Bible Dictionary JSON that ships with the app.
//
// Source: the CrossWire SWORD "Easton" module v2.0.1 —
//   https://www.crosswire.org/ftpmirror/pub/sword/packages/rawzip/Easton.zip
// M. G. Easton, Illustrated Bible Dictionary, 3rd ed., Thomas Nelson, 1897
// (text via CCEL), DistributionLicense=Public Domain. Illustrations are not
// in the module and are not sourced elsewhere.
//
// The module is SWORD zLD (parsed by parseZLD in ../shared/sword.mjs).
// Entries are TEI: <entryFree><title>Word</title><p>…</p></entryFree>, with
// <ref osisRef="…">visible text</ref> and <foreign>. Refs keep their visible
// text; the osisRef attribute is dropped (some are wrong in the source).
//
// Usage:  node build.mjs [--refetch]
// Output: ../../public/library/reference/easton.json

import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  assertClean, bundleJson, fetchZip, finishText, parseZLD, requirePublicDomain, unzip, writeBundle,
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

async function main() {
  const refetch = process.argv.includes('--refetch');
  console.log('Fetching module…');
  const files = unzip(await fetchZip(ZIP_URL, join(HERE, 'raw', 'Easton.zip'), refetch));
  requirePublicDomain(files, 'mods.d/easton.conf');

  const { articles, aliases } = parseZLD(files, BASE, teiToText);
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
