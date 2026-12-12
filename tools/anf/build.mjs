// Standalone data-prep script (run with `node`, outside the Tauri app):
// downloads the ThML XML of one Ante-Nicene Fathers volume from CCEL, parses
// the div hierarchy, strips editorial footnotes, writes anfNN/anfNN.json for
// Foundation's compound-work import and copies it to public/library/patristic/.
//
// PROVENANCE — Edited by Alexander Roberts and James Donaldson; revised and
// chronologically arranged with brief prefaces and occasional notes by
// A. Cleveland Coxe. American edition first published 1885 by the Christian
// Literature Publishing Co., Buffalo, NY. Original texts first published
// 1867 (Edinburgh). Public domain — first published in the U.S. before 1929.
// CCEL hosts the text under an open license.
//
// FOOTNOTES: Roberts/Donaldson translation notes and Coxe's additional
// annotations are EXCLUDED from entries.text. ThML marks them as <note>
// elements; they are stripped during extraction, not captured elsewhere.
//
// Usage:
//   node build.mjs anf04              download (or reuse anf04/raw/) and build
//   node build.mjs anf04 --refetch    ignore the cache and re-download; names a
//                                     contact in the User-Agent from
//                                     FOUNDATION_CCEL_CONTACT if that is set

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Each volume's title and the floor its validation holds it to.
const VOLUMES = {
  anf01: { title: 'The Apostolic Fathers with Justin Martyr and Irenaeus', minAuthors: 4, minParagraphs: 1500 },
  anf02: { title: 'Fathers of the Second Century', minAuthors: 3, minParagraphs: 1000 },
  anf03: { title: 'Latin Christianity: Its Founder, Tertullian', minAuthors: 1, minParagraphs: 500 },
  anf04: { title: 'Tertullian, Part Fourth; Minucius Felix; Commodian; Origen, Parts First and Second', minAuthors: 2, minParagraphs: 500 },
  anf05: { title: 'Hippolytus, Cyprian, Caius, Novatian, Appendix', minAuthors: 2, minParagraphs: 500 },
  anf06: { title: 'Gregory Thaumaturgus, Dionysius the Great, Julius Africanus, Anatolius, and Minor Writers, Methodius, Arnobius', minAuthors: 2, minParagraphs: 500 },
  anf07: { title: 'Fathers of the Third and Fourth Centuries', minAuthors: 1, minParagraphs: 500 },
  anf08: { title: 'Fathers of the Third and Fourth Centuries (Continued)', minAuthors: 1, minParagraphs: 500 },
  anf09: { title: 'Recently Discovered Additions to Early Christian Literature', minAuthors: 1, minParagraphs: 200 },
};

const VOLUME_ID = process.argv[2];
if (!(VOLUME_ID in VOLUMES)) {
  console.error(`Usage: node build.mjs <${Object.keys(VOLUMES).join('|')}> [--refetch]`);
  process.exit(1);
}
const VOLUME = VOLUMES[VOLUME_ID];
const VOLUME_NUMBER = Number(VOLUME_ID.slice(-2));

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RAW_DIR = path.join(__dirname, VOLUME_ID, 'raw');
const OUTPUT_PATH = path.join(__dirname, VOLUME_ID, `${VOLUME_ID}.json`);
const DEPLOY_PATH = path.join(__dirname, '..', '..', 'public', 'library', 'patristic', `${VOLUME_ID}.json`);

const THML_URL = `https://ccel.org/ccel/s/schaff/${VOLUME_ID}.xml`;
const CONTACT = process.env.FOUNDATION_CCEL_CONTACT;
const USER_AGENT =
  'FoundationANFBuilder/1.0 (personal, non-commercial, offline Bible study app; one-time archival fetch' +
  (CONTACT ? `; contact: ${CONTACT})` : ')');

// ---------- download ----------

async function fetchText(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 120_000);
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

async function loadRaw(refetch) {
  const cachePath = path.join(RAW_DIR, `${VOLUME_ID}.xml`);
  if (!refetch) {
    try {
      const cached = await fs.readFile(cachePath, 'utf8');
      if (cached.length > 10_000) return cached;
    } catch { /* not cached */ }
  }
  console.log('Downloading ThML XML from CCEL…');
  const text = await fetchText(THML_URL);
  await fs.mkdir(RAW_DIR, { recursive: true });
  await fs.writeFile(cachePath, text, 'utf8');
  return text;
}

// ---------- ThML parsing ----------

