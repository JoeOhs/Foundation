// Standalone data-prep script: downloads ThML XML of one volume of the Nicene
// and Post-Nicene Fathers, Series I from CCEL, parses, strips footnotes,
// writes npnf1NN/npnf1NN.json for Foundation's compound-work import and
// copies it to public/library/patristic/.
//
//   node build.mjs npnf104 [--refetch]
//
// The XML is cached in npnf1NN/raw/; --refetch downloads it again, naming a
// contact in the User-Agent from FOUNDATION_CCEL_CONTACT if that is set.
//
// PROVENANCE — every volume edited by Philip Schaff, first published
// 1886–1889. Public domain.
//
// FOOTNOTES: Excluded. Audited per volume rather than assumed: <note> is the
// only apparatus element, every one is balanced, none nested and none
// self-closing, so the non-greedy strip is safe; every one sits inside a <p>,
// so stripping must happen before paragraph extraction. Three different
// <note> attribute conventions turn up across Series I — `id,n,place` (most
// volumes), `id,n` (Vol. 10) and `anchored,id,n,place` (Vol. 13) — so the
// strip is kept attribute-agnostic. Note counts are listed per volume below.

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Each volume's title, its audited <note> count, and the STRUCTURE that
// groupDiv2s() and divTitle() have to handle in it.
const VOLUMES = {
  // 3,034 notes. Prolegomena and the Letters are flat runs whose div2s hold
  // text directly; the Confessions and the Retractations are Book containers
  // whose div3s are chapters. groupDiv2s() tells them apart by where the body
  // text sits, so both shapes coexist without special-casing.
  npnf101: 'Augustine: Prolegomena, Confessions, Letters',
  // 2,024 notes. Two Book containers (City of God, 22 Books; On Christian
  // Doctrine, 4), each div2 a Book holding div3 chapters, plus prefatory
  // div2s that become their own single-chapter works.
  npnf102: 'Augustine: City of God, On Christian Doctrine',
  // 2,776 notes. Book containers throughout: On the Holy Trinity's 15 Books
  // and the doctrinal/moral treatises all carry div3 chapters under div2.
  npnf103: 'Augustine: On the Holy Trinity, Doctrinal Treatises, Moral Treatises',
  // 2,570 notes. Book containers, with several treatises whose div2s hold
  // text directly and so become chapters of one work rather than a work
  // apiece.
  npnf104: 'Augustine: Anti-Manichaean Writings, Anti-Donatist Writings',
  // 3,717 notes. Mixes both shapes in one file: treatises whose div2s are
  // Books (holding div3 chapters) and treatises whose div2s ARE the chapters.
  npnf105: 'Augustine: Anti-Pelagian Writings',
  // 4,328 notes. The Harmony is a Book container (Books I-IV with div3
  // chapters); the Sermon on the Mount splits into two div3-bearing works;
  // the 97 Sermons are a flat run of div2 chapters.
  npnf106: 'Augustine: Sermon on the Mount, Harmony of the Gospels, Homilies on the Gospels',
  // 2,570 notes. Flat runs throughout: 124 Tractates on John and 17 Homilies
  // on 1 John are div2 chapters of one work each, and the Soliloquies' two
  // Books likewise hold their text directly.
  npnf107: 'Augustine: Homilies on the Gospel of John, Homilies on the First Epistle of John, Soliloquies',
  // 6,022 notes. One flat run of 150 Psalm expositions. Four of them are
  // internally subdivided (Psalm CXIX into its 22 acrostic stanzas), which is
  // why groupDiv2s() weighs where the text sits rather than counting
  // div3-bearing div2s: each stays one chapter, stanza headings kept inline.
  npnf108: 'Augustine: Expositions on the Psalms',
  // 1,873 notes. No div3 anywhere: div1 is a work, div2 a Book, Letter,
  // Instruction or Homily holding its text directly, so the depth is
  // Work -> Homily, one level shallower than the Augustine volumes.
  npnf109: 'Chrysostom: On the Priesthood, Ascetic Treatises, Select Homilies and Letters, Homilies on the Statues',
  // 3,184 notes. One run of 86 homilies on Matthew, no div3 but for the
  // Introductory Essay. CCEL splits each homily's label here: `title` holds
  // the scripture ("Matthew I. 1.", repeated across consecutive homilies) and
  // `shorttitle` the sequence ("Homily II"), so divTitle() folds them.
  npnf110: 'Chrysostom: Homilies on the Gospel of St. Matthew',
  // 1,710 notes. Two separate div1 works rather than one merged list: 55
  // homilies on Acts and 32 on Romans, the latter behind a Preface and an
  // Argument. Both label homilies fully in `title`. No div3 anywhere.
  npnf111: 'Chrysostom: Homilies on the Acts of the Apostles and the Epistle to the Romans',
  // 1,059 notes. Two div1 works, First and Second Corinthians, each a flat run
  // of homilies with no div3. Titles already read "Homily I", so no label
  // folding is needed here (Vol. 14, whose titles repeat, is why it exists).
  npnf112: 'Chrysostom: Homilies on First and Second Corinthians',
  // 1,576 notes. The deepest of the Chrysostom volumes, and the only one with
  // div3. The eight epistles are NOT eight div1s: the source groups them in
  // three, matching the original three-part publication — Galatians+Ephesians,
  // Philippians+Colossians+Thessalonians, Timothy+Titus+Philemon. Within each,
  // div2 is one epistle and div3 is one homily, so groupDiv2s() sees a Book
  // container and gives every epistle its own work with its homilies as
  // chapters. div3 titles are scripture ranges, all 114 already distinct, so
  // divTitle() folding is cosmetic here rather than load-bearing — it adds the
  // number each homily opens with ("Homily II. 1 Timothy 1:5-7") so this
  // volume reads the same way as Vols 12 and 14.
  npnf113: 'Chrysostom: Homilies on Galatians, Ephesians, Philippians, Colossians, Thessalonians, Timothy, Titus, and Philemon',
  // 3,526 notes. Two div1 works, John (90 div2) and Hebrews (38 div2), both
  // flat runs with no div3. This is the volume that forced divTitle()'s
  // leading-paragraph fallback: its titles are scripture references that
  // repeat ("John 1.1" three times running) and its shorttitle is empty, so
  // neither Vol. 10's trick nor the raw title can tell those homilies apart.
  // The number comes from each homily's own opening line ("Homily II.").
  npnf114: 'Chrysostom: Homilies on the Gospel of St. John, Homilies on Hebrews',
};

