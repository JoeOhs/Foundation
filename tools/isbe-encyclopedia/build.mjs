// Builds the bundled International Standard Bible Encyclopedia JSON that
// ships with the app.
//
// Source: the CrossWire SWORD "ISBE" module v2.2 (2009-09-07) —
//   https://www.crosswire.org/ftpmirror/pub/sword/packages/rawzip/ISBE.zip
// The International Standard Bible Encyclopedia, James Orr, general editor
// (Howard-Severance, Chicago, 1915), DistributionLicense=Public Domain.
// The module's About credits Melvin Grove Kyle as "Revising Editor", a post
// from the 1929 revision, but every passage sampled against the 1915 scans
// matches the 1915 text; the exact printing is not determined. The 1979+
// Bromiley revision is a different work and is never used here.
//
// The module gives Greek and Hebrew only in transliteration: the original
// script printed beside it in Orr is absent throughout, and is not sourced
// elsewhere.
//
// Markup (verified against all 9,380 records): <entryFree>, <p>, <lb/>,
// <hi rend="underline|italic|bold">, <ref target|osisRef>. Paragraphs become
// blank-line breaks, so outline headings and flattened table rows each keep
// their own line. A "|" or "||" opening a paragraph is a source layout marker
// and is dropped. Unknown tags fail the build.
//
// Usage:  node build.mjs [--refetch]
// Output: ../../public/library/reference/isbe.json

import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  assertClean, bundleJson, fetchZip, finishText, parseZLD, requirePublicDomain, unzip, writeBundle,
} from '../shared/sword.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ZIP_URL = 'https://www.crosswire.org/ftpmirror/pub/sword/packages/rawzip/ISBE.zip';
const BASE = 'modules/lexdict/zld/isbe/isbe';
// The 2.2 module has 9,380 index records, all articles.
const MIN_ENTRIES = 9300;

const TITLE = 'International Standard Bible Encyclopedia (1915)';
const LICENSE_NOTE =
  'The International Standard Bible Encyclopedia, James Orr, general editor (Howard-Severance, 1915) '
  + '— public domain. Text from the CrossWire SWORD "ISBE" module v2.2 (DistributionLicense: Public '
  + 'Domain); sampled passages match the 1915 printing, though the module credits the 1929 revising '
  + 'editor, so the exact printing is not determined. Greek and Hebrew appear only in transliteration '
  + '(the module omits the original script). Built by isbe-encyclopedia/build.mjs.';

function teiToText(s) {
  return finishText(s
    .replace(/<lb\/>/g, '\n')
    .replace(/<\/?p>/g, '\n\n')
    .replace(/<\/?(?:entryFree|ref|hi)(?:\s[^>]*)?>/g, '')
    .replace(/^[ \t]*\|\|?[ \t]*/gm, ''));
}

// "@LINK TARGET" records become a short "See TARGET." entry; the target must
// be a real article, never another alias.
function resolveAliases(aliases, articles) {
  const words = new Set(articles.map((a) => a.word));
  const aliasKeys = new Set(aliases.map((a) => a.key.trim()));
  return aliases.map(({ key, raw }) => {
    const target = raw.replace(/^@LINK\s*/, '').trim();
    if (aliasKeys.has(target)) throw new Error(`Alias ${key} points at another alias (${target})`);
    if (!words.has(target)) throw new Error(`Alias ${key} points at missing article ${JSON.stringify(target)}`);
    return { word: key.trim(), text: `See ${target}.` };
  });
}

async function main() {
  const refetch = process.argv.includes('--refetch');
  console.log('Fetching module…');
  const files = unzip(await fetchZip(ZIP_URL, join(HERE, 'raw', 'ISBE.zip'), refetch));
  requirePublicDomain(files, 'mods.d/isbe.conf');

  const parsed = parseZLD(files, BASE, teiToText);
  if (parsed.skipped.length > 0) throw new Error(`${parsed.skipped.length} skipped records; none are expected in v2.2.`);
  // v2.2 has 31 headword-only records whose body is an empty <p></p>
  // (AMNON, DUALISM, …): there is no text to ship, so they are skipped and
  // listed. More than that means the source or the converter changed.
  const empty = parsed.articles.filter((a) => !a.text);
  console.log(`Skipped ${empty.length} headword-only records (empty body): ${empty.map((a) => a.word).join('; ')}`);
  if (empty.length > 31) throw new Error(`Expected at most 31 empty-body records, found ${empty.length}.`);
  const articles = parsed.articles.filter((a) => a.text);
  if (articles.length < MIN_ENTRIES) throw new Error(`Only ${articles.length} articles parsed — expected ${MIN_ENTRIES}+; refusing a partial build.`);
  const entries = [...articles, ...resolveAliases(parsed.aliases, articles)]
    .sort((a, b) => (a.word < b.word ? -1 : a.word > b.word ? 1 : 0));
  assertClean(entries);

  const { json, letters } = bundleJson({ title: TITLE, license_note: LICENSE_NOTE, source_url: ZIP_URL }, entries);
  await writeBundle('isbe.json', json, letters, entries.length);
}

main().catch((e) => { console.error(e); process.exit(1); });
