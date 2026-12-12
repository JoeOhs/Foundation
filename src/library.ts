import { fetch as httpFetch } from '@tauri-apps/plugin-http';
import { insertParsedSource, insertTocEntries } from './db';
import { CANONICAL_BOOKS } from './bibleMeta';
import { ebibleUsfxToParsedSource, type UsfxBookMap } from './ebibleUsfx';
import {
  asChapterTocWork, bibleJsonToParsedSource, scrollmapperJsonToParsedSource,
  type BibleJsonBook, type ScrollmapperJson,
} from './bibleJsonFormat';
import { patristicVolume } from './patristicVolumeImport';
import { COMPANION_APPENDIX_TITLE, installCompanionAppendixes } from './companionAppendixImport';
import { COMPANION_NOTES_TITLE, installCompanionNotes } from './companionNotesImport';
import {
  HIPPOLYTUS_APOSTOLIC_TRADITION_TITLE,
  installHippolytusApostolicTradition,
} from './hippolytusApostolicTraditionImport';
import { JOSEPHUS_TITLE, installJosephus } from './josephusImport';
import { FOXE_TITLE, installFoxe } from './foxeImport';
import { OVID_TITLE, installOvid } from './ovidImport';
import { SMITHS_TITLE, installSmiths } from './smithsImport';
import { EASTON_TITLE, installEaston } from './eastonImport';
import { ISBE_TITLE, installIsbe } from './isbeImport';
import { HITCHCOCK_TITLE, installHitchcock } from './hitchcockImport';
import { JFB_TITLE, installJfb } from './jfbImport';
import { CALVIN_TITLE, installCalvinCommentaries } from './calvinCommentariesImport';
import { CALVIN_INSTITUTES_TITLE, installCalvinInstitutes } from './calvinInstitutesImport';
import { CALVIN_PREFACES_TITLE, installCalvinPrefaces } from './calvinPrefacesImport';
import { CALVIN_PRAYERS_TITLE, installCalvinPrayers } from './calvinPrayersImport';
import { TALMUD_SEDARIM, installTalmudSeder, talmudTitle } from './talmudImport';
import { YERUSHALMI_TITLE, installYerushalmi } from './yerushalmiImport';
import { LUTHER_VOLUMES, installLutherVolume, lutherTitle } from './lutherImport';
import { CHESTERTON_TITLE, installChesterton } from './chestertonImport';
import { AQUINAS_GENTILES_TITLE, installAquinasGentiles } from './aquinasGentilesImport';
import { ZWINGLI_TITLE, installZwingli } from './zwingliImport';
import { BULLINGER_DECADES_TITLE, installBullingerDecades } from './bullingerDecadesImport';
import { KNOX_TITLE, installKnox } from './knoxImport';
import { KNOX_LAING_TITLE, installKnoxLaing } from './knoxLaingImport';
import { TYNDALE_VOL1_TITLE, installTyndaleVol1 } from './tyndaleImport';
import { importKjvStrongs } from './strongsImport';
import type { ParsedSource, Source, SourceCategory, SourceType } from './types';

export interface LibraryEntry {
  id: string;
  title: string;
  // ISO 639-1 code, matching sources.language — see src/language.ts.
  language: string;
  type: SourceType;
  // Library section this entry files under — explicit so a non-Bible
  // download doesn't silently inherit the wrong section.
  category: SourceCategory;
  license: string;
  // Human-readable note on why this text is safe to redistribute — shown
  // in the UI so the user can judge for themselves, since license status
  // for Bible translations varies a lot by edition/revision.
  licenseDetail: string;
  // bible-json: thiagobodruk/bible shape; scrollmapper-json:
  // scrollmapper/bible_databases shape (both on raw.githubusercontent.com);
  // ebible-usfx: eBible.org's zipped USFX (ebible.org). Every host must be
  // in the Rust HTTP capability scope (src-tauri/capabilities/default.json).
  format: 'bible-json' | 'scrollmapper-json' | 'ebible-usfx';
  url: string;
  // scrollmapper-json only: install just these books (by the file's own
  // names), in this order — the Apocrypha is cut out of the full KJVA.
  books?: string[];
  // ebible-usfx only: text that must appear in the zip's own copr.htm, so
  // an upstream swap to a different edition fails the install.
  expectCopyright?: string;
  // ebible-usfx only: canonical books that must be present (default: all
  // 66). Partial translations list what they have; more installs too.
  requireBooks?: string[];
  // ebible-usfx only: book codes beyond the 66 to install (see UsfxBookMap).
  bookMap?: UsfxBookMap;
}

const OT = CANONICAL_BOOKS.slice(0, 39);
const NT = CANONICAL_BOOKS.slice(39);

// Brenton's Septuagint, both languages: Greek Esther and Daniel install
// under the canonical names (the DRC precedent), Esdras B splits into
// Ezra/Nehemiah, and the deuterocanon is appended in DRC/KJVA naming.
const BRENTON_BOOK_MAP: UsfxBookMap = {
  EZR: { split: 10, first: 'Ezra', rest: 'Nehemiah' },
  ESG: 'Esther', DAG: 'Daniel',
  TOB: 'Tobit', JDT: 'Judith', WIS: 'Wisdom', SIR: 'Sirach', BAR: 'Baruch',
  LJE: 'Letter of Jeremiah', SUS: 'Susanna', BEL: 'Bel and the Dragon',
  '1MA': 'I Maccabees', '2MA': 'II Maccabees', '1ES': 'I Esdras',
  MAN: 'Prayer of Manasses', '3MA': 'III Maccabees', '4MA': 'IV Maccabees',
};
const BRENTON_EXTRA_BOOKS = Object.values(BRENTON_BOOK_MAP)
  .filter((m): m is string => typeof m === 'string' && !CANONICAL_BOOKS.includes(m));