function stripNotes(xml) {
  return xml.replace(/<note\b[^>]*>[\s\S]*?<\/note>/gi, '');
}

function stripIndexes(xml) {
  return xml.replace(/<index\b[^>]*\/>/gi, '');
}

function stripPageBreaks(xml) {
  return xml.replace(/<pb\b[^>]*\/?>/gi, '');
}

function attr(tag, name) {
  const re = new RegExp(`${name}="([^"]*)"`, 'i');
  const m = tag.match(re);
  return m ? m[1] : null;
}

function stripTags(html) {
  return html
    .replace(/<scripRef\b[^>]*>([\s\S]*?)<\/scripRef>/gi, '$1')
    .replace(/<span\b[^>]*>([\s\S]*?)<\/span>/gi, '$1')
    .replace(/<\/?(i|b|em|strong|sup|sub|u)\b[^>]*>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+\/>/g, '')
    .replace(/<\/?\w[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&\w+;/g, '')
    .trim();
}

function normalizeParagraph(text) {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\n{2,}/g, '\x00PP\x00')
    .replace(/\n/g, ' ')
    .replace(/\x00PP\x00/g, '\n\n')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

function splitDivs(xml, level) {
  const openRe = new RegExp(`<div${level}\\b([^>]*)>`, 'gi');
  const closeTag = `</div${level}>`;
  const results = [];
  let m;
  while ((m = openRe.exec(xml)) !== null) {
    const start = m.index + m[0].length;
    const end = xml.indexOf(closeTag, start);
    if (end === -1) continue;
    const content = xml.slice(start, end);
    results.push({
      tag: m[0],
      attrs: m[1],
      title: attr(m[1], 'title') || '',
      shorttitle: attr(m[1], 'shorttitle') || '',
      id: attr(m[1], 'id') || '',
      content,
    });
  }
  return results;
}

function extractParagraphs(content) {
  const paragraphs = [];
  const pRe = /<(?:p|li)\b[^>]*>([\s\S]*?)<\/(?:p|li)>/gi;
  let pm;
  while ((pm = pRe.exec(content)) !== null) {
    const text = normalizeParagraph(stripTags(pm[1]));
    if (text.length > 0) paragraphs.push(text);
  }
  if (paragraphs.length === 0) {
    const bare = content.replace(/<div\d\b[\s\S]*$/gi, '');
    const text = normalizeParagraph(stripTags(bare));
    if (text.length > 10) paragraphs.push(text);
  }
  return paragraphs;
}

function cleanTitle(raw) {
  return stripTags(raw).replace(/\s+/g, ' ').trim();
}

// ---------- structure extraction ----------

const SKIP_DIV1_PATTERNS = [/^i$/i];

function isSkippableDiv1(div) {
  if (SKIP_DIV1_PATTERNS.some((re) => re.test(div.id))) return true;
  const t = div.title.toLowerCase();
  if (t === 'title page' || t === '') return true;
  if (/\bindex(es)?\b/i.test(t)) return true;
  return false;
}

function buildBundle(xml) {
  let clean = stripNotes(xml);
  clean = stripIndexes(clean);
  clean = stripPageBreaks(clean);

  const div1s = splitDivs(clean, 1);
  const authors = [];
  let totalSections = 0;

  for (const div1 of div1s) {
    if (isSkippableDiv1(div1)) continue;

    const authorName = cleanTitle(div1.shorttitle || div1.title);
    if (!authorName) continue;

    const div2s = splitDivs(div1.content, 2);
    const works = [];

    for (const div2 of div2s) {
      const workTitle = cleanTitle(div2.title);
      if (!workTitle) continue;

      const div3s = splitDivs(div2.content, 3);

      if (div3s.length > 0) {
        const chapters = [];
        for (const div3 of div3s) {
          const chTitle = cleanTitle(div3.title);
          const paragraphs = extractParagraphs(div3.content);
          if (paragraphs.length > 0) {
            chapters.push({
              number: chapters.length + 1,
              title: chTitle,
              paragraphs,
            });
            totalSections += paragraphs.length;
          }
        }
        if (chapters.length > 0) {
          works.push({ title: workTitle, chapters });
        }
      } else {
        const paragraphs = extractParagraphs(div2.content);
        if (paragraphs.length > 0) {
          works.push({
            title: workTitle,
            chapters: [{
              number: 1,
              title: workTitle,
              paragraphs,
            }],
          });
          totalSections += paragraphs.length;
        }
      }
    }

    if (div2s.length === 0) {
      const paragraphs = extractParagraphs(div1.content);
      if (paragraphs.length > 0) {
        works.push({
          title: authorName,
          chapters: [{
            number: 1,
            title: authorName,
            paragraphs,
          }],
        });
        totalSections += paragraphs.length;
      }
    }

    if (works.length > 0) {
      authors.push({ name: authorName, works });
    }
  }

  return {
    metadata: {
      title: `Ante-Nicene Fathers, Vol. ${VOLUME_NUMBER}: ${VOLUME.title}`,
      series: 'Ante-Nicene Fathers',
      volume: VOLUME_NUMBER,
      editors: 'Alexander Roberts, James Donaldson; rev. A. Cleveland Coxe',
      source_url: `https://ccel.org/ccel/schaff/${VOLUME_ID}`,
      source_format: 'ThML XML',
      license_note:
        'Public domain. Edited by Alexander Roberts and James Donaldson (first published 1867, ' +
        'Edinburgh); revised for the American edition by A. Cleveland Coxe (first published 1885, ' +
        'Buffalo, NY; reprinted 1897). All editors deceased before 1930; text in the public domain ' +
        'in the United States.',
      footnotes: 'excluded',
      build_date: new Date().toISOString().slice(0, 10),
      total_paragraphs: totalSections,
    },
    authors,
  };
}

// ---------- validation ----------

function validate(bundle) {
  const { authors, metadata } = bundle;
  if (authors.length < VOLUME.minAuthors) {
    throw new Error(
      `Expected at least ${VOLUME.minAuthors} author group(s); got ${authors.length}.`,
    );
  }
  if (metadata.total_paragraphs < VOLUME.minParagraphs) {
    throw new Error(
      `Expected at least ${VOLUME.minParagraphs} paragraphs; got ${metadata.total_paragraphs}.`,
    );
  }
  if (VOLUME_ID === 'anf01') {
    // Irenaeus's Against Heresies must come through as its several Books.
    const irenaeus = authors.find((a) => /irenaeus|iren/i.test(a.name));
    if (!irenaeus) throw new Error('Irenaeus author group not found.');
    const ahWorks = irenaeus.works.filter((w) => /against heresies/i.test(w.title));
    if (ahWorks.length < 3) {
      throw new Error(`Expected multiple "Against Heresies" books for Irenaeus; found ${ahWorks.length}.`);
    }
  }
  // Spot-check: no HTML/XML tags leaked into paragraph text
  let tagLeaks = 0;
  for (const a of authors) {
    for (const w of a.works) {
      for (const ch of w.chapters) {
        for (const p of ch.paragraphs) {
          if (/<[a-z]\w*[\s>]/i.test(p)) tagLeaks++;
        }
      }
    }
  }
  if (tagLeaks > 10) {
    throw new Error(
      `Found ${tagLeaks} paragraphs with leaked HTML/XML tags.`,
    );
  }

  let totalWorks = 0;
  let totalChapters = 0;
  for (const a of authors) {
    totalWorks += a.works.length;
    for (const w of a.works) totalChapters += w.chapters.length;
  }
  console.log(`  ${authors.length} author groups`);
  console.log(`  ${totalWorks} works`);
  console.log(`  ${totalChapters} chapters/sections`);
  console.log(`  ${metadata.total_paragraphs} paragraphs`);
  if (tagLeaks > 0) console.log(`  ⚠ ${tagLeaks} paragraphs with minor tag leaks`);
}

// ---------- main ----------

async function main() {
  const refetch = process.argv.includes('--refetch');
  const raw = await loadRaw(refetch);
  console.log(`Loaded ${(raw.length / 1024 / 1024).toFixed(1)} MB of ThML XML`);

  console.log('Parsing ThML structure…');
  const bundle = buildBundle(raw);

  console.log('Validating…');
  validate(bundle);

  const json = JSON.stringify(bundle, null, 0);
  await fs.writeFile(OUTPUT_PATH, json, 'utf8');
  console.log(`Wrote ${OUTPUT_PATH} (${(json.length / 1024 / 1024).toFixed(1)} MB)`);

  await fs.copyFile(OUTPUT_PATH, DEPLOY_PATH);
  console.log(`Copied to ${DEPLOY_PATH}`);
  console.log('Done.');
}

main().catch((err) => {
  console.error('Build failed:', err.message);
  process.exit(1);
});