const VOLUME_ID = process.argv[2];
if (!(VOLUME_ID in VOLUMES)) {
  console.error(`Usage: node build.mjs <${Object.keys(VOLUMES).join('|')}> [--refetch]`);
  process.exit(1);
}
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RAW_DIR = path.join(__dirname, VOLUME_ID, 'raw');
const OUTPUT_PATH = path.join(__dirname, VOLUME_ID, `${VOLUME_ID}.json`);
const DEPLOY_PATH = path.join(__dirname, '..', '..', 'public', 'library', 'patristic', `${VOLUME_ID}.json`);

const VOLUME_NUMBER = Number(VOLUME_ID.slice(-2));
const VOLUME_TITLE = `Nicene and Post-Nicene Fathers, Series I, Vol. ${VOLUME_NUMBER}: ${VOLUMES[VOLUME_ID]}`;
const MIN_PARAGRAPHS = 500;

const THML_URL = `https://ccel.org/ccel/s/schaff/${VOLUME_ID}.xml`;
const CONTACT = process.env.FOUNDATION_CCEL_CONTACT;
const USER_AGENT =
  'FoundationNPNFBuilder/1.0 (personal, non-commercial, offline Bible study app; one-time archival fetch' +
  (CONTACT ? `; contact: ${CONTACT})` : ')');

async function fetchText(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 180_000);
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

function stripNotes(xml) { return xml.replace(/<note\b[^>]*>[\s\S]*?<\/note>/gi, ''); }
function stripIndexes(xml) { return xml.replace(/<index\b[^>]*\/>/gi, ''); }
function stripPageBreaks(xml) { return xml.replace(/<pb\b[^>]*\/?>/gi, ''); }