// Curated manually, not fetched from a remote index (yet — see ROADMAP.md).
// Every entry here has been individually checked for public-domain status;
// this repo (thiagobodruk/bible) hosts many more translations, but most
// modern revisions (NVI, RVR1960, etc.) are still under copyright and were
// deliberately left out. Verify licensing yourself before adding more.
export const LIBRARY_MANIFEST: LibraryEntry[] = [
  {
    id: 'en_kjv',
    title: 'King James Version',
    language: 'en',
    type: 'bible',
    category: 'bible',
    license: 'public domain',
    licenseDetail: '1611 translation; crown copyright (UK) does not apply outside the UK, and the text is in the public domain.',
    format: 'bible-json',
    url: 'https://raw.githubusercontent.com/thiagobodruk/bible/master/json/en_kjv.json',
  },
  {
    id: 'en_bbe',
    title: 'Bible in Basic English',
    language: 'en',
    type: 'bible',
    category: 'bible',
    license: 'public domain',
    licenseDetail: 'Published 1949–1965; now in the public domain.',
    format: 'bible-json',
    url: 'https://raw.githubusercontent.com/thiagobodruk/bible/master/json/en_bbe.json',
  },
  {
    id: 'ar_svd',
    title: 'Van Dyck Arabic Bible (سميث و فانديك)',
    language: 'ar',
    type: 'bible',
    category: 'bible',
    license: 'public domain',
    licenseDetail: 'Completed 1865 by Eli Smith and Cornelius Van Dyck; both translators died before 1900.',
    format: 'bible-json',
    url: 'https://raw.githubusercontent.com/thiagobodruk/bible/master/json/ar_svd.json',
  },
  {
    id: 'ru_synodal',
    title: 'Russian Synodal Bible',
    language: 'ru',
    type: 'bible',
    category: 'bible',
    license: 'public domain',
    licenseDetail: 'Completed 1876 under the Russian Orthodox Holy Synod; long out of copyright.',
    format: 'bible-json',
    url: 'https://raw.githubusercontent.com/thiagobodruk/bible/master/json/ru_synodal.json',
  },
  {
    id: 'zh_cuv',
    title: 'Chinese Union Version (和合本)',
    language: 'zh',
    type: 'bible',
    category: 'bible',
    license: 'public domain',
    licenseDetail: 'Completed 1919; copyright has expired.',
    format: 'bible-json',
    url: 'https://raw.githubusercontent.com/thiagobodruk/bible/master/json/zh_cuv.json',
  },
  // ---- scrollmapper/bible_databases (github.com/scrollmapper) ----
  {
    id: 'en_asv',
    title: 'American Standard Version',
    language: 'en',
    type: 'bible',
    category: 'bible',
    license: 'public domain',
    licenseDetail: 'Published 1901; US copyright long expired. The classic formal-equivalence revision of the KJV tradition.',
    format: 'scrollmapper-json',
    url: 'https://raw.githubusercontent.com/scrollmapper/bible_databases/master/formats/json/ASV.json',
  },
  {
    id: 'en_bsb',
    title: 'Berean Standard Bible',
    language: 'en',
    type: 'bible',
    category: 'bible',
    license: 'public domain',
    licenseDetail: 'Modern English translation dedicated to the public domain (CC0) by its publisher on 30 April 2023.',
    format: 'scrollmapper-json',
    url: 'https://raw.githubusercontent.com/scrollmapper/bible_databases/master/formats/json/BSB.json',
  },
  {
    id: 'en_ylt',
    title: 'Young’s Literal Translation',
    language: 'en',
    type: 'bible',
    category: 'bible',
    license: 'public domain',
    licenseDetail: 'Robert Young’s hyper-literal translation; 1898 revised edition, author died 1888 — public domain.',
    format: 'scrollmapper-json',
    url: 'https://raw.githubusercontent.com/scrollmapper/bible_databases/master/formats/json/YLT.json',
  },
  {
    id: 'en_darby',
    title: 'Darby Translation',
    language: 'en',
    type: 'bible',
    category: 'bible',
    license: 'public domain',
    licenseDetail: 'John Nelson Darby’s translation (d. 1882); 1890 edition — public domain.',
    format: 'scrollmapper-json',
    url: 'https://raw.githubusercontent.com/scrollmapper/bible_databases/master/formats/json/Darby.json',
  },
  {
    id: 'en_drc',
    title: 'Douay-Rheims (Challoner Revision)',
    language: 'en',
    type: 'bible',
    category: 'bible',
    license: 'public domain',
    licenseDetail: 'Bishop Challoner’s 1749–1752 revision of the Douay-Rheims; the traditional Catholic English Bible, long in the public domain. Includes deuterocanonical books.',
    format: 'scrollmapper-json',
    url: 'https://raw.githubusercontent.com/scrollmapper/bible_databases/master/formats/json/DRC.json',
  },
  {
    id: 'en_geneva',
    title: 'Geneva Bible (1599)',
    language: 'en',
    type: 'bible',
    category: 'bible',
    license: 'public domain',
    licenseDetail: 'The 16th-century Bible of the Reformation, predating the KJV — public domain by age.',
    format: 'scrollmapper-json',
    url: 'https://raw.githubusercontent.com/scrollmapper/bible_databases/master/formats/json/Geneva1599.json',
  },
  {
    id: 'en_jps',
    title: 'JPS Tanakh (1917)',
    language: 'en',
    type: 'bible',
    category: 'bible',
    license: 'public domain',
    licenseDetail: 'Jewish Publication Society’s 1917 English Tanakh (Old Testament only); published before 1929 — US public domain.',
    format: 'scrollmapper-json',
    url: 'https://raw.githubusercontent.com/scrollmapper/bible_databases/master/formats/json/JPS.json',
  },
  {
    id: 'en_webster',
    title: 'Webster Bible (1833)',
    language: 'en',
    type: 'bible',
    category: 'bible',
    license: 'public domain',
    licenseDetail: 'Noah Webster’s 1833 amended King James text (New Haven: Durrie & Peck); Webster died 1843 — public domain.',
    format: 'scrollmapper-json',
    url: 'https://raw.githubusercontent.com/scrollmapper/bible_databases/master/formats/json/Webster.json',
  },
  {
    id: 'en_rotherham',
    title: 'Rotherham’s Emphasised Bible (1902)',
    language: 'en',
    type: 'bible',
    category: 'bible',
    license: 'public domain',
    licenseDetail: 'J. B. Rotherham’s Emphasised Bible (Samuel Bagster & Sons, 1902); Rotherham died 1910 — public domain. Rotherham’s comma-pauses come through, but his special emphasis signs are not reproduced in this plain text.',
    format: 'scrollmapper-json',
    url: 'https://raw.githubusercontent.com/scrollmapper/bible_databases/master/formats/json/Rotherham.json',
  },
  // ---- eBible.org (zipped USFX; see docs/BIBLE-LICENSE-AUDIT-ENGLISH.md) ----
  // The zips also carry the deuterocanon and front matter; only the 66
  // canonical books are installed. Footnotes, cross-references and Psalm
  // titles are dropped, as for every other Bible here.
  {
    id: 'en_web',
    title: 'World English Bible',
    language: 'en',
    type: 'bible',
    category: 'bible',
    license: 'public domain',
    licenseDetail: 'Dedicated to the public domain by eBible.org. “World English Bible” is a trademark of eBible.org, used here for an unaltered copy of the text.',
    format: 'ebible-usfx',
    url: 'https://ebible.org/Scriptures/engwebp_usfx.zip',
    expectCopyright: 'The World English Bible is in the Public Domain.',
  },
  {
    id: 'en_webbe',
    title: 'World English Bible (British Edition)',
    language: 'en',
    type: 'bible',
    category: 'bible',
    license: 'public domain',
    licenseDetail: 'Dedicated to the public domain by eBible.org. “World English Bible” is a trademark of eBible.org, used here for an unaltered copy of the text.',
    format: 'ebible-usfx',
    url: 'https://ebible.org/Scriptures/engwebpb_usfx.zip',
    expectCopyright: 'The World English Bible British Edition is not copyrighted. It is in the Public Domain.',
  },
  {
    id: 'en_wmb',
    title: 'World Messianic Bible (Hebrew Names Version)',
    language: 'en',
    type: 'bible',
    category: 'bible',
    license: 'public domain',
    licenseDetail: 'Dedicated to the public domain by eBible.org. “World Messianic Bible” is a trademark, used here for an unaltered copy of the text.',
    format: 'ebible-usfx',
    url: 'https://ebible.org/Scriptures/engwmb_usfx.zip',
    expectCopyright: 'The World Messianic Bible is in the Public Domain.',
  },
  // eBible's copyright page for these three only says "Public Domain"
  // under the edition's own title, so the guard pins the two together.
  {
    id: 'en_leeser',
    title: 'Leeser Tanakh (1853)',
    language: 'en',
    type: 'bible',
    category: 'bible',
    license: 'public domain',
    licenseDetail: 'Isaac Leeser’s 1853 English Tanakh (Old Testament only); Leeser died 1868 — public domain. Verses follow English numbering; where the Hebrew numbers differ, Leeser’s Hebrew verse number is kept in parentheses, e.g. “(51:4)”.',
    format: 'ebible-usfx',
    url: 'https://ebible.org/Scriptures/englee_usfx.zip',
    expectCopyright: 'The Isaac Leeser Tanakh (Jewish Bible) Public Domain',
    requireBooks: OT,
  },
  {
    id: 'en_noyes',
    title: 'Noyes Bible (1869)',
    language: 'en',
    type: 'bible',
    category: 'bible',
    license: 'public domain',
    licenseDetail: 'George R. Noyes’s translation (American Unitarian Association, 1869); Noyes died 1868 — public domain. Only Job–Malachi of the Old Testament, plus the New Testament from Tischendorf’s Greek text. Italics in the print mark emphasis, and brackets hold the translator’s comments.',
    format: 'ebible-usfx',
    url: 'https://ebible.org/Scriptures/engnoy_usfx.zip',
    expectCopyright: 'The Holy Bible, translated into English by George Noyes (1869) Public Domain',
    requireBooks: [...CANONICAL_BOOKS.slice(17, 39), ...NT],
  },
  {
    id: 'en_rv',
    title: 'English Revised Version (1885)',
    language: 'en',
    type: 'bible',
    category: 'bible',
    license: 'public domain',
    licenseDetail: 'The British Revised Version (NT 1881, OT 1885), distinct from the American Standard Version. Not covered by the Crown’s perpetual right, which the House of Commons Library limits to the Authorised Version; its ordinary UK copyright, bought from the revisers by the Oxford and Cambridge presses, ended 31 Dec 2003 (last reviser, A. H. Sayce, died 1933). Public domain in the US.',
    format: 'ebible-usfx',
    url: 'https://ebible.org/Scriptures/eng-rv_usfx.zip',
    expectCopyright: 'The Revised Version of the Holy Bible (1895) with Apocrypha Public Domain',
  },
  {
    id: 'en_oeb',
    title: 'Open English Bible (NT, Psalms and selected OT)',
    language: 'en',
    type: 'bible',
    category: 'bible',
    license: 'CC0',
    licenseDetail: 'Modern translation dedicated to the public domain (CC0) by OpenEnglishBible.org. Still in progress: the New Testament is complete, but only part of the Old Testament is translated so far. Reinstall to pick up newly released books.',
    format: 'ebible-usfx',
    url: 'https://ebible.org/Scriptures/engoebus_usfx.zip',
    expectCopyright: 'The Holy Bible, Open English Bible translation, U. S. spelling edition Public Domain',
    requireBooks: ['Genesis', 'Joshua', 'Ruth', 'Esther', 'Psalms', ...CANONICAL_BOOKS.slice(27, 39), ...NT],
  },
  // ---- Brenton's Septuagint (see docs/SEPTUAGINT-AUDIT.md) ----
  // English and Greek ship as two entries, read side by side in parallel
  // panes: both follow the same LXX verse grid, so they line up verse by
  // verse (there is no word-level alignment in either file). LXX Psalm
  // numbering and Jeremiah's LXX order are kept as printed, as the DRC
  // keeps the Vulgate's; Esdras B is split into Ezra and Nehemiah.
  {
    id: 'en_brenton',
    title: 'Brenton Septuagint (with Apocrypha)',
    language: 'en',
    type: 'bible',
    category: 'bible',
    license: 'public domain',
    licenseDetail: 'Sir Lancelot C. L. Brenton’s English translation of the Greek Old Testament (Bagster; first published 1844, with the Apocrypha 1851; eBible’s text follows the 1870 Greek–English edition with documented corrections). Brenton died 1862 — public domain. The Old Testament of the Orthodox Church: Psalms use the Septuagint numbering (Psalm 22 here is “The Lord is my shepherd”, as in the Douay-Rheims), Jeremiah 25–51 follow the Septuagint order, and Esther and Daniel are the longer Greek forms. Includes 1 Esdras, 3–4 Maccabees, the Prayer of Manasses and Psalm 151. Proverbs 30 and 31:1–9 stand inside chapter 24, as in the Septuagint; the Septuagint’s extra verses (e.g. Genesis 31:50, Joshua 24:31) share the number of the verse before them.',
    format: 'ebible-usfx',
    url: 'https://ebible.org/Scriptures/eng-Brenton_usfx.zip',
    expectCopyright: 'Translation of the Greek Septuagint into English by Sir Lancelot Charles Lee Brenton Published in 1851, and now in the Public Domain.',
    requireBooks: [...OT, ...BRENTON_EXTRA_BOOKS],
    bookMap: BRENTON_BOOK_MAP,
  },
  {
    id: 'el_brenton',
    title: 'Septuagint, Greek (Brenton)',
    language: 'el',
    type: 'bible',
    category: 'bible',
    license: 'public domain',
    licenseDetail: 'The Greek text printed in Brenton’s Septuagint (the Vatican text, Valpy’s edition; Bagster, 1851). Brenton died 1862 — public domain. Same books and verse numbering as Brenton’s English, for reading side by side. 1 Samuel 17:12–31 is absent from this Greek text, so those verses show in the English only. The transcription has occasional typos.',
    format: 'ebible-usfx',
    url: 'https://ebible.org/Scriptures/grcbrent_usfx.zip',
    expectCopyright: 'The Greek Septuagint with Apocrypha, compiled by Sir Lancelot C. L. Brenton',
    requireBooks: [...OT, ...BRENTON_EXTRA_BOOKS],
    bookMap: BRENTON_BOOK_MAP,
  },
  // ---- extra-biblical ----
  // `type: 'extra-biblical'`, installed as a freeform work with a chapter
  // TOC (see asChapterTocWork): own pane, entry-anchored marks. That
  // matters for 1 Enoch, where Charles prints parallel renderings under the
  // same verse number (22:2, 32:1…) — a verse-anchored highlight would
  // light up both.
  //
  // The deuterocanonical repo's own Apocrypha files were rejected: its
  // Sirach repeats chapters 17–20 and splices SQL debris into 20:9. KJVA
  // from the main repo is clean, so the Apocrypha comes from there.
  {
    id: 'en_kjv_apocrypha',
    title: 'Apocrypha (KJV)',
    language: 'en',
    type: 'extra-biblical',
    category: 'extrabiblical',
    license: 'public domain',
    licenseDetail: 'The fourteen Apocrypha books of the King James Bible (1769 Oxford text, via the CrossWire KJVA module); same status as the KJV itself — crown copyright (UK) does not apply outside the UK.',
    format: 'scrollmapper-json',
    url: 'https://raw.githubusercontent.com/scrollmapper/bible_databases/master/formats/json/KJVA.json',
    books: [
      'I Esdras', 'II Esdras', 'Tobit', 'Judith', 'Additions to Esther', 'Wisdom', 'Sirach', 'Baruch',
      'Prayer of Azariah', 'Susanna', 'Bel and the Dragon', 'Prayer of Manasses', 'I Maccabees', 'II Maccabees',
    ],
  },
  {
    id: 'en_1enoch_charles',
    title: '1 Enoch (Charles, 1917)',
    language: 'en',
    type: 'extra-biblical',
    category: 'extrabiblical',
    license: 'public domain',
    licenseDetail: 'R. H. Charles’s translation (Oxford 1912; SPCK 1917). Published before 1929 and Charles died in 1931, so public domain in the US and UK. The †daggers†, bracketed [5:6a] labels, repeated verse numbers and the split chapter 91 are Charles’s own critical marks and rearrangements, kept as printed.',
    format: 'scrollmapper-json',
    url: 'https://raw.githubusercontent.com/scrollmapper/bible_databases_deuterocanonical/master/sources/en/1-enoch/1-enoch.json',
  },
  {
    id: 'en_jubilees_charles',
    title: 'Jubilees (Charles)',
    language: 'en',
    type: 'extra-biblical',
    category: 'extrabiblical',
    license: 'public domain',
    licenseDetail: 'R. H. Charles’s translation (1902; revised 1913/1917). Published before 1929 and Charles died in 1931, so public domain in the US and UK. Bracketed Anno Mundi dates are Charles’s computed chronology.',
    format: 'scrollmapper-json',
    url: 'https://raw.githubusercontent.com/scrollmapper/bible_databases_deuterocanonical/master/sources/en/book-of-jubilees/book-of-jubilees.json',
  },
  {
    id: 'en_jasher_1840',
    title: 'Jasher (1840)',
    language: 'en',
    type: 'extra-biblical',
    category: 'extrabiblical',
    license: 'public domain',
    licenseDetail: 'Anonymous English translation published by M. M. Noah and A. S. Gould, New York, 1840. Note: this is Sefer haYashar, a medieval Hebrew midrash first printed in 1625 — not the lost book cited in Joshua 10:13, and not the 1751 “Alcuin” forgery sold under the same name.',
    format: 'scrollmapper-json',
    url: 'https://raw.githubusercontent.com/scrollmapper/bible_databases_deuterocanonical/master/sources/en/book-of-jasher/book-of-jasher.json',
  },
];

