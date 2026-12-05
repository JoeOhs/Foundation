// Shared installer for the bundled dictionaries (smithsImport.ts,
// eastonImport.ts, isbeImport.ts, hitchcockImport.ts). Each bundle is built by a tools/*-dictionary/build.mjs
// from a public-domain CrossWire module — see those scripts for provenance.
//
// A dictionary maps onto the standard sources → books → entries model:
// one 'dictionary'-category source, one book per initial letter, one entry
// per article with the headword in position_ref. Lookup is a position_ref
// prefix query (dictionaryLookup in db.ts); the study footer is the default
// home and renders the results itself. A per-letter TOC is written as well,
// but only the optional pane view ("Open as a pane" in the footer) uses it.

import { insertParsedSource, insertTocEntries } from './db';
import type { ParsedBook, ParsedSource, ParsedTocEntry } from './types';

interface BundledEntry { word: string; text: string }
interface BundledLetter { letter: string; entries: BundledEntry[] }
interface BundledDictionaryFile {
  metadata: { title: string; license_note: string; source_url: string };
  letters: BundledLetter[];
}

export interface DictionaryWork {
  title: string;
  author: string;
  bundleUrl: string;
}

async function loadBundle(url: string): Promise<BundledDictionaryFile> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Couldn't load the bundled dictionary (HTTP ${res.status})`);
  const data = (await res.json()) as BundledDictionaryFile;
  if (!Array.isArray(data.letters) || data.letters.length === 0) {
    throw new Error('The bundled dictionary file is empty or malformed.');
  }
  return data;
}

function buildParsedSource(work: DictionaryWork, data: BundledDictionaryFile): ParsedSource {
  const books: ParsedBook[] = data.letters.map((l) => ({
    name: l.letter,
    entries: l.entries.map((e) => ({
      chapter: 1,
      verse: null,
      position_ref: e.word,
      text: e.text,
    })),
  }));
  // One TOC row per letter, pointing at that letter's first article — only
  // used when the dictionary is promoted into a pane ("Open as a pane"),
  // where the TOC dropdown is the letter navigation; the footer has its own
  // A–Z grid and never reads this.
  const toc: ParsedTocEntry[] = books.map((b, bookIndex) => ({
    title: b.name,
    level: 0,
    entryIndex: 0,
    bookIndex,
  }));
  return {
    toc,
    suggestedTitle: work.title,
    suggestedType: 'reference',
    structure: 'freeform',
    books,
    warnings: [],
    suggestedAuthor: work.author,
    suggestedLanguage: 'en',
    suggestedLicenseNote: data.metadata.license_note,
  };
}

export async function installDictionary(work: DictionaryWork, onProgress: (msg: string) => void): Promise<number> {
  onProgress('Loading bundled dictionary…');
  const data = await loadBundle(work.bundleUrl);
  const parsed = buildParsedSource(work, data);
  const sourceId = await insertParsedSource(parsed, {
    title: work.title,
    type: 'reference',
    language: 'en',
    license_note: data.metadata.license_note,
    category: 'dictionary',
  }, (done, total) => onProgress(`Installing… ${Math.round((done / total) * 100)}%`));
  await insertTocEntries(sourceId, parsed);
  return sourceId;
}