function attr(tag, name) {
  const re = new RegExp(`(?:^|\\s)${name}="([^"]*)"`, 'i');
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
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&\w+;/g, '')
    .trim();
}

function normalizeParagraph(text) {
  return text.replace(/\r\n/g, '\n').replace(/\n{2,}/g, '\x00PP\x00')
    .replace(/\n/g, ' ').replace(/\x00PP\x00/g, '\n\n').replace(/[ \t]+/g, ' ').trim();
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
    results.push({
      tag: m[0], attrs: m[1],
      title: attr(m[1], 'title') || '',
      shorttitle: attr(m[1], 'shorttitle') || '',
      id: attr(m[1], 'id') || '',
      content: xml.slice(start, end),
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

function cleanTitle(raw) { return stripTags(raw).replace(/\s+/g, ' ').trim(); }

// A sequence label — "Homily II", "Book VI", "Letter I" — as opposed to a
// descriptive title. "Chapter" belongs here because Vol. 13's commentary on
// Galatians numbers its sections that way where its homilies use "Homily".
function isSequenceLabel(t) {
  return /^(homily|homilies|letter|instruction|book|sermon|tractate|discourse|chapter|part)\s+[ivxlcdm\d]+\.?$/i.test(t);
}

// Folds a sequence label into a descriptive title, but only when it adds
// something: a title that is already the label, or already opens with it,
// is left alone.
function foldSequenceLabel(title, label) {
  if (!label) return title;
  if (!title) return label;
  if (isSequenceLabel(title)) return title;
  if (normalizeForMatch(title).startsWith(normalizeForMatch(label))) return title;
  return `${label}. ${title}`;
}

// Where a homily's number lives varies by volume, and two of them repeat
// their `title` across consecutive homilies, so the number has to be found
// or the TOC shows indistinguishable rows:
//
//   * Vol. 10  — number in `shorttitle` ("Homily II"), scripture in `title`
//                ("Matthew I. 1.", repeated three times running).
//   * Vol. 14  — `shorttitle` is empty and `title` repeats ("John 1.1" three
//                times), but each homily's own first paragraph is its number
//                ("Homily II."). That is text from the source, not a guess.
//   * Vol. 13  — same as Vol. 14, one level deeper: its homilies are div3,
//                titled by scripture range and each opening with its number.
//                Those titles are already distinct, so folding is about
//                reading consistently beside the other volumes, not rescuing
//                ambiguity.
//   * Vols. 9, 11, 12 — `title` already carries both, so this is a no-op.
//
// Applied at div2 and div3 alike, since which level holds a homily varies.
function divTitle(div, paragraphs) {
  const title = cleanTitle(div.title);
  const short = cleanTitle(div.shorttitle);
  if (short && !title) return short;
  if (short && title === short) return title;

  let label = isSequenceLabel(short) ? short : '';
  if (!label) {
    const lead = (paragraphs && paragraphs[0] ? paragraphs[0] : '').trim();
    if (isSequenceLabel(lead)) label = lead.replace(/\.$/, '');
  }
  // "Homily I" in shorttitle vs "Homily 1" in title — prefer the shorttitle,
  // whose numbering matches its siblings
  if (label && isSequenceLabel(title) && short && isSequenceLabel(short)) return short;
  return foldSequenceLabel(title || short, label);
}

function normalizeForMatch(t) {
  return t.toLowerCase().replace(/[‘’“”]/g, "'").replace(/[.\s]+$/, '').trim();
}

function isSkippableDiv1(div) {
  const t = normalizeForMatch(div.title);
  if (t === '' || t === 'title page' || t === 'preface' || t === 'contents') return true;
  if (t === 'table of contents' || t === "editor's preface" || t === 'credits') return true;
  // the series half-title boilerplate ("A SELECT LIBRARY / OF THE / NICENE
  // AND…"), which Vol. 11 calls "Series Title Page" and Vol. 12 "Series
  // Title" — not content either way
  if (/^series title( page)?$/.test(t) || t === 'title page') return true;
  if (/\bindex(es)?\b/.test(t)) return true;
  return false;
}

function isSkippableDiv2(title) {
  const t = normalizeForMatch(title);
  if (t === '' || t === 'title page') return true;
  if (/\bindex(es)?\b/.test(t)) return true;
  if (/\bpages? of the print edition\b/.test(t)) return true;
  if (/^(greek|hebrew|german|latin|french) words and phrases$/.test(t)) return true;
  return false;
}

// Editorial apparatus that opens a treatise rather than forming part of its
// argument. Kept (it's real content) but as its own single-chapter work, so
// it doesn't get swept into the run of body chapters below it.
function isFrontMatterDiv2(title) {
  // a leading "the" is incidental — Vol. 11 writes "The Argument" where
  // Vol. 5 writes "Argument."
  const t = normalizeForMatch(title).replace(/^the\s+/, '');
  return /^(preface|advertisement|argument|introduction|introductory (essay|note|notice))\b/.test(t)
    || /^(translator|editor|author)'s (preface|introductory note|introductory notice|note|notice)\b/.test(t)
    || /^(introductory note|note on the following work|extract from|retractations)\b/.test(t)
    || /^contents\b/.test(t);
}

// Resolves a div1's div2 children into works. A div2 carrying div3s is
// either a Book (its div3s are chapters) or a single long piece that merely
// happens to be subdivided — and which of those it is cannot be read off the
// div2 alone. Vol. 5's "Book I" holds 70 chapters; Vol. 8's "Psalm CXIX"
// holds 22 div3s too, but they are that one exposition's acrostic stanzas,
// and it sits in a flat run of 150 sibling Psalms.
//
// The signal that separates them is where the body text actually lives:
//
//   * Most text inside div3s → a Book container. Each div3-bearing div2
//     becomes a work; the div2s holding text directly are apparatus beside
//     the Books (a Retractations extract, a dedicatory letter) and each
//     becomes its own single-chapter work.
//   * Most text held directly by div2s → a flat run. Those div2s ARE the
//     chapters of one work named for the div1 — the shape of Vol. 8's 150
//     Psalm expositions, Vol. 7's 125 Tractates on John and Vol. 6's
//     Sermons, all of which Vol. 2's one-work-per-div2 rule would shatter
//     into dozens of one-chapter works. A subdivided member of such a run
//     stays one chapter, its div3 headings kept inline so no text or
//     structure is lost. Leading front matter is split off so the run
//     starts at the real first chapter.
function groupDiv2s(div2s, sectionName) {
  const kept = [];
  for (const div2 of div2s) {
    // skippability is judged on the source's own title, before any folding
    const rawTitle = cleanTitle(div2.title || div2.shorttitle);
    if (!rawTitle || isSkippableDiv2(rawTitle)) continue;
    const parts = splitDivs(div2.content, 3).map((div3) => {
      const div3Paragraphs = extractParagraphs(div3.content);
      return { title: divTitle(div3, div3Paragraphs), paragraphs: div3Paragraphs };
    }).filter((p) => p.paragraphs.length > 0);
    const paragraphs = parts.length > 0 ? [] : extractParagraphs(div2.content);
    const title = divTitle(div2, paragraphs);
    if (!title) continue;
    kept.push({ title, parts, paragraphs });
  }

  const nestedText = kept.reduce((n, d) => n + d.parts.reduce((m, p) => m + p.paragraphs.length, 0), 0);
  const directText = kept.reduce((n, d) => n + d.paragraphs.length, 0);
  const isBookContainer = nestedText > directText;

  const works = [];
  const bodyChapters = [];
  let counted = 0;

  for (const { title, parts, paragraphs } of kept) {
    if (parts.length > 0) {
      counted += parts.reduce((m, p) => m + p.paragraphs.length, 0);
      if (isBookContainer) {
        works.push({
          title,
          chapters: parts.map((p, i) => ({ number: i + 1, title: p.title || `Section ${i + 1}`, paragraphs: p.paragraphs })),
        });
        continue;
      }
      // one chapter, div3 headings preserved as leading lines
      const merged = [];
      for (const p of parts) {
        if (p.title) merged.push(p.title);
        merged.push(...p.paragraphs);
      }
      // subdivided front matter (Vol. 10's Introductory Essay) still opens
      // the section rather than becoming its first body chapter
      if (isFrontMatterDiv2(title) && bodyChapters.length === 0) {
        works.push({ title, chapters: [{ number: 1, title, paragraphs: merged }] });
      } else {
        bodyChapters.push({ number: bodyChapters.length + 1, title, paragraphs: merged });
      }
      continue;
    }

    if (paragraphs.length === 0) continue;
    counted += paragraphs.length;
    if (isBookContainer || (isFrontMatterDiv2(title) && bodyChapters.length === 0)) {
      works.push({ title, chapters: [{ number: 1, title, paragraphs }] });
    } else {
      bodyChapters.push({ number: bodyChapters.length + 1, title, paragraphs });
    }
  }

  if (bodyChapters.length > 0) works.push({ title: sectionName, chapters: bodyChapters });
  return { works, counted };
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
    const sectionName = cleanTitle(div1.title || div1.shorttitle);
    if (!sectionName) continue;

    const div2s = splitDivs(div1.content, 2);
    let works = [];

    if (div2s.length > 0) {
      const grouped = groupDiv2s(div2s, sectionName);
      works = grouped.works;
      totalSections += grouped.counted;
    } else {
      const paragraphs = extractParagraphs(div1.content);
      if (paragraphs.length > 0) {
        works = [{ title: sectionName, chapters: [{ number: 1, title: sectionName, paragraphs }] }];
        totalSections += paragraphs.length;
      }
    }

    if (works.length > 0) authors.push({ name: sectionName, works });
  }

  return {
    metadata: {
      title: VOLUME_TITLE,
      series: 'Nicene and Post-Nicene Fathers, Series I',
      volume: VOLUME_NUMBER,
      editor: 'Philip Schaff',
      source_url: `https://ccel.org/ccel/schaff/${VOLUME_ID}`,
      source_format: 'ThML XML',
      license_note:
        'Public domain. Edited by Philip Schaff (first published 1886–1889, Buffalo, NY, by the ' +
        'Christian Literature Publishing Co.). Editor deceased 1893; text in the public domain ' +
        'in the United States. Editorial footnotes excluded.',
      footnotes: 'excluded',
      build_date: new Date().toISOString().slice(0, 10),
      total_paragraphs: totalSections,
    },
    authors,
  };
}

function validate(bundle) {
  const { authors, metadata } = bundle;
  if (authors.length < 1) throw new Error(`Expected at least 1 author group; got ${authors.length}.`);
  if (metadata.total_paragraphs < MIN_PARAGRAPHS) {
    throw new Error(`Expected at least ${MIN_PARAGRAPHS} paragraphs; got ${metadata.total_paragraphs}.`);
  }

  let tagLeaks = 0;
  let noteLeaks = 0;
  for (const a of authors) {
    for (const w of a.works) {
      for (const ch of w.chapters) {
        for (const p of ch.paragraphs) {
          if (/<[a-z]\w*[\s>]/i.test(p)) tagLeaks++;
          if (/<\/?note\b/i.test(p)) noteLeaks++;
        }
      }
    }
  }
  if (noteLeaks > 0) throw new Error(`Found ${noteLeaks} paragraphs with leaked footnote markup.`);
  if (tagLeaks > 10) throw new Error(`Found ${tagLeaks} paragraphs with leaked HTML/XML tags.`);

  let totalWorks = 0, totalChapters = 0;
  for (const a of authors) { totalWorks += a.works.length; for (const w of a.works) totalChapters += w.chapters.length; }
  console.log(`  ${authors.length} author/section groups`);
  console.log(`  ${totalWorks} works`);
  console.log(`  ${totalChapters} chapters/sections`);
  console.log(`  ${metadata.total_paragraphs} paragraphs`);
  if (tagLeaks > 0) console.log(`  ⚠ ${tagLeaks} paragraphs with minor tag leaks`);
}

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

main().catch((err) => { console.error('Build failed:', err.message); process.exit(1); });