export async function downloadAndInstall(
  entry: LibraryEntry,
  onProgress: (msg: string) => void,
): Promise<void> {
  onProgress('Downloading…');
  // Tauri HTTP plugin (Rust-side request) rather than webview fetch, so
  // downloads don't depend on each host's CORS policy.
  const res = await httpFetch(entry.url);
  if (!res.ok) throw new Error(`Download failed (${res.status})`);
  let parsed: ParsedSource;
  if (entry.format === 'scrollmapper-json') {
    const data: ScrollmapperJson = await res.json();
    if (entry.books) {
      const byName = new Map(data.books.map((b) => [b.name, b]));
      const missing = entry.books.filter((n) => !byName.has(n));
      // A renamed or dropped book upstream must fail loudly, not install a
      // quietly incomplete source.
      if (missing.length) throw new Error(`Download is missing: ${missing.join(', ')}`);
      data.books = entry.books.map((n) => byName.get(n)!);
    }
    parsed = scrollmapperJsonToParsedSource(data, entry.title);
    // Bibles are read in a navigable pane; anything else downloaded here
    // reads as its own work with a chapter TOC.
    if (entry.type !== 'bible') parsed = asChapterTocWork(parsed);
  } else if (entry.format === 'ebible-usfx') {
    if (!entry.expectCopyright) throw new Error(`${entry.id}: ebible-usfx entries need expectCopyright`);
    const zip = new Uint8Array(await res.arrayBuffer());
    parsed = ebibleUsfxToParsedSource(zip, entry.title, entry.expectCopyright, entry.requireBooks, entry.bookMap);
  } else {
    const data: BibleJsonBook[] = await res.json();
    parsed = bibleJsonToParsedSource(data, entry.title);
  }
  const sourceId = await insertParsedSource(
    parsed,
    {
      title: entry.title, type: entry.type, language: entry.language,
      license_note: entry.license, category: entry.category,
    },
    (done, total) => onProgress(`Installing… ${Math.round((done / total) * 100)}%`),
  );
  await insertTocEntries(sourceId, parsed);
}

// ---------- add-ons ----------
//
// Not standalone sources — these attach extra data onto a translation
// that's already in the library. Same curated, no-account, one-time-
// download pattern as LIBRARY_MANIFEST, just surfaced as a second section
// in the Library panel instead of a new source row.

export interface LibraryAddon {
  id: string;
  title: string;
  requiresSourceTitle: string;
  license: string;
  licenseDetail: string;
  install: (onProgress: (msg: string) => void) => Promise<void>;
}

export const LIBRARY_ADDONS: LibraryAddon[] = [
  {
    id: 'kjv_strongs',
    title: 'KJV — add Strong’s numbers',
    requiresSourceTitle: 'King James Version',
    license: 'public domain text; CC BY-SA dictionary data',
    licenseDetail:
      'Word-tagging from the CrossWire Bible Society KJV2003 OSIS module: "Any copyright that might be ' +
      'obtained for this effort is held by CrossWire Bible Society © 2003-2023 and CrossWire Bible ' +
      'Society hereby grants a general public license to use this text for any purpose." Dictionary glosses ' +
      '(lemma, transliteration, definitions) are the public-domain Strong’s data (James Strong, d. 1894) ' +
      'as structured by OpenScriptures, Copyright OpenScriptures, CC BY-SA.',
    install: importKjvStrongs,
  },
];

export function addonRequirementMet(addon: LibraryAddon, sources: Source[]): boolean {
  return sources.some((s) => s.title === addon.requiresSourceTitle);
}

// ---------- reference works (bundled, no network) ----------
//
// Standalone freeform texts shipped inside the app itself (under
// public/library/) rather than fetched from a remote URL — the same
// bundling trick src/seed.ts uses for the KJV/BBE seed data. Unlike
// LIBRARY_MANIFEST/LIBRARY_ADDONS, installing one of these never makes a
// network call.

export interface BundledLibraryEntry {
  id: string;
  title: string;
  language: string;
  type: SourceType;
  category: SourceCategory;
  license: string;
  licenseDetail: string;
  // Verse-keyed works read alongside a translation: they're picked in a
  // normal Bible pane and can join a sync group, so installing one must NOT
  // force open a dedicated pane the way a freeform text does.
  verseKeyed?: boolean;
  // Sub-group label for the Library panel. Patristic works are grouped by
  // series (Ante-Nicene Fathers, Nicene and Post-Nicene Fathers Series I/II),
  // the same way Bibles are grouped by language.
  series?: string;
  // A work with no series lists above the series groups by default; this
  // lists it below them instead (Zwingli and Bullinger, after Luther).
  listAfterSeries?: boolean;
  // Lists under Library → Add-ons instead of its category section: a
  // reference layer read beside the text (the Companion Bible) rather than a
  // standalone work.
  addon?: boolean;
  // Returns the new source's id so the caller can open it straight away.
  install: (onProgress: (msg: string) => void) => Promise<number>;
}

