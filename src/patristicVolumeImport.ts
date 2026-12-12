// Shared installer for the Ante-Nicene and Nicene/Post-Nicene Fathers
// volumes (tools/anf/*, tools/npnf1/*, tools/npnf2/*). Every volume's bundle
// has the same shape, section ("author") → work → chapter → paragraph, so one
// builder serves all 37. Reads a bundle shipped inside the app
// (public/library/patristic/), so this makes no network request.

import { insertParsedSource, insertTocEntries } from './db';
import type { ParsedBook, ParsedEntry, ParsedSource, ParsedTocEntry } from './types';

interface BundledChapter { number: number; title: string; paragraphs: string[]; }
// `group` marks a work that sits inside a container of works: Against
// Eunomius and its twelve Books inside Dogmatic Treatises (NPNF2-5), De Fide's
// five Books (NPNF2-10), a local synod inside a collection of them (NPNF2-14).
// Only Series II bundles set it.
interface BundledWork { title: string; group?: string; chapters: BundledChapter[]; }
// In NPNF2-14 a section is a council or a collection of synods, not a person;
// the shape is the same, so the field keeps the name.
interface BundledAuthor { name: string; works: BundledWork[]; }
interface BundledVolume {
  // ANF bundles say `editors`, NPNF bundles `editor`.
  metadata: { editor?: string; editors?: string; license_note: string };
  authors: BundledAuthor[];
}

async function loadBundle(id: string): Promise<BundledVolume> {
  const res = await fetch(`/library/patristic/${id}.json`);
  if (!res.ok) throw new Error(`Couldn't load the bundled ${id.toUpperCase()} text (HTTP ${res.status})`);
  const data = (await res.json()) as BundledVolume;
  if (!Array.isArray(data.authors) || data.authors.length === 0) {
    throw new Error(`The bundled ${id.toUpperCase()} file is empty or malformed.`);
  }
  return data;
}

// `collapseSelfNamed` is the NPNF rule: a section holding exactly one work of
// its own name (Vol. 11's homilies on Acts) gets no separate group header,
// which would show the same text twice, and its book name isn't doubled.
// The ANF volumes shipped without it and their Prefaces and Introductory
// Notices hit it, so turning it on there would rename already-installed books.
export function buildPatristicSource(
  title: string, data: BundledVolume, collapseSelfNamed: boolean,
): ParsedSource {
  const books: ParsedBook[] = [];
  const toc: ParsedTocEntry[] = [];

  for (const author of data.authors) {
    const soleSelfNamedWork = collapseSelfNamed &&
      author.works.length === 1 && author.works[0].title === author.name && !author.works[0].group;
    if (!soleSelfNamedWork) toc.push({ title: author.name, level: 0, entryIndex: -1 });
    const workLevel = soleSelfNamedWork ? 0 : 1;

    let openGroup: string | null = null;
    for (const work of author.works) {
      const level = work.group ? workLevel + 1 : workLevel;
      const entries: ParsedEntry[] = [];
      const bookIndex = books.length;
      const chapterRows: ParsedTocEntry[] = [];
      for (const chapter of work.chapters) {
        if (chapter.paragraphs.length === 0) continue;
        const firstEntryOfChapter = entries.length;
        chapter.paragraphs.forEach((text, i) => {
          entries.push({ chapter: chapter.number, verse: null, position_ref: i === 0 ? chapter.title : null, text });
        });
        if (work.chapters.length > 1) {
          chapterRows.push({ title: chapter.title, level: level + 1, entryIndex: firstEntryOfChapter, bookIndex });
        }
      }
      if (entries.length === 0) continue;

      // Grouped works are emitted contiguously by the builder, so the header
      // goes in when the group changes and never repeats.
      if (work.group !== openGroup) {
        openGroup = work.group ?? null;
        if (openGroup) toc.push({ title: openGroup, level: workLevel, entryIndex: -1 });
      }

      // A flat-run work is named after its own section, and a group's own
      // opening text after its group, so joining them unconditionally would
      // double the title in the pane's book list.
      const parts = [author.name, work.group, work.title].filter((p): p is string => !!p);
      const name = collapseSelfNamed ? parts.filter((p, i) => parts.indexOf(p) === i) : parts;
      books.push({ name: name.join(' — '), entries });
      toc.push({ title: work.title, level, entryIndex: 0, bookIndex });
      toc.push(...chapterRows);
    }
  }

  return {
    suggestedTitle: title, suggestedType: 'extra-biblical', structure: 'freeform',
    books, warnings: [], suggestedAuthor: data.metadata.editor ?? data.metadata.editors,
    suggestedLanguage: 'en', suggestedLicenseNote: data.metadata.license_note, toc,
  };
}

// One Library manifest row's id, title and installer. `id` is the bundle's
// file name: anf01 … anf09, npnf101 … npnf114, npnf201 … npnf214.
export function patristicVolume(id: string, title: string) {
  return {
    id,
    title,
    install: async (onProgress: (msg: string) => void): Promise<number> => {
      onProgress('Loading bundled text…');
      const data = await loadBundle(id);
      const parsed = buildPatristicSource(title, data, !id.startsWith('anf'));
      const sourceId = await insertParsedSource(parsed, {
        title, type: 'extra-biblical', language: 'en',
        license_note: data.metadata.license_note, category: 'patristic',
      }, (done, total) => onProgress(`Installing… ${Math.round((done / total) * 100)}%`));
      onProgress('Building table of contents…');
      await insertTocEntries(sourceId, parsed);
      return sourceId;
    },
  };
}
