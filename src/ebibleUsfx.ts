import { unzipSync, strFromU8 } from 'fflate';
import { CANONICAL_BOOKS } from './bibleMeta';
import type { ParsedBook, ParsedSource } from './types';

// eBible.org's zipped USFX (https://ebible.org/Scriptures/<id>_usfx.zip):
// one <id>_usfx.xml holding the whole Bible, plus copr.htm with the
// publisher's own copyright statement. Fixed-schema, so it gets its own
// file rather than going through the general sniffer in importer.ts.
//
// Verses are milestones: <v id="1" bcv="GEN.1.1"/> … <ve/>. Text between
// them is the verse, minus the elements in SKIP (footnotes, cross-refs,
// Psalm titles, headings). Words may be wrapped in <w s="H1234"> Strong's
// tags; only their text is kept — this is a plain translation, not a
// Strong's source.

// USFM book codes for CANONICAL_BOOKS, same order. Anything else in the
// file (front matter, glossary, deuterocanon) is ignored unless the entry's
// bookMap names it.
const USFM_CODES = [
  'GEN', 'EXO', 'LEV', 'NUM', 'DEU', 'JOS', 'JDG', 'RUT', '1SA', '2SA',
  '1KI', '2KI', '1CH', '2CH', 'EZR', 'NEH', 'EST', 'JOB', 'PSA', 'PRO',
  'ECC', 'SNG', 'ISA', 'JER', 'LAM', 'EZK', 'DAN', 'HOS', 'JOL', 'AMO',
  'OBA', 'JON', 'MIC', 'NAM', 'HAB', 'ZEP', 'HAG', 'ZEC', 'MAL',
  'MAT', 'MRK', 'LUK', 'JHN', 'ACT', 'ROM', '1CO', '2CO', 'GAL', 'EPH',
  'PHP', 'COL', '1TH', '2TH', '1TI', '2TI', 'TIT', 'PHM', 'HEB', 'JAS',
  '1PE', '2PE', '1JN', '2JN', '3JN', 'JUD', 'REV',
];
const BOOK_INDEX = new Map(USFM_CODES.map((c, i) => [c, i]));

// Not verse text: footnotes, cross-references, Psalm superscriptions,
// headings and book/chapter metadata.
const SKIP = new Set(['f', 'x', 'd', 'h', 's', 'toc', 'id', 'ide', 'cp', 'cl', 'rem', 'fig', 'languageCode']);

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const decode = (s: string) =>
  s.replace(/&(amp|lt|gt|quot|apos|#(\d+)|#x([0-9a-f]+));/gi, (m, name: string, dec?: string, hex?: string) =>
    dec ? String.fromCodePoint(+dec) : hex ? String.fromCodePoint(parseInt(hex, 16)) : ENTITIES[name] ?? m);

// Per-entry extra books, for texts whose book codes aren't the 66 above
// (the Septuagint's Greek Esther/Daniel, Esdras B, deuterocanon). A plain
// name installs the code as that book; `split` sends chapters past it to
// `rest`, renumbered from 1 — Esdras B (EZR) is Ezra 1–10 + Nehemiah 1–13.
// Mapped names that aren't canonical are appended after the 66, in map order.
export type UsfxBookMap = Record<string, string | { split: number; first: string; rest: string }>;

function parseUsfx(xml: string, title: string, requireBooks: string[], bookMap: UsfxBookMap): ParsedSource {
  const books: ParsedBook[] = CANONICAL_BOOKS.map((name) => ({ name, entries: [] }));
  const index = (name: string) => {
    let i = books.findIndex((b) => b.name === name);
    if (i < 0) i = books.push({ name, entries: [] }) - 1;
    return i;
  };
  // Resolve every mapped name up front so extra books keep map order.
  const mapped = new Map(Object.entries(bookMap).map(([code, m]) => [code, typeof m === 'string'
    ? { split: Infinity, first: index(m), rest: -1 }
    : { split: m.split, first: index(m.first), rest: index(m.rest) }]));
  let skipDepth = 0;
  let cur: { book: number; chapter: number; verse: number; text: string } | null = null;

  const flush = () => {
    if (cur) {
      const text = cur.text.replace(/\s+/g, ' ').trim();
      if (text) books[cur.book].entries.push({ chapter: cur.chapter, verse: cur.verse, text, position_ref: null });
    }
    cur = null;
  };

  const token = /<(\/?)([A-Za-z][\w]*)([^>]*?)(\/?)>|([^<]+)/g;
  for (let m; (m = token.exec(xml)); ) {
    const [, close, tag, attrs, selfClose, text] = m;
    if (text !== undefined) {
      if (cur && !skipDepth) cur.text += decode(text);
      continue;
    }
    if (SKIP.has(tag)) {
      if (selfClose) continue;
      skipDepth += close ? -1 : 1;
      continue;
    }
    if (tag === 'v' && !close) {
      flush();
      const bcv = /\bbcv="([0-9A-Z]{3})\.(\d+)\.(\d+)"/.exec(attrs);
      if (bcv) {
        const m = mapped.get(bcv[1]);
        const chapter = +bcv[2];
        if (m) {
          cur = chapter > m.split
            ? { book: m.rest, chapter: chapter - m.split, verse: +bcv[3], text: '' }
            : { book: m.first, chapter, verse: +bcv[3], text: '' };
        } else {
          const book = BOOK_INDEX.get(bcv[1]);
          if (book !== undefined) cur = { book, chapter, verse: +bcv[3], text: '' };
        }
      }
    } else if (tag === 've' || tag === 'book') {
      flush();
    }
  }
  flush();

  // A dropped or renamed book upstream must fail the install, not ship a
  // quietly incomplete Bible. Books beyond the required ones (a partial
  // translation that has grown) install too.
  const present = books.filter((b) => b.entries.length);
  const missing = requireBooks.filter((n) => !present.some((b) => b.name === n));
  if (missing.length) throw new Error(`Download is missing: ${missing.join(', ')}`);
  return { suggestedTitle: title, suggestedType: 'bible', structure: 'verse-keyed', books: present, warnings: [] };
}

// Unzips an eBible USFX download and parses it. `expectCopyright` must
// appear in the zip's own copr.htm (tags stripped, whitespace collapsed):
// if eBible ever swaps the file for a different or copyrighted edition, the
// install fails instead of shipping. `requireBooks` (canonical names)
// defaults to all 66; partial translations list the books they have.
// `bookMap` installs book codes beyond the 66 (see UsfxBookMap).
export function ebibleUsfxToParsedSource(
  zip: Uint8Array,
  title: string,
  expectCopyright: string,
  requireBooks: string[] = CANONICAL_BOOKS,
  bookMap: UsfxBookMap = {},
): ParsedSource {
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(zip);
  } catch (e) {
    throw new Error(`Download is not a valid zip: ${e instanceof Error ? e.message : e}`);
  }
  const copr = files['copr.htm'];
  const usfx = Object.keys(files).find((n) => n.endsWith('_usfx.xml'));
  if (!copr || !usfx) throw new Error('Download is missing copr.htm or the USFX text');
  if (!strFromU8(copr).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').includes(expectCopyright)) {
    throw new Error(`License statement changed upstream (expected “${expectCopyright}”) — not installing`);
  }
  return parseUsfx(strFromU8(files[usfx]), title, requireBooks, bookMap);
}