export const BUNDLED_LIBRARY: BundledLibraryEntry[] = [
  {
    id: 'companion_appendixes',
    title: COMPANION_APPENDIX_TITLE,
    language: 'en',
    type: 'commentary',
    category: 'commentary',
    license: 'public domain',
    licenseDetail:
      'E.W. Bullinger (1837–1913) — public domain. Scraped from Levend Water\'s public-domain hosting ' +
      '(levendwater.org/companion/) into a clean Markdown bundle shipped with the app; installs 198 short ' +
      'commentary articles as their own browsable source, no network call required. See ' +
      'tools/companion-bible-appendix/scrape.mjs for scrape provenance.',
    addon: true,
    install: installCompanionAppendixes,
  },
  {
    id: 'companion_notes',
    title: COMPANION_NOTES_TITLE,
    language: 'en',
    type: 'commentary',
    category: 'commentary',
    license: 'public domain',
    licenseDetail:
      'E.W. Bullinger (1837–1913) — public domain. The Companion Bible\'s verse-keyed marginal notes: ' +
      'his Structure diagrams, encoded as nested outlines so individual lines can be highlighted, bound ' +
      'and annotated, plus the side-notes themselves, with his scripture and appendix cross-references ' +
      'clickable. Reads alongside a translation in a normal pane. Hand-transcribed from the 1913 edition ' +
      'at the Internet Archive; see tools/companion-bible-notes/ for the transcription, its notation and its ' +
      'build script. This release covers the Old Testament, Genesis to Malachi.',
    verseKeyed: true,
    addon: true,
    install: installCompanionNotes,
  },
  {
    id: 'josephus_whiston',
    title: JOSEPHUS_TITLE,
    language: 'en',
    type: 'extra-biblical',
    category: 'historical',
    license: 'public domain',
    licenseDetail:
      'Flavius Josephus (c. 37–100 AD), translated by William Whiston (1737; translator died 1752) — ' +
      'public domain, from Project Gutenberg. One source containing the complete works: The Wars of ' +
      'the Jews, all twenty books of the Antiquities, The Life of Flavius Josephus and Against Apion ' +
      '— ~2,280 sections under a Work → Book → Chapter table of contents. Whiston\'s own translator ' +
      'footnotes are deliberately excluded, so the text is Josephus\'s only. Built by ' +
      'tools/josephus/build.mjs, which refuses any edition that isn\'t Whiston\'s.',
    install: installJosephus,
  },
  {
    id: 'ovid_riley',
    title: OVID_TITLE,
    language: 'en',
    type: 'extra-biblical',
    category: 'historical',
    license: 'public domain',
    licenseDetail:
      'Ovid (43 BC – AD 17/18), translated into English prose by Henry T. Riley (1851, Bohn\'s ' +
      'Classical Library; translator died 1878) — public domain, from Project Gutenberg ebooks ' +
      '21765 (Books I–VII, from the George Bell & Sons reprint of 1893) and 26073 (Books VIII–XV, ' +
      'from the David McKay reprint of 1899). One source containing the complete poem: 136 fables across ' +
      'fifteen books, under a Book → Fable table of contents. Unlike Whiston\'s Josephus, Riley\'s ' +
      'own apparatus is kept — his "Explanation" of each fable and all 1,273 of his footnotes read ' +
      'at the foot of the fable they belong to, not in the study footer, since he is commenting on ' +
      'a classical poem rather than on scripture. Each footnote is filed by the marker that points ' +
      'at it, so the mapping is exact. The reprints\' page and line locator numbers are stripped as ' +
      'typesetting artifacts, and both publishers\' introductions, the Synoptical View and the ' +
      'Gutenberg transcriber\'s own notes and indexes are excluded as apparatus. Built by ' +
      'tools/ovid/build.mjs, which refuses any edition that isn\'t Riley\'s.',
    install: installOvid,
  },
  {
    id: 'foxe_martyrs',
    title: FOXE_TITLE,
    language: 'en',
    type: 'extra-biblical',
    category: 'historical',
    license: 'public domain',
    licenseDetail:
      'Credited to John Foxe (1516/17–1587); published by The John C. Winston Co. — public domain, ' +
      'from Project Gutenberg (ebook #22400, released 2007), produced by the Online Distributed ' +
      'Proofreading Team. 2,715 paragraphs across 23 chapters of martyrdom accounts, from Stephen ' +
      'to the persecutions of the 1820s, under a Chapter → named entry table of contents with 195 ' +
      'named entries. ' +
      'Note the edition: this is a 19th-century compilation and abridgement built on Foxe\'s work ' +
      '— its own preface calls it "strictly ... a COMPILATION" — extended by its unnamed editor to ' +
      'cover persecution history down to 1830, not a transcription of Foxe\'s original 1563/1570 ' +
      '"Actes and Monuments". Built by tools/foxe/build.mjs, which refuses a file that no longer ' +
      'carries Gutenberg\'s licence boilerplate.',
    install: installFoxe,
  },
  {
    ...patristicVolume('anf01',
      'Ante-Nicene Fathers, Vol. 1: The Apostolic Fathers with Justin Martyr and Irenaeus'),
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Ante-Nicene Fathers',
    license: 'public domain',
    licenseDetail:
      'Ante-Nicene Fathers, Vol. 1. Edited by Alexander Roberts and James Donaldson (first published ' +
      '1867, Edinburgh); revised for the American edition by A. Cleveland Coxe (first published 1885, ' +
      'Buffalo, NY). All editors deceased before 1930; text in the public domain in the United States. ' +
      'Source: CCEL\'s ThML XML (ccel.org/ccel/schaff/anf01). Editorial footnotes (both Roberts/Donaldson ' +
      'and Coxe) are excluded from the text. Built by tools/anf/anf01/build.mjs.',
  },
  {
    ...patristicVolume('anf02',
      'Ante-Nicene Fathers, Vol. 2: Fathers of the Second Century'),
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Ante-Nicene Fathers',
    license: 'public domain',
    licenseDetail:
      'Ante-Nicene Fathers, Vol. 2. Edited by Alexander Roberts and James Donaldson (first published ' +
      '1867, Edinburgh); revised for the American edition by A. Cleveland Coxe (first published 1885, ' +
      'Buffalo, NY). All editors deceased before 1930; text in the public domain in the United States. ' +
      'Source: CCEL\'s ThML XML (ccel.org/ccel/schaff/anf02). Editorial footnotes (both Roberts/Donaldson ' +
      'and Coxe) are excluded from the text. Built by tools/anf/anf02/build.mjs.',
  },
  {
    ...patristicVolume('anf03',
      'Ante-Nicene Fathers, Vol. 3: Latin Christianity: Its Founder, Tertullian'),
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Ante-Nicene Fathers',
    license: 'public domain',
    licenseDetail:
      'Ante-Nicene Fathers, Vol. 3. Edited by Alexander Roberts and James Donaldson (first published ' +
      '1867, Edinburgh); revised for the American edition by A. Cleveland Coxe (first published 1885, ' +
      'Buffalo, NY). All editors deceased before 1930; text in the public domain in the United States. ' +
      'Source: CCEL\'s ThML XML (ccel.org/ccel/schaff/anf03). Editorial footnotes excluded. Built by tools/anf/anf03/build.mjs.',
  },
  {
    ...patristicVolume('anf04',
      'Ante-Nicene Fathers, Vol. 4: Tertullian, Part Fourth; Minucius Felix; Commodian; Origen, Parts First and Second'),
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Ante-Nicene Fathers',
    license: 'public domain',
    licenseDetail:
      'Ante-Nicene Fathers, Vol. 4. Edited by Alexander Roberts and James Donaldson (first published ' +
      '1867, Edinburgh); revised for the American edition by A. Cleveland Coxe (first published 1885, ' +
      'Buffalo, NY). All editors deceased before 1930; text in the public domain in the United States. ' +
      'Source: CCEL\'s ThML XML (ccel.org/ccel/schaff/anf04). Editorial footnotes excluded. Built by tools/anf/anf04/build.mjs.',
  },
  {
    ...patristicVolume('anf05',
      'Ante-Nicene Fathers, Vol. 5: Hippolytus, Cyprian, Caius, Novatian, Appendix'),
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Ante-Nicene Fathers',
    license: 'public domain',
    licenseDetail:
      'Ante-Nicene Fathers, Vol. 5. Edited by Alexander Roberts and James Donaldson (first published ' +
      '1867, Edinburgh); revised for the American edition by A. Cleveland Coxe (first published 1885, ' +
      'Buffalo, NY). All editors deceased before 1930; text in the public domain in the United States. ' +
      'Source: CCEL\'s ThML XML (ccel.org/ccel/schaff/anf05). Editorial footnotes excluded. Built by tools/anf/anf05/build.mjs.',
  },
  {
    ...patristicVolume('anf06',
      'Ante-Nicene Fathers, Vol. 6: Gregory Thaumaturgus, Dionysius the Great, Julius Africanus, Anatolius, and Minor Writers, Methodius, Arnobius'),
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Ante-Nicene Fathers',
    license: 'public domain',
    licenseDetail:
      'Ante-Nicene Fathers, Vol. 6. Edited by Alexander Roberts and James Donaldson (first published ' +
      '1867, Edinburgh); revised for the American edition by A. Cleveland Coxe (first published 1885, ' +
      'Buffalo, NY). All editors deceased before 1930; text in the public domain in the United States. ' +
      'Source: CCEL\'s ThML XML (ccel.org/ccel/schaff/anf06). Editorial footnotes excluded. Built by tools/anf/anf06/build.mjs.',
  },
  {
    ...patristicVolume('anf07',
      'Ante-Nicene Fathers, Vol. 7: Fathers of the Third and Fourth Centuries'),
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Ante-Nicene Fathers',
    license: 'public domain',
    licenseDetail:
      'Ante-Nicene Fathers, Vol. 7. Edited by Alexander Roberts and James Donaldson (first published ' +
      '1867, Edinburgh); revised for the American edition by A. Cleveland Coxe (first published 1885, ' +
      'Buffalo, NY). All editors deceased before 1930; text in the public domain in the United States. ' +
      'Source: CCEL\'s ThML XML (ccel.org/ccel/schaff/anf07). Editorial footnotes excluded. Built by tools/anf/anf07/build.mjs.',
  },
  {
    ...patristicVolume('anf08',
      'Ante-Nicene Fathers, Vol. 8: Fathers of the Third and Fourth Centuries (Continued)'),
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Ante-Nicene Fathers',
    license: 'public domain',
    licenseDetail:
      'Ante-Nicene Fathers, Vol. 8. Edited by Alexander Roberts and James Donaldson (first published ' +
      '1867, Edinburgh); revised for the American edition by A. Cleveland Coxe (first published 1885, ' +
      'Buffalo, NY). All editors deceased before 1930; text in the public domain in the United States. ' +
      'Source: CCEL\'s ThML XML (ccel.org/ccel/schaff/anf08). Editorial footnotes excluded. Built by tools/anf/anf08/build.mjs.',
  },
  {
    ...patristicVolume('anf09',
      'Ante-Nicene Fathers, Vol. 9: Recently Discovered Additions to Early Christian Literature'),
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Ante-Nicene Fathers',
    license: 'public domain',
    licenseDetail:
      'Ante-Nicene Fathers, Vol. 9. Edited by Alexander Roberts and James Donaldson (first published ' +
      '1867, Edinburgh); revised for the American edition by A. Cleveland Coxe (first published 1885, ' +
      'Buffalo, NY). All editors deceased before 1930; text in the public domain in the United States. ' +
      'Source: CCEL\'s ThML XML (ccel.org/ccel/schaff/anf09). Editorial footnotes excluded. Built by tools/anf/anf09/build.mjs.',
  },
  {
    // Shelved with the Ante-Nicene Fathers but deliberately NOT one of them:
    // the ANF translation predates the identification of Hippolytus as this
    // work's author, and carries nothing of the Apostolic Tradition. It is
    // listed after Vol. 9 so it reads as a supplement to the series rather
    // than a numbered continuation of it — and it is not Vol. 10, which is
    // the Roberts/Donaldson General Index (omitted for its own reasons).
    id: 'hippolytus_apostolic_tradition',
    title: HIPPOLYTUS_APOSTOLIC_TRADITION_TITLE,
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Ante-Nicene Fathers',
    license: 'public domain',
    licenseDetail:
      'Hippolytus of Rome (c. 170–235), The Apostolic Tradition — a separate addition to the '
      + 'Ante-Nicene Fathers shelf, not one of the numbered volumes. The work survives only through '
      + 'a Latin palimpsest and Sahidic, Arabic and Ethiopic versions, and was not attributed to '
      + 'Hippolytus until long after the ANF translation was made, so ANF Vol. 5 carries his '
      + 'Refutation and fragments but nothing of this. Translation by Burton Scott Easton, published '
      + '1934 by Cambridge University Press and printed in the United States with a US copyright '
      + 'notice — a domestic 1909-Act work whose 28-year term expired unrenewed. The Catalog of '
      + 'Copyright Entries, Third Series (Renewals) was checked across all four half-year volumes '
      + 'the renewal window could fall in (Jan–Jun 1961, Jul–Dec 1961, Jan–Jun 1962, Jul–Dec 1962) '
      + 'with no entry for Easton in any of them; Project Gutenberg clears it independently '
      + '(ebook #61614). Easton\'s introduction is included as its own section; his notes, footnotes '
      + 'and indexes are excluded. Gregory Dix\'s 1937 edition and the Dix/Chadwick 1968 revision '
      + 'remain in copyright and are not used. Built by '
      + 'tools/hippolytus-apostolic-tradition/build.mjs.',
    install: installHippolytusApostolicTradition,
  },
  {
    ...patristicVolume('npnf101',
      'Nicene and Post-Nicene Fathers, Series I, Vol. 1: Augustine: Prolegomena, Confessions, Letters'),
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Nicene and Post-Nicene Fathers, Series I',
    license: 'public domain',
    licenseDetail:
      'Nicene and Post-Nicene Fathers, Series I, Vol. 1. Edited by Philip Schaff (first published ' +
      '1886, Buffalo, NY, by the Christian Literature Publishing Co.). Editor deceased 1893; text in ' +
      'the public domain in the United States. Source: CCEL\'s ThML XML (ccel.org/ccel/schaff/npnf101). ' +
      'Editorial footnotes excluded. Built by tools/npnf1/build.mjs npnf101.',
  },
  {
    ...patristicVolume('npnf102',
      'Nicene and Post-Nicene Fathers, Series I, Vol. 2: Augustine: City of God, On Christian Doctrine'),
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Nicene and Post-Nicene Fathers, Series I',
    license: 'public domain',
    licenseDetail:
      'Nicene and Post-Nicene Fathers, Series I, Vol. 2. Edited by Philip Schaff (first published ' +
      '1886–1889, Buffalo, NY, by the Christian Literature Publishing Co.). Editor deceased 1893; text ' +
      'in the public domain in the United States. Source: CCEL\'s ThML XML (ccel.org/ccel/schaff/npnf102). ' +
      'Editorial footnotes excluded. Built by tools/npnf1/build.mjs npnf102.',
  },
  {
    ...patristicVolume('npnf103',
      'Nicene and Post-Nicene Fathers, Series I, Vol. 3: Augustine: On the Holy Trinity, Doctrinal Treatises, Moral Treatises'),
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Nicene and Post-Nicene Fathers, Series I',
    license: 'public domain',
    licenseDetail:
      'Nicene and Post-Nicene Fathers, Series I, Vol. 3. Edited by Philip Schaff (first published ' +
      '1886–1889, Buffalo, NY, by the Christian Literature Publishing Co.). Editor deceased 1893; text ' +
      'in the public domain in the United States. Source: CCEL\'s ThML XML (ccel.org/ccel/schaff/npnf103). ' +
      'Editorial footnotes excluded. Built by tools/npnf1/build.mjs npnf103.',
  },
  {
    ...patristicVolume('npnf104',
      'Nicene and Post-Nicene Fathers, Series I, Vol. 4: Augustine: Anti-Manichaean Writings, Anti-Donatist Writings'),
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Nicene and Post-Nicene Fathers, Series I',
    license: 'public domain',
    licenseDetail:
      'Nicene and Post-Nicene Fathers, Series I, Vol. 4. Edited by Philip Schaff (first published ' +
      '1886–1889, Buffalo, NY, by the Christian Literature Publishing Co.). Editor deceased 1893; text ' +
      'in the public domain in the United States. Source: CCEL\'s ThML XML (ccel.org/ccel/schaff/npnf104). ' +
      'Editorial footnotes excluded. Built by tools/npnf1/build.mjs npnf104.',
  },
  {
    ...patristicVolume('npnf105',
      'Nicene and Post-Nicene Fathers, Series I, Vol. 5: Augustine: Anti-Pelagian Writings'),
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Nicene and Post-Nicene Fathers, Series I',
    license: 'public domain',
    licenseDetail:
      'Nicene and Post-Nicene Fathers, Series I, Vol. 5. Edited by Philip Schaff (first published ' +
      '1886–1889, Buffalo, NY, by the Christian Literature Publishing Co.). Editor deceased 1893; text ' +
      'in the public domain in the United States. Source: CCEL\'s ThML XML (ccel.org/ccel/schaff/npnf105). ' +
      'Editorial footnotes excluded. Built by tools/npnf1/build.mjs npnf105.',
  },
  {
    ...patristicVolume('npnf106',
      'Nicene and Post-Nicene Fathers, Series I, Vol. 6: Augustine: Sermon on the Mount, Harmony of the Gospels, Homilies on the Gospels'),
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Nicene and Post-Nicene Fathers, Series I',
    license: 'public domain',
    licenseDetail:
      'Nicene and Post-Nicene Fathers, Series I, Vol. 6. Edited by Philip Schaff (first published ' +
      '1886–1889, Buffalo, NY, by the Christian Literature Publishing Co.). Editor deceased 1893; text ' +
      'in the public domain in the United States. Source: CCEL\'s ThML XML (ccel.org/ccel/schaff/npnf106). ' +
      'Editorial footnotes excluded. Built by tools/npnf1/build.mjs npnf106.',
  },
  {
    ...patristicVolume('npnf107',
      'Nicene and Post-Nicene Fathers, Series I, Vol. 7: Augustine: Homilies on the Gospel of John, Homilies on the First Epistle of John, Soliloquies'),
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Nicene and Post-Nicene Fathers, Series I',
    license: 'public domain',
    licenseDetail:
      'Nicene and Post-Nicene Fathers, Series I, Vol. 7. Edited by Philip Schaff (first published ' +
      '1886–1889, Buffalo, NY, by the Christian Literature Publishing Co.). Editor deceased 1893; text ' +
      'in the public domain in the United States. Source: CCEL\'s ThML XML (ccel.org/ccel/schaff/npnf107). ' +
      'Editorial footnotes excluded. Built by tools/npnf1/build.mjs npnf107.',
  },
  {
    ...patristicVolume('npnf108',
      'Nicene and Post-Nicene Fathers, Series I, Vol. 8: Augustine: Expositions on the Psalms'),
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Nicene and Post-Nicene Fathers, Series I',
    license: 'public domain',
    licenseDetail:
      'Nicene and Post-Nicene Fathers, Series I, Vol. 8. Edited by Philip Schaff (first published ' +
      '1886–1889, Buffalo, NY, by the Christian Literature Publishing Co.). Editor deceased 1893; text ' +
      'in the public domain in the United States. Source: CCEL\'s ThML XML (ccel.org/ccel/schaff/npnf108). ' +
      'Editorial footnotes excluded. Built by tools/npnf1/build.mjs npnf108.',
  },
  {
    ...patristicVolume('npnf109',
      'Nicene and Post-Nicene Fathers, Series I, Vol. 9: Chrysostom: On the Priesthood, Ascetic Treatises, Select Homilies and Letters, Homilies on the Statues'),
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Nicene and Post-Nicene Fathers, Series I',
    license: 'public domain',
    licenseDetail:
      'Nicene and Post-Nicene Fathers, Series I, Vol. 9. Edited by Philip Schaff (first published ' +
      '1886–1889, Buffalo, NY, by the Christian Literature Publishing Co.). Editor deceased 1893; text ' +
      'in the public domain in the United States. Source: CCEL\'s ThML XML (ccel.org/ccel/schaff/npnf109). ' +
      'Editorial footnotes excluded. Built by tools/npnf1/build.mjs npnf109.',
  },
  {
    ...patristicVolume('npnf110',
      'Nicene and Post-Nicene Fathers, Series I, Vol. 10: Chrysostom: Homilies on the Gospel of St. Matthew'),
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Nicene and Post-Nicene Fathers, Series I',
    license: 'public domain',
    licenseDetail:
      'Nicene and Post-Nicene Fathers, Series I, Vol. 10. Edited by Philip Schaff (first published ' +
      '1886–1889, Buffalo, NY, by the Christian Literature Publishing Co.). Editor deceased 1893; text ' +
      'in the public domain in the United States. Source: CCEL\'s ThML XML (ccel.org/ccel/schaff/npnf110). ' +
      'Editorial footnotes excluded. Built by tools/npnf1/build.mjs npnf110.',
  },
  {
    ...patristicVolume('npnf111',
      'Nicene and Post-Nicene Fathers, Series I, Vol. 11: Chrysostom: Homilies on the Acts of the Apostles and the Epistle to the Romans'),
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Nicene and Post-Nicene Fathers, Series I',
    license: 'public domain',
    licenseDetail:
      'Nicene and Post-Nicene Fathers, Series I, Vol. 11. Edited by Philip Schaff (first published ' +
      '1886–1889, Buffalo, NY, by the Christian Literature Publishing Co.). Editor deceased 1893; text ' +
      'in the public domain in the United States. Source: CCEL\'s ThML XML (ccel.org/ccel/schaff/npnf111). ' +
      'Editorial footnotes excluded. Built by tools/npnf1/build.mjs npnf111.',
  },
  {
    ...patristicVolume('npnf112',
      'Nicene and Post-Nicene Fathers, Series I, Vol. 12: Chrysostom: Homilies on First and Second Corinthians'),
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Nicene and Post-Nicene Fathers, Series I',
    license: 'public domain',
    licenseDetail:
      'Nicene and Post-Nicene Fathers, Series I, Vol. 12. Edited by Philip Schaff (first published ' +
      '1886–1889, Buffalo, NY, by the Christian Literature Publishing Co.). Editor deceased 1893; text ' +
      'in the public domain in the United States. Source: CCEL\'s ThML XML (ccel.org/ccel/schaff/npnf112). ' +
      'Editorial footnotes excluded. Built by tools/npnf1/build.mjs npnf112.',
  },
  {
    ...patristicVolume('npnf113',
      'Nicene and Post-Nicene Fathers, Series I, Vol. 13: Chrysostom: Homilies on Galatians, Ephesians, Philippians, Colossians, Thessalonians, Timothy, Titus, and Philemon'),
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Nicene and Post-Nicene Fathers, Series I',
    license: 'public domain',
    licenseDetail:
      'Nicene and Post-Nicene Fathers, Series I, Vol. 13. Edited by Philip Schaff (first published ' +
      '1886–1889, Buffalo, NY, by the Christian Literature Publishing Co.). Editor deceased 1893; text ' +
      'in the public domain in the United States. Source: CCEL\'s ThML XML (ccel.org/ccel/schaff/npnf113). ' +
      'Editorial footnotes excluded. Built by tools/npnf1/build.mjs npnf113.',
  },
  {
    ...patristicVolume('npnf114',
      'Nicene and Post-Nicene Fathers, Series I, Vol. 14: Chrysostom: Homilies on the Gospel of St. John, Homilies on Hebrews'),
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Nicene and Post-Nicene Fathers, Series I',
    license: 'public domain',
    licenseDetail:
      'Nicene and Post-Nicene Fathers, Series I, Vol. 14. Edited by Philip Schaff (first published ' +
      '1886–1889, Buffalo, NY, by the Christian Literature Publishing Co.). Editor deceased 1893; text ' +
      'in the public domain in the United States. Source: CCEL\'s ThML XML (ccel.org/ccel/schaff/npnf114). ' +
      'Editorial footnotes excluded. Built by tools/npnf1/build.mjs npnf114.',
  },
  {
    ...patristicVolume('npnf201',
      'Nicene and Post-Nicene Fathers, Series II, Vol. 1: Eusebius: Church History, Life of Constantine the Great, Oration in Praise of Constantine'),
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Nicene and Post-Nicene Fathers, Series II',
    license: 'public domain',
    licenseDetail:
      'Nicene and Post-Nicene Fathers, Series II, Vol. 1. Edited by Philip Schaff and Henry Wace ' +
      '(first published 1890, New York, by the Christian Literature Publishing Co.). Both editors ' +
      'deceased before 1925 (Schaff 1893, Wace 1924); text in the public domain in the United States. ' +
      'Source: CCEL\'s ThML XML (ccel.org/ccel/schaff/npnf201). Editorial footnotes excluded. ' +
      'Built by tools/npnf2/npnf201/build.mjs.',
  },
  {
    ...patristicVolume('npnf202',
      'Nicene and Post-Nicene Fathers, Series II, Vol. 2: Socrates, Sozomenus: Church Histories'),
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Nicene and Post-Nicene Fathers, Series II',
    license: 'public domain',
    licenseDetail:
      'Nicene and Post-Nicene Fathers, Series II, Vol. 2. Edited by Philip Schaff and Henry Wace ' +
      '(first published 1890, New York, by the Christian Literature Publishing Co.). Both editors ' +
      'deceased before 1925 (Schaff 1893, Wace 1924); text in the public domain in the United States. ' +
      'Source: CCEL\'s ThML XML (ccel.org/ccel/schaff/npnf202). Editorial footnotes excluded. ' +
      'Built by tools/npnf2/npnf202/build.mjs.',
  },
  {
    ...patristicVolume('npnf203',
      'Nicene and Post-Nicene Fathers, Series II, Vol. 3: Theodoret, Jerome and Gennadius, Rufinus and Jerome: Historical Writings'),
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Nicene and Post-Nicene Fathers, Series II',
    license: 'public domain',
    licenseDetail:
      'Nicene and Post-Nicene Fathers, Series II, Vol. 3. Edited by Philip Schaff and Henry Wace ' +
      '(first published 1892, New York, by the Christian Literature Publishing Co.). Both editors ' +
      'deceased before 1925 (Schaff 1893, Wace 1924); text in the public domain in the United States. ' +
      'Source: CCEL\'s ThML XML (ccel.org/ccel/schaff/npnf203). Editorial footnotes excluded. ' +
      'Built by tools/npnf2/npnf203/build.mjs.',
  },
  {
    ...patristicVolume('npnf204',
      'Nicene and Post-Nicene Fathers, Series II, Vol. 4: Athanasius: Select Works and Letters'),
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Nicene and Post-Nicene Fathers, Series II',
    license: 'public domain',
    licenseDetail:
      'Nicene and Post-Nicene Fathers, Series II, Vol. 4. Edited by Philip Schaff and Henry Wace, ' +
      'this volume edited by Archibald Robertson (first published 1892, New York, by the Christian Literature ' +
      'Publishing Co.). All editors deceased before 1935 (Schaff 1893, Wace 1924, Robertson 1931); ' +
      'text in the public domain in the United States. ' +
      'Source: CCEL\'s ThML XML (ccel.org/ccel/schaff/npnf204). Editorial footnotes excluded. ' +
      'Built by tools/npnf2/npnf204/build.mjs.',
  },
  {
    ...patristicVolume('npnf205',
      'Nicene and Post-Nicene Fathers, Series II, Vol. 5: Gregory of Nyssa: Dogmatic Treatises, Select Writings and Letters'),
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Nicene and Post-Nicene Fathers, Series II',
    license: 'public domain',
    licenseDetail:
      'Nicene and Post-Nicene Fathers, Series II, Vol. 5. Edited by Philip Schaff and Henry Wace, ' +
      'translated by William Moore and Henry Austin Wilson (first published 1892, New York, by the Christian Literature ' +
      'Publishing Co.). Both editors deceased before 1925 (Schaff 1893, Wace 1924); text in the ' +
      'public domain in the United States. ' +
      'Source: CCEL\'s ThML XML (ccel.org/ccel/schaff/npnf205). Editorial footnotes excluded. ' +
      'Built by tools/npnf2/npnf205/build.mjs.',
  },
  {
    ...patristicVolume('npnf206',
      'Nicene and Post-Nicene Fathers, Series II, Vol. 6: Jerome: The Principal Works of St. Jerome'),
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Nicene and Post-Nicene Fathers, Series II',
    license: 'public domain',
    licenseDetail:
      'Nicene and Post-Nicene Fathers, Series II, Vol. 6. Edited by Philip Schaff and Henry Wace, ' +
      'translated by W. H. Fremantle with G. Lewis and W. G. Martley (first published 1892, New York, by the Christian Literature ' +
      'Publishing Co.). Both editors deceased before 1925 (Schaff 1893, Wace 1924); text in the ' +
      'public domain in the United States. ' +
      'Source: CCEL\'s ThML XML (ccel.org/ccel/schaff/npnf206). Editorial footnotes excluded. ' +
      'Built by tools/npnf2/npnf206/build.mjs.',
  },
  {
    ...patristicVolume('npnf207',
      'Nicene and Post-Nicene Fathers, Series II, Vol. 7: Cyril of Jerusalem, Gregory Nazianzen'),
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Nicene and Post-Nicene Fathers, Series II',
    license: 'public domain',
    licenseDetail:
      'Nicene and Post-Nicene Fathers, Series II, Vol. 7. Edited by Philip Schaff and Henry Wace, ' +
      'Cyril of Jerusalem translated by Edwin Hamilton Gifford and Gregory Nazianzen by Charles Gordon ' +
      'Browne and James Edward Swallow (first published 1894, New York, by the Christian Literature ' +
      'Publishing Co.). Both editors deceased before 1925 (Schaff 1893, Wace 1924); text in the ' +
      'public domain in the United States. ' +
      'Source: CCEL\'s ThML XML (ccel.org/ccel/schaff/npnf207). Editorial footnotes excluded. ' +
      'Built by tools/npnf2/npnf207/build.mjs.',
  },
  {
    ...patristicVolume('npnf208',
      'Nicene and Post-Nicene Fathers, Series II, Vol. 8: Basil: Letters and Select Works'),
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Nicene and Post-Nicene Fathers, Series II',
    license: 'public domain',
    licenseDetail:
      'Nicene and Post-Nicene Fathers, Series II, Vol. 8. Edited by Philip Schaff and Henry Wace, ' +
      'translated with notes by Blomfield Jackson (first published 1895, New York, by the Christian ' +
      'Literature Publishing Co.). Both editors deceased before 1925 (Schaff 1893, Wace 1924); text ' +
      'in the public domain in the United States. ' +
      'Source: CCEL\'s ThML XML (ccel.org/ccel/schaff/npnf208). Editorial footnotes excluded. ' +
      'Built by tools/npnf2/npnf208/build.mjs.',
  },
  {
    ...patristicVolume('npnf209',
      'Nicene and Post-Nicene Fathers, Series II, Vol. 9: Hilary of Poitiers, John of Damascus'),
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Nicene and Post-Nicene Fathers, Series II',
    license: 'public domain',
    licenseDetail:
      'Nicene and Post-Nicene Fathers, Series II, Vol. 9. Edited by Philip Schaff and Henry Wace, ' +
      'Hilary of Poitiers translated by E. W. Watson and L. Pullan under the editorship of W. Sanday ' +
      'and John of Damascus by S. D. F. Salmond (first published 1899, New York, by the Christian ' +
      'Literature Publishing Co.). Both editors deceased before 1925 (Schaff 1893, Wace 1924); text ' +
      'in the public domain in the United States. ' +
      'Source: CCEL\'s ThML XML (ccel.org/ccel/schaff/npnf209). Editorial footnotes excluded. ' +
      'Built by tools/npnf2/npnf209/build.mjs.',
  },
  {
    ...patristicVolume('npnf210',
      'Nicene and Post-Nicene Fathers, Series II, Vol. 10: Ambrose: Select Works and Letters'),
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Nicene and Post-Nicene Fathers, Series II',
    license: 'public domain',
    licenseDetail:
      'Nicene and Post-Nicene Fathers, Series II, Vol. 10. Edited by Philip Schaff and Henry Wace, '
      + 'translated by H. de Romestin with E. de Romestin and H. T. F. Duckworth (first published 1896, New '
      + 'York, by the Christian Literature Publishing Co.). Published in the United States before 1929; text '
      + 'in the public domain in the United States. Source: CCEL\'s ThML XML (ccel.org/ccel/schaff/npnf210). '
      + 'Editorial footnotes excluded. Built by tools/npnf2/npnf210/build.mjs.',
  },
  {
    ...patristicVolume('npnf211',
      'Nicene and Post-Nicene Fathers, Series II, Vol. 11: Sulpitius Severus, Vincent of Lérins, John Cassian'),
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Nicene and Post-Nicene Fathers, Series II',
    license: 'public domain',
    licenseDetail:
      'Nicene and Post-Nicene Fathers, Series II, Vol. 11. Edited by Philip Schaff and Henry Wace; '
      + 'Sulpitius Severus translated by Alexander Roberts, Vincent of Lérins by C. A. Heurtley, and John '
      + 'Cassian by Edgar C. S. Gibson (first published 1894, New York, by the Christian Literature '
      + 'Publishing Co.). Published in the United States before 1929; text in the public domain in the United '
      + 'States. Source: CCEL\'s ThML XML (ccel.org/ccel/schaff/npnf211). Editorial footnotes excluded. Built '
      + 'by tools/npnf2/npnf211/build.mjs.',
  },
  {
    ...patristicVolume('npnf212',
      'Nicene and Post-Nicene Fathers, Series II, Vol. 12: Leo the Great, Gregory the Great (Part I)'),
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Nicene and Post-Nicene Fathers, Series II',
    license: 'public domain',
    licenseDetail:
      'Nicene and Post-Nicene Fathers, Series II, Vol. 12. Edited by Philip Schaff and Henry Wace; Leo the '
      + 'Great translated by Charles Lett Feltoe and Gregory the Great by James Barmby (first published 1895, '
      + 'New York, by the Christian Literature Publishing Co.). Published in the United States before 1929; '
      + 'text in the public domain in the United States. Source: CCEL\'s ThML XML '
      + '(ccel.org/ccel/schaff/npnf212). Editorial footnotes excluded. Built by '
      + 'tools/npnf2/npnf212/build.mjs.',
  },
  {
    ...patristicVolume('npnf213',
      'Nicene and Post-Nicene Fathers, Series II, Vol. 13: Gregory the Great (Part II), Ephraim Syrus, Aphrahat'),
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Nicene and Post-Nicene Fathers, Series II',
    license: 'public domain',
    licenseDetail:
      'Nicene and Post-Nicene Fathers, Series II, Vol. 13. Edited by Philip Schaff and Henry Wace; Gregory '
      + 'the Great translated by James Barmby, Ephraim Syrus by J. B. Morris, A. Edward Johnston and J. T. S. '
      + 'Stopford, and Aphrahat edited and translated by John Gwynn (first published 1898, New York, by the '
      + 'Christian Literature Publishing Co.). Published in the United States before 1929; text in the public '
      + 'domain in the United States. Source: CCEL\'s ThML XML (ccel.org/ccel/schaff/npnf213). Editorial '
      + 'footnotes excluded. Built by tools/npnf2/npnf213/build.mjs.',
  },
  {
    ...patristicVolume('npnf214',
      'Nicene and Post-Nicene Fathers, Series II, Vol. 14: The Seven Ecumenical Councils'),
    language: 'en',
    type: 'extra-biblical',
    category: 'patristic',
    series: 'Nicene and Post-Nicene Fathers, Series II',
    license: 'public domain',
    licenseDetail:
      'Nicene and Post-Nicene Fathers, Series II, Vol. 14. Series edited by Philip Schaff and Henry Wace; '
      + 'this volume edited, with notes and translations, by Henry R. Percival (first published 1900, New '
      + 'York, by the Christian Literature Publishing Co.). Published in the United States before 1929; text '
      + 'in the public domain in the United States. Source: CCEL\'s ThML XML (ccel.org/ccel/schaff/npnf214). '
      + 'Editorial footnotes excluded. Built by tools/npnf2/npnf214/build.mjs.',
  },
  {
    id: 'smiths_dictionary',
    title: SMITHS_TITLE,
    language: 'en',
    type: 'reference',
    category: 'dictionary',
    license: 'public domain',
    licenseDetail:
      "Dr. William Smith (1813–1893), Smith's Bible Dictionary, 1884 — public domain. Text from the "
      + 'CrossWire SWORD "Smith" module (DistributionLicense: Public Domain), a hand-transcribed edition '
      + 'chosen over the archive.org page scans, whose OCR text is heavily corrupted and covers only one '
      + 'volume of four. ~4,600 headword articles; reads in the study footer\'s Dictionary tab, not in a '
      + 'pane. Built by tools/smiths-dictionary/build.mjs, which refuses any module not marked public domain.',
    install: installSmiths,
  },
  {
    id: 'easton_dictionary',
    title: EASTON_TITLE,
    language: 'en',
    type: 'reference',
    category: 'dictionary',
    license: 'public domain',
    licenseDetail:
      'M. G. Easton (1823–1894), Illustrated Bible Dictionary, 3rd ed., Thomas Nelson, 1897 — public domain. '
      + 'Text from the CrossWire SWORD "Easton" module v2.0.1 (DistributionLicense: Public Domain; text via '
      + 'CCEL), without the illustrations, which the module does not include. 3,963 headword articles; reads '
      + 'in the study footer\'s Dictionary tab. Built by tools/easton-dictionary/build.mjs, which refuses any '
      + 'module not marked public domain.',
    install: installEaston,
  },
  {
    id: 'isbe_encyclopedia',
    title: ISBE_TITLE,
    language: 'en',
    type: 'reference',
    category: 'dictionary',
    license: 'public domain',
    licenseDetail:
      'The International Standard Bible Encyclopedia, James Orr (1844–1913), general editor; Howard-Severance, '
      + 'Chicago, 1915 — public domain. Text from the CrossWire SWORD "ISBE" module v2.2 (DistributionLicense: '
      + 'Public Domain). Passages sampled against the 1915 scans match the 1915 text, but the module credits '
      + 'Melvin Grove Kyle as revising editor (a 1929-revision post), so the exact printing is not determined. '
      + 'Greek and Hebrew appear only in transliteration: the module omits the original script. Not the '
      + 'Bromiley revision (1979–). 9,349 articles; reads in the study footer\'s Dictionary tab. Built by '
      + 'tools/isbe-encyclopedia/build.mjs, which refuses any module not marked public domain.',
    install: installIsbe,
  },
  {
    id: 'hitchcock_names',
    title: HITCHCOCK_TITLE,
    language: 'en',
    type: 'reference',
    category: 'dictionary',
    license: 'public domain',
    licenseDetail:
      "Hitchcock's Bible Names Dictionary, from Roswell D. Hitchcock's New and Complete Analysis of the Holy Bible "
      + '(1869) — public domain. Text from the CrossWire SWORD "Hitchcock" module v2.0 (DistributionLicense: Public '
      + 'Domain), itself built from the CCEL text. Seven names the module merges into the entry before them are split '
      + 'back out. 2,623 names with their meanings; reads in the study footer’s Dictionary tab. Built by '
      + 'tools/hitchcock-dictionary/build.mjs, which refuses any module not marked public domain.',
    install: installHitchcock,
  },
  {
    id: 'jfb_commentary',
    title: JFB_TITLE,
    language: 'en',
    type: 'footer-commentary',
    category: 'commentary',
    verseKeyed: true,
    license: 'public domain',
    licenseDetail:
      'Robert Jamieson (1802–1880), A. R. Fausset (1821–1910) and David Brown (1803–1897), '
      + 'Commentary Critical and Explanatory on the Whole Bible, 1871 — public domain; all three authors '
      + "died more than a century ago. Text from the CrossWire Bible Society's OSIS edition "
      + "(DistributionLicense: Public Domain), derived from CCEL's transcription. 19,442 verse-anchored "
      + "comments across all 66 books; reads in the study footer's Commentary tab, following Pane 1's "
      + 'chapter, not in a pane of its own. The introductions and the chronological tables of the Parables '
      + 'and Miracles are excluded — they anchor to no verse (see jfb/jfb-exclusions.txt). Built by '
      + 'tools/jfb/build.mjs, which refuses any module not marked public domain.',
    install: installJfb,
  },
  // Calvin's Commentaries: ONE source folded from the 23 bundles on disk —
  // see calvinCommentariesImport.ts for why the earlier per-book-group split
  // was withdrawn, and why the footer's single dropdown is what decided it.
  {
    id: 'calvin_commentaries',
    title: CALVIN_TITLE,
    language: 'en',
    type: 'footer-commentary' as SourceType,
    category: 'commentary' as SourceCategory,
    // Read in the study footer's Commentary tab, like JFB — never in a pane.
    verseKeyed: true,
    license: 'public domain',
    licenseDetail:
      'John Calvin (1509–1564) — public domain. His complete verse-by-verse commentaries: '
      + '13,459 comments across the 48 of the 66 books he wrote on, in one install that follows '
      + "the reading pane's chapter wherever it goes. He never commented on Judges through "
      + 'Esther, Job, Proverbs, Ecclesiastes, Song of Solomon, 2 John, 3 John or Revelation, and '
      + 'the strip simply reports no commentary there. Reads in the study footer’s Commentary '
      + "tab beside the Jamieson, Fausset & Brown commentary, not in a pane of its own; his "
      + 'opening catchword on each verse is kept in bold so the strip stays skimmable. One entry '
      + 'per comment, so a highlight, note or link binds the whole comment. Exodus to Deuteronomy '
      + 'and Matthew/Mark/Luke are his two Harmonies, which treat corresponding passages '
      + 'together — each comment still files under the one verse it is keyed to. English text '
      + 'from the Calvin Translation Society edition (Edinburgh, 1844–56), translated by a team '
      + 'of period translators including John King, Charles Bingham, James Anderson and William '
      + "Pringle, and digitised by CCEL from the OnLine Bible project's transcription of all 45 "
      + "volumes. Calvin's own Scripture citations are kept; the parallel Authorised Version / "
      + "Calvin's-Latin Scripture tables, the CTS editors' footnotes and the volumes' front and "
      + 'back matter are excluded and logged to tools/calvin-commentaries/exclusions.txt. Built '
      + 'by tools/calvin-commentaries/build.mjs, which refuses any volume that does not declare '
      + 'itself public domain and name Calvin as its author.',
    install: installCalvinCommentaries,
  },
  // The Talmud ships as six sources, one per Seder — see talmudImport.ts for
  // why it isn't one atomic install the way Josephus is. Generated rather
  // than written out six times: the six differ only in Seder name and
  // tractate count, so a copy-pasted block would be five chances to get the
  // licence note subtly wrong on the one non-public-domain text here.
  ...TALMUD_SEDARIM.map((seder) => ({
    id: `talmud_${seder.key}`,
    title: talmudTitle(seder),
    language: 'en',
    type: 'extra-biblical' as SourceType,
    category: 'rabbinic' as SourceCategory,
    series: 'Babylonian Talmud',
    license: 'CC BY-NC 4.0',
    licenseDetail:
      `${seder.label} of the Babylonian Talmud — ${seder.tractates} `
      + `tractate${seder.tractates === 1 ? '' : 's'}, under a Seder → Tractate → Daf table of `
      + 'contents, one entry per paragraph so any passage can be highlighted, annotated and bound. '
      + 'English translation by Rabbi Adin Even-Israel Steinsaltz, from the William Davidson digital '
      + 'edition of the Koren Noé Talmud (Koren Publishers Jerusalem), underwritten by the William '
      + 'Davidson Foundation and published by Sefaria. NOT public domain: licensed CC BY-NC 4.0, free to '
      + 'share with attribution for NON-COMMERCIAL use only — the one text in this Library carrying '
      + 'a non-commercial restriction (see the note under this section). Steinsaltz’s explanatory '
      + 'expansions are interleaved with the literal text, as in the printed edition. Built by '
      + 'tools/talmud/build.mjs, which refuses any version Sefaria does not report as CC-BY-NC.',
    install: installTalmudSeder(seder),
  })),
  {
    id: 'yerushalmi',
    title: YERUSHALMI_TITLE,
    language: 'en',
    type: 'extra-biblical' as SourceType,
    category: 'rabbinic' as SourceCategory,
    series: 'Jerusalem Talmud',
    license: 'CC BY',
    licenseDetail:
      'The complete Jerusalem Talmud — 39 tractates across five Sedarim, under a Seder → '
      + 'Tractate → Chapter:Halakhah table of contents, one entry per paragraph so any passage '
      + 'can be highlighted, annotated and bound. Cited by chapter and halakhah ("Berakhot 1:1"), '
      + 'not by daf: the Yerushalmi has no standard pagination. English translation by Heinrich W. '
      + 'Guggenheimer, published in 17 volumes by Walter de Gruyter (Berlin, 1999–2015) and '
      + 'digitised by Sefaria. NOT public domain, but licensed CC BY — attribution only, with '
      + 'none of the non-commercial restriction the Bavli carries. Guggenheimer’s explanatory '
      + 'footnotes are omitted (see the note under this section). Built by tools/yerushalmi/build.mjs, '
      + 'which refuses any version Sefaria does not report as CC-BY.',
    install: installYerushalmi,
  },
  ...LUTHER_VOLUMES.map((vol) => ({
    id: `luther_${vol.key}`,
    title: lutherTitle(vol),
    language: 'en',
    type: 'extra-biblical' as SourceType,
    category: 'reformation' as SourceCategory,
    series: 'Works of Martin Luther (Philadelphia Edition)',
    license: 'public domain',
    licenseDetail:
      `Volume ${vol.roman} of "Works of Martin Luther, with Introductions and Notes" — the `
      + `Philadelphia Edition, ${vol.digitisation.kind === 'archive'
        ? 'A. J. Holman Company and The Castle Press'
        : 'A. J. Holman Company'}, ${vol.year}, in which a team of Lutheran `
      + 'scholars (Henry Eyster Jacobs, Adolph Spaeth, Charles M. Jacobs, A. T. W. Steinhaeuser, '
      + 'J. J. Schindel, W. A. Lambert, A. Steimle and others) translated Luther directly from the '
      + `German and Latin. ${vol.treatises} treatises, sermons and open letters, one book each`
      + (vol.hasFrontMatterBook ? ', alongside the volume\'s own introduction and translators\' note' : '')
      + ', under a Work → Section table of contents, one entry per paragraph so any passage can be '
      + 'highlighted, annotated and bound. Each work keeps its own scholarly introduction and its '
      + 'translator\'s signature; the editors\' numbered footnotes are excluded from the text and '
      + 'logged to tools/luther/luther-exclusions.txt. '
      + (vol.digitisation.kind === 'archive'
        // Volume III's provenance is genuinely different from I–II's and is
        // spelled out rather than smoothed over: a later printing, a
        // different imprint, a different route to public domain, and a text
        // recovered from OCR rather than from a proof-read transcription.
        ? 'This volume carries the A. J. Holman Company and The Castle Press imprint, which the '
          + 'set adds from Volume III on; its title page prints no edition name, and the name '
          + '"Philadelphia Edition" in fact belongs to the later Muhlenberg Press reprint. Public '
          + 'domain — published 1930, so its 95-year US copyright term expired on 1 January 2026. '
          + 'That date is read off the printed copyright notice, not from Internet Archive\'s '
          + 'catalogue record, which gives the six-volume set\'s date of 1915 and is wrong for '
          + `this volume. Text recovered from the page scan (${vol.digitisation.iaIdentifier}, `
          + 'Princeton Theological Seminary copy) by tools/luther/vol3-normalise.mjs, which '
          + 'rebuilds the printed marginal notes and footnotes from the scan\'s own page geometry '
          + 'and is checked against two further scans of the volume. Being OCR rather than a '
          + 'transcription, it carries occasional misread words; marginal Scripture references '
          + 'are kept only where they resolve to a real book and chapter, and the rest are '
          + 'dropped and logged rather than shown wrong.'
        : 'Public domain — US copyright on a '
          + `${vol.year} publication has long expired — digitised by Project Gutenberg `
          + `(ebook #${vol.digitisation.gutenbergId}), produced by Michael McDermott from `
          + 'Internet Archive scans.')
      + ' Built by tools/luther/build.mjs, which refuses any file that does not name this edition '
      + 'and volume, and refuses to drop a single paragraph without logging it.',
    install: installLutherVolume(vol),
  })),
  {
    id: 'calvin_institutes',
    series: 'Works of John Calvin',
    title: CALVIN_INSTITUTES_TITLE,
    language: 'en',
    type: 'extra-biblical' as SourceType,
    category: 'reformation' as SourceCategory,
    license: 'public domain',
    licenseDetail:
      'John Calvin (1509–1564), Institutes of the Christian Religion — public domain, in Henry '
      + "Beveridge's English translation, first published 1845 for the Calvin Translation Society "
      + '(Beveridge died 1863). His systematic theology, and the anchor of the Reformed tradition: '
      + 'the four Books in 80 chapters and 1,394 numbered sections, under a Book → Chapter → Section '
      + 'table of contents, cited the standard way (1.7.4) and one entry per paragraph so any '
      + "passage can be highlighted, annotated and bound. Calvin's prefatory address to King "
      + "Francis I and his other prefaces are included, as is the edition's appended digest, the "
      + "One Hundred Aphorisms; each chapter's printed analytical outline is kept and shown set "
      + "apart from Calvin's own prose. Beveridge was chosen over John Allen's 1813 translation "
      + "(Project Gutenberg) and Thomas Norton's archaic 1561 as the standard and most commonly "
      + 'cited English rendering. Text from CCEL, which declares it public domain. NOTE: CCEL’s '
      + 'file also carries a modern editorial introduction by John Murray (1898–1975), written for '
      + 'a 20th-century reprint and still in copyright — it is NOT included, and '
      + 'tools/calvin-institutes/build.mjs refuses to build if it cannot find and remove it. '
      + "Beveridge's footnotes and CCEL's reference tables and indexes are excluded and logged to "
      + "tools/calvin-institutes/exclusions.txt; Calvin's own Scripture citations are kept, and link to the verse.",
    install: installCalvinInstitutes,
  },
  {
    id: 'calvin_prefaces',
    series: 'Works of John Calvin',
    title: CALVIN_PREFACES_TITLE,
    language: 'en',
    type: 'extra-biblical' as SourceType,
    category: 'reformation' as SourceCategory,
    license: 'public domain',
    licenseDetail:
      'John Calvin (1509–1564), the Arguments, Prefaces and Epistles Dedicatory from his '
      + 'Commentaries — public domain, in the Calvin Translation Society’s English translation '
      + '(Edinburgh, 1844–56), from CCEL, which declares every volume public domain. 57 pieces '
      + 'in 22 groups: the Argument introducing each biblical book, his prefaces (among them the '
      + 'autobiographical Preface to the Psalms and his prefaces to eight of the Minor Prophets), and the '
      + 'dedications to Edward VI, Queen Elizabeth, Gustavus of Sweden, Sigismund Augustus of '
      + 'Poland, Farel and Viret and others. They introduce whole books rather than verses, so '
      + 'they are read here as prose, not in the study footer beside the verse commentary. Only '
      + 'Calvin’s own writing is included, each piece chosen by name: the dedications and prefaces '
      + 'by his translators, printers and editors are left out. Built by '
      + 'tools/calvin-commentaries/build.mjs.',
    install: installCalvinPrefaces,
  },
  {
    id: 'calvin_prayers',
    series: 'Works of John Calvin',
    title: CALVIN_PRAYERS_TITLE,
    language: 'en',
    type: 'commentary' as SourceType,
    category: 'reformation' as SourceCategory,
    verseKeyed: true,
    license: 'public domain',
    licenseDetail:
      'John Calvin (1509–1564), the 524 prayers closing his lectures on Jeremiah, Lamentations, '
      + 'Ezekiel, Daniel and the Minor Prophets — public domain, in the Calvin Translation '
      + 'Society’s English translation (Edinburgh, 1844–56), from CCEL, which declares every '
      + 'volume public domain. Pick it in any Bible pane’s source list and it follows your reading: each prayer is filed '
      + 'in the chapter its lecture expounded and labelled with the lecture and passage '
      + '("Lecture 19 · Jeremiah 5:4–9"), so reading Jeremiah 5 shows the prayers from the '
      + 'lectures on Jeremiah 5. Built by tools/calvin-commentaries/build.mjs.',
    install: installCalvinPrayers,
  },
  {
    id: 'zwingli_selected_works',
    title: ZWINGLI_TITLE,
    language: 'en',
    type: 'extra-biblical' as SourceType,
    category: 'reformation' as SourceCategory,
    listAfterSeries: true,
    license: 'public domain',
    licenseDetail:
      'Huldrych Zwingli (1484–1531), the Reformer of Zurich — "Selected Works of Huldreich '
      + 'Zwingli", edited by Samuel Macauley Jackson and translated by Lawrence A. McLouth, Henry '
      + 'Preble and George W. Gilmore (University of Pennsylvania, Philadelphia, 1901): public '
      + 'domain. A selection, not collected works — five documents of the Zurich Reformation, '
      + '1522–1527: the letter on the Bishop of Constance’s delegation, the petition of eleven '
      + 'priests to be allowed to marry, the Acts of the First Zurich Disputation with the '
      + 'Sixty-seven Articles, the Zurich Marriage Ordinance, and the Refutation of the Tricks of '
      + 'the Catabaptists, with Jackson’s preface and introduction. No transcription of this '
      + 'volume exists, so the text is OCR of an Internet Archive scan (translationsrepr01pennuoft) '
      + 'and reads rougher than a transcription: expect occasional misread letters. Footnotes are '
      + 'excluded — among them Jackson’s special introductions to each document, which the '
      + 'edition prints in footnote type — and logged to tools/zwingli/zwingli-exclusions.txt. '
      + 'Built by tools/zwingli/build.mjs, which refuses to build unless it finds every declared '
      + 'document and section and all 67 Articles.',
    install: installZwingli,
  },
  {
    id: 'bullinger_decades',
    title: BULLINGER_DECADES_TITLE,
    language: 'en',
    type: 'extra-biblical' as SourceType,
    category: 'reformation' as SourceCategory,
    listAfterSeries: true,
    license: 'public domain',
    licenseDetail:
      'Heinrich Bullinger (1504–1575), Zwingli’s successor at Zurich — "The Decades of Henry '
      + 'Bullinger", translated by H. I. and edited for the Parker Society by Thomas Harding '
      + '(Cambridge University Press, 1849–52, five Decades in four volumes): public domain. All '
      + 'fifty sermons, with Bullinger’s treatise on the Four General Synods, his dedications to '
      + 'Edward VI, the Marquis of Dorset and his Zurich colleagues, the translator’s preface, and '
      + 'Harding’s Biographical Notice. Widely read in Elizabethan England — the Convocation of '
      + '1586 ordered the clergy to study them. No transcription exists, so the text is OCR of '
      + 'Internet Archive scans (decadesofhenrybu00bulluoft, …03…, decadesofbulling04bulluoft, '
      + '…05…) and reads rougher than a transcription: expect misread letters and the odd stray '
      + 'fragment of a footnote. Harding’s footnotes (largely Bullinger’s original Latin), the '
      + 'printed margin notes, errata and index are excluded and logged to '
      + 'tools/bullinger/bullinger-exclusions.txt. Built by tools/bullinger/build.mjs, which '
      + 'refuses to build unless it finds all five Decades with ten sermons each, in order. E. W. '
      + 'Bullinger, whose Companion Bible notes are also in this Library, is recorded as a '
      + 'relative.',
    install: installBullingerDecades,
  },
  {
    id: 'knox_selected_works',
    title: KNOX_TITLE,
    language: 'en',
    type: 'extra-biblical' as SourceType,
    category: 'reformation' as SourceCategory,
    series: 'Works of John Knox',
    license: 'public domain',
    licenseDetail:
      'John Knox (c. 1514–1572), the Reformer of Scotland, who wrote in English — no translation '
      + 'stands between him and the reader. A selection, not collected works: "The History of the '
      + 'Reformation of Religion in Scotland", Books I–IV, with the Scots Confession and the First '
      + 'Book of Discipline (both 1560), revised and edited by Cuthbert Lennox (London: Andrew '
      + 'Melrose, 1905) in modernised spelling; and "The First Blast of the Trumpet against the '
      + 'Monstrous Regiment of Women" (Geneva, 1558) in its original spelling, edited by Edward '
      + 'Arber (London, 1878), with Knox’s 1559 letters defending it to Cecil and Queen Elizabeth: '
      + 'public domain. Both from CCEL. David Laing’s complete six-volume Works, in Knox’s own '
      + 'spelling, is its own entry. The editors’ introductions and footnotes, the '
      + 'printed side notes, glossary and indexes are excluded and logged to '
      + 'tools/knox/knox-exclusions.txt. Built by tools/knox/build.mjs, which refuses to build '
      + 'unless both files declare themselves public domain and every declared part is found.',
    install: installKnox,
  },
  {
    id: 'knox_works_laing',
    title: KNOX_LAING_TITLE,
    language: 'en',
    type: 'extra-biblical' as SourceType,
    category: 'reformation' as SourceCategory,
    series: 'Works of John Knox',
    license: 'public domain',
    licenseDetail:
      '"The Works of John Knox", collected and edited by David Laing (Edinburgh: Wodrow Society and '
      + 'Bannatyne Club, 1846–64, six volumes): public domain. The complete edition, in Knox’s own '
      + 'Scots and English spelling, one book per volume and one section per work: the History of '
      + 'the Reformation (Books I–V) with the First Book of Discipline and Laing’s appendices; the '
      + 'treatises, sermons and letters of 1548–1572, among them the Vindication that the Mass is '
      + 'Idolatry, the Faithful Admonition, the First Blast, the Appellation, On Predestination and '
      + 'the Answer to Tyrie; the Geneva Form of Prayers and the Book of Common Order; and Laing’s '
      + 'Vol. VI Preface on Knox’s life. Laing’s prefatory notices to each work, and the letters he '
      + 'collected from Knox’s correspondents and opponents, are kept. Vol. I is from CCEL (Project '
      + 'Gutenberg #21938) and Vol. II from Project Gutenberg #40886; no transcription of Vols. '
      + 'III–VI exists, so they are OCR of Internet Archive scans (worksofjohnknox03knox … 06knox) '
      + 'and read rougher: expect misread letters and the odd stray fragment of a footnote. '
      + 'Laing’s footnotes, the printed side notes, contents, glossaries, Additional Notes and '
      + 'indexes are excluded and logged to tools/knox/laing-exclusions.txt. Built by '
      + 'tools/knox/laing.mjs. The modern-spelling "Works of John Knox, Selected (Lennox 1905, Arber 1878)" is the easier '
      + 'reading text of the History, Confession, Discipline and First Blast.',
    install: installKnoxLaing,
  },
  {
    id: 'tyndale_works_vol1',
    title: TYNDALE_VOL1_TITLE,
    language: 'en',
    type: 'extra-biblical' as SourceType,
    category: 'reformation' as SourceCategory,
    series: 'Works of William Tyndale',
    license: 'public domain',
    licenseDetail:
      '"The Works of William Tyndale", Vol. I: Doctrinal Treatises and Introductions to Different '
      + 'Portions of the Holy Scriptures, edited by Henry Walter for the Parker Society (Cambridge, '
      + '1848): public domain. A Pathway into the Holy Scripture, the Parable of the Wicked Mammon, '
      + 'the Obedience of a Christian Man, the Brief Declaration of the Sacraments, and Tyndale’s '
      + 'prologues to the books of Moses, Jonas and the New Testament, with the tables of words he '
      + 'expounded. Tyndale’s printed marginal notes (marked W. T. where they are found in the oldest '
      + 'editions, Ant. ed. where not known before Day’s folio of 1573) are shown beside the paragraphs they annotate; every one was transcribed '
      + 'and proofread against the page scans. Walter’s Biographical Notice and his introductory '
      + 'notice to each work are kept, labelled as his. No transcription of this edition exists, so the '
      + 'body text is OCR of the University of Toronto scan on the Internet Archive '
      + '(doctrinaltreatis00tynduoft), read afresh column by column: expect the odd misread letter. '
      + 'Walter’s footnotes, the Advertisement, running heads and title pages are excluded and '
      + 'logged to tools/tyndale/tyndale-exclusions.txt. Built by tools/tyndale/build.mjs.',
    install: installTyndaleVol1,
  },
  {
    id: 'chesterton_apologetics',
    title: CHESTERTON_TITLE,
    language: 'en',
    type: 'extra-biblical',
    category: 'apologetics',
    license: 'public domain',
    licenseDetail:
      'G.K. Chesterton (1874–1936) — public domain, from Project Gutenberg. One source containing '
      + 'four works of Christian apologetics and theology: Heretics (1905, ebook #470), Orthodoxy '
      + '(1908, #16769), St. Francis of Assisi (1923, #63084) and The Everlasting Man (1925, '
      + '#65688) — 918 paragraphs across 58 chapters under a Title → Chapter table of contents. '
      + 'His apologetics only: the Father Brown stories, his poetry and his general social '
      + 'criticism are deliberately out of scope. Two later titles are deliberately absent — St. '
      + 'Thomas Aquinas (1933) and The Catholic Church and Conversion (1926) — neither being on '
      + 'Gutenberg, and Aquinas sitting close enough to the rolling US public-domain cutoff that '
      + 'it must not be eyeballed. Built by tools/chesterton/build.mjs, which refuses any file '
      + 'that does not carry Gutenberg\'s licence boilerplate and name Chesterton as its author.',
    install: installChesterton,
  },
  {
    id: 'aquinas_contra_gentiles',
    title: AQUINAS_GENTILES_TITLE,
    language: 'en',
    type: 'extra-biblical',
    category: 'apologetics',
    license: 'public domain',
    licenseDetail:
      'Thomas Aquinas (1225–1274), Summa Contra Gentiles — his case for the faith addressed to '
      + 'those outside it — in Joseph Rickaby’s English translation, Of God and His Creatures '
      + '(Burns & Oates, 1905). Public domain: published 1905, and Rickaby died in 1932. From '
      + 'CCEL’s edition; the build refuses any file that does not name the 1905 Rickaby printing. '
      + 'ABRIDGED, as Rickaby’s title page says: he omits or summarises chapters resting on '
      + 'Aristotelian physics and astronomy, and merges some objection-and-reply chapters, so the '
      + 'four Books hold 383 chapters rather than the Latin’s 463. His footnotes follow each '
      + 'chapter, and 930 Scripture citations link to the verse. The complete English Dominican '
      + 'Fathers translation (1923–29) was not used: it exists only as uncorrected page-scan OCR. '
      + 'Built by tools/aquinas-gentiles/build.mjs.',
    install: installAquinasGentiles,
  },
];

export const SERIES_NOTES: Record<string, string> = {
  // The Library's one deliberate exception to commercially-free sourcing.
  // Surfaced here, in the panel itself, rather than left in a code comment or
  // a tooltip: a user deciding whether to install this should see the terms
  // at the moment they decide.
  'Babylonian Talmud':
    'Not public domain, and the only text in this Library restricted to non-commercial use. '
    + 'The William Davidson Talmud is licensed '
    + 'CC BY-NC 4.0 — Rabbi Adin Even-Israel Steinsaltz’s English translation of the Koren Noé '
    + 'Talmud (Koren Publishers Jerusalem), underwritten by the William Davidson Foundation and published '
    + 'by Sefaria. You may share and adapt it with attribution, for non-commercial purposes only. That '
    + 'restriction sits alongside, but is separate from, Foundation’s own MIT-licensed code. It was '
    + 'included anyway because the only public-domain English Talmud (Michael Rodkinson, 1918) covers '
    + 'roughly a third of the tractates and was judged poor by its contemporaries; the Steinsaltz '
    + 'translation is complete and modern, and that completeness decided it.',
  // Not a second exception to the public-domain rule: CC BY is attribution
  // only. The note is here because the reader still has an attribution
  // obligation, and because the footnote omission changes what they get.
  'Jerusalem Talmud':
    'Not public domain, but licensed CC BY — free to share and adapt, including commercially, '
    + 'so long as the translator is credited. The English is Heinrich W. Guggenheimer’s '
    + 'translation and commentary, published in 17 volumes by Walter de Gruyter (Berlin, '
    + '1999–2015) and digitised and published by Sefaria. It was chosen over the only '
    + 'public-domain English Yerushalmi (Moses Schwab, 1886), which covers Berakhot alone — 1 of '
    + '39 tractates — and over Sefaria’s CC0 “Community Translation”, which '
    + 'despite its looser licence reaches only 20 tractates and under 1% of the corpus; '
    + 'completeness decided it, as it did for the Bavli. Guggenheimer’s footnotes are not '
    + 'included: Sefaria splices them into the middle of the translated sentence, and this '
    + 'Library’s reading column is plain text.',
  // Three of the edition's six volumes, said plainly in the panel itself so
  // the section never reads as the complete Works — and the reason the other
  // three are absent is stated too, because "not yet available" and "still in
  // copyright until a named date" are different things and the second is the
  // true one here.
  'Works of Martin Luther (Philadelphia Edition)':
    'Volumes I to III of six. Volumes I and II come from Project Gutenberg\'s transcriptions '
    + '(#31604 and #34904); Volume III has no transcription and is recovered from Internet Archive '
    + 'page scans by OCR, so it reads a little rougher than the two before it. Volumes IV–VI are '
    + 'not here because they are still under US copyright: IV and V (1931) until 1 January 2027, '
    + 'VI (1932) until 1 January 2028 — and Volume V\'s copyright was renewed, so its date is '
    + 'certain. Everything installed here is public domain, with no licence restriction, unlike '
    + 'the Talmud above. Note that "Philadelphia Edition" is the name the later Muhlenberg Press '
    + 'reprint gave the set; the original Holman printings carry no edition name of their own.',
  'Ante-Nicene Fathers':
    'Volume 10 (General Index) intentionally omitted — use Foundation\'s full-text search (scope: Church Fathers or All sources) to find content across all installed volumes. '
    + 'Hippolytus\'s Apostolic Tradition is listed last as a separate, later-sourced addition to this shelf; it is not a volume of the Roberts/Donaldson edition, and not a stand-in for the omitted index.',
  'Nicene and Post-Nicene Fathers, Series I':
    'All 14 volumes available (Augustine, Vols. 1–8; Chrysostom, Vols. 9–14).',
  'Nicene and Post-Nicene Fathers, Series II':
    'All 14 volumes available (Eusebius; Socrates and Sozomen; Theodoret, Jerome, Gennadius and Rufinus; '
    + 'Athanasius; Gregory of Nyssa; Jerome; Cyril of Jerusalem and Gregory Nazianzen; Basil; Hilary of '
    + 'Poitiers and John of Damascus; Ambrose; Sulpitius Severus, Vincent of Lérins and John Cassian; Leo '
    + 'the Great and Gregory the Great; Ephraim Syrus and Aphrahat; the Seven Ecumenical Councils). With '
    + 'this series the Church Fathers collection is complete — 37 volumes across all three series.',
};
