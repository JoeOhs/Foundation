# Roadmap

Foundation is a personal, open-source, non-commercial project. There's no
monetization plan and no pressure to ship on a schedule — this roadmap is a
running list of what's done and what's next, not a commitment.

## Done (v1)

- SQLite schema (`sources` / `books` / `entries` / `notes`) with FTS5 search.
- Single-pane reader with book/chapter navigation.
- Parallel view: up to 4 resizable, synced panes.
- Import pipeline: plain text, Markdown, JSON, CSV/TSV, XML, EPUB, with
  forgiving fallback to a freeform document when structure can't be
  detected. EPUB imports also capture the book's table of contents into a
  dedicated `toc_entries` table.
- One-time migration path for legacy SQLite-based module files the user
  already owns.
- **Dedicated imported-text panes.** Sources brought in via Import (EPUB
  and other freeform texts) get their own independently-scrolling pane —
  a static title + TOC dropdown instead of the translation/book/chapter
  selectors, always navigating locally, never joining a Bible sync group.
  Opened from a new "Imported texts" section in the Library, split out
  from the downloadable Bible-translation list; always pinned to the
  rightmost side of the panes window (`+ Pane` inserts new Bible panes
  before them, never after). Each imported source can be deleted from that
  same Library section — cascades to its highlights/notes/links and closes
  its pane if open.
- **Notes/Highlights/Links on imported texts.** Clicking a paragraph in an
  imported-text pane offers the same action bar as clicking a verse:
  highlight it, add it to a note, or bind it to another verse or section
  (any combination — verse↔verse, verse↔entry, entry↔entry). `highlights`
  and `links` anchor to either a canonical verse or a specific `entries`
  row; `notes` already had `entry_id` for this. The Highlights/Links tabs
  and the popped-out notes window all understand both anchor kinds.
- Notes anchored to verse/chapter/book (shared across translations), a
  section of an imported text, or free-floating.
- Dark mode via CSS variables, OS-aware by default.
- Full-text search across Bible translations and notes.
- Font size controls, pane-layout/theme/reference persistence.
- Windows installers (MSI + NSIS) via `tauri build`.

## Current

- **Downloadable text library** — an in-app browser (`🌐 Library`) for
  fetching additional Bible translations directly from a hand-curated,
  license-checked manifest (`src/library.ts`). Each entry has been
  individually checked for public-domain status; this is *not* a module
  marketplace — no accounts, no paid content, no arbitrary user-submitted
  uploads.
- **Categorised, searchable Library panel.** The panel was a flat list of
  every catalogue entry, which stopped scaling once the catalogue grew past
  a dozen Bibles plus commentaries, reference works and the user's own
  imports. It now groups by `sources.category` — Bibles, Commentaries,
  Reference works, Historical works, Imported — as collapsible sections,
  with **Bibles additionally split by language** (`English (9)`,
  `Arabic (1)`, …), since that's the category the project expects to grow
  most. A filter box at the top matches across every section on title *or*
  language, accepting either the name or the ISO code ("spanish", "es").
  Sections with more than three entries start collapsed so opening the
  Library doesn't dump the whole catalogue; filtering expands everything
  that matched. Catalogue entries and installed sources are merged by
  title into one row apiece, so a work never appears twice, and a
  **compound work is a single row** however many books it contains — its
  internal structure is reached through the pane's TOC dropdown, not by
  listing 31 Library rows. Install / reinstall-repair / delete behave
  exactly as before; this changed layout and grouping only.
  Schema: `sources.category` (`src/types.ts`'s `SourceCategory`) is
  deliberately *separate* from `sources.type` — `type` is behavioural
  (`type === 'bible'` drives pane roles, sync eligibility and search
  scoping via `src/sourceRoles.ts`) while `category` is organisational, and
  it carries distinctions `type` cannot: Josephus and an EPUB import must
  both be `type: 'extra-biblical'` to behave correctly, yet belong in
  different Library sections. `sources.language` already existed but had
  drifted — the seeder wrote ISO codes (`en`) while the Library manifest
  wrote display names (`English`), which would have split each language
  group in two. It's now canonically an ISO 639-1 code everywhere, with
  `src/language.ts` owning the code↔name mapping and a boot migration
  repairing existing rows.
- **Study footer with Smith's Bible Dictionary.** A height-adjustable strip
  under the reading panes (📚 Study; drag its top edge to resize,
  height/tab/open state persisted) for works consulted *about* the open
  text rather than read linearly. It spans only as far as the reading
  panes — the Concordance and Notes panels sit beside it at full height,
  never underneath it. Tabs in the same fashion as Notes/Highlights/Links —
  **Concordance**, **Dictionary**, **Commentary** — with the wide shape used for a parallel layout: the headword list reads
  beside its article, not above it. The Dictionary tab is live, shipping
  **Smith's Bible Dictionary (1884)** as a bundled Library work (~4,600
  articles). The Commentary tab is live too (see below). There is no
  Devotional tab, by decision: the footer's scope is closed, and devotional
  works go in a reading pane instead (Calvin's lecture prayers are read in a
  pane synced to the Bible reference). The `devotional` category that once
  reserved the tab has been removed.
  Lookup is a case-insensitive headword prefix query (`dictionaryLookup` in
  `src/db.ts` — the headword lives in `entries.position_ref`, one book per
  initial letter, so the dictionary reuses the standard
  `sources → books → entries` model with no new tables). Clicking a
  Strong's-tagged word while the footer is open feeds it the word in
  parallel with the concordance. The `dictionary` `SourceCategory` routes
  "opening" a work to the footer instead of a pane; in the Library every
  dictionary files under its own collapsible **Dictionaries** section (it
  used to sit under Add-ons beside Strong's, until a second dictionary
  arrived).
  **Provenance:** the text is the CrossWire SWORD "Smith" module —
  hand-transcribed, `DistributionLicense: Public Domain` — chosen over the
  archive.org page scans (e.g. `dictionaryofbwi01smit`), whose ABBYY OCR is
  heavily corrupted ("I'-gj^pt" for "Egypt") and covers only one volume of
  the four-volume unabridged edition. Built by
  `tools/smiths-dictionary/build.mjs` (standalone, run outside the app), which
  refuses any module not marked public domain and fails the build if any
  markup or fewer than 2,000 entries (of 4,639) survive parsing.
  **Easton's Bible Dictionary (1897)** ships beside it as a second bundled
  dictionary (3,963 articles), and the Dictionary tab's picker, always
  visible above the search box, switches between them. **Provenance:**
  M. G. Easton, *Illustrated Bible Dictionary*, 3rd ed., Thomas Nelson,
  1897, from the CrossWire SWORD "Easton" module v2.0.1
  (`DistributionLicense: Public Domain`, text via CCEL), without the
  illustrations, which the module does not include. Built by
  `tools/easton-dictionary/build.mjs`; the dictionary builders share
  `tools/shared/sword.mjs`, and the installers share
  `src/dictionaryImport.ts`. Source anomalies: the module is `zLD`
  (compressed), not `RawLD` like Smith's; KADESH and SALMON each have two
  distinct articles under one headword, and both ship; some `osisRef`
  attributes are wrong (entry "A" tags "11" as Gen 1:11 where Rev 1:11 is
  meant), harmless because only the visible reference text ships; there
  are no X headwords.
  **The International Standard Bible Encyclopedia (1915)** ships as a
  third, much larger dictionary (9,349 articles, a 22 MB bundle).
  **Provenance:** James Orr, general editor (Howard-Severance, Chicago,
  1915), from the CrossWire SWORD "ISBE" module v2.2
  (`DistributionLicense: Public Domain`), built by
  `tools/isbe-encyclopedia/build.mjs`. **Edition finding:** the module
  credits Melvin Grove Kyle as "Revising Editor", a post from the 1929
  revision, yet every passage sampled against the 1915 volume 1 scans
  matches the 1915 text; the exact printing is not determined, and the
  provenance note says so. Both printings are public domain in the US; the
  Bromiley revision (1979–) is never used. **Source anomalies:** Greek and
  Hebrew appear only in transliteration (the original script Orr prints is
  absent throughout); a few transliterations are damaged (`¦`, `ø`, `>`);
  31 records are headwords with an empty body and are skipped; about 40
  tables are flattened to one line per row in the source; references use
  Online Bible abbreviations. To carry an encyclopedia this size, the
  footer now lists headwords only and fetches the selected article alone,
  and letter browsing is uncapped (ISBE's A and S each pass 1,000).
  Installing takes about 15 seconds; uninstalling about a minute.
  **Hitchcock's Bible Names Dictionary (1869)** ships as a fourth:
  2,623 proper names with their meanings, from the CrossWire SWORD
  "Hitchcock" module v2.0 (`DistributionLicense: Public Domain`, built
  from the CCEL text), by `tools/hitchcock-dictionary/build.mjs`. Every
  name and meaning matches the CCEL text; the module merges seven names
  into the record before them (Aijeleth-Shahar into AIATH, Caleb-Ephratah,
  El-elohe-Israel, Pahath-Moab, Perez-Uzza, Phalti Palti, and Shiloh (name
  of a city)), which the build splits back out and fails on any other.
  ABEL, ELI, NOAH and RAHAB each ship twice, as in the source.
  Installing and uninstalling each take a few seconds.
- **Footer commentary: Jamieson, Fausset & Brown (1871).** The study
  footer's Commentary tab, shipping **JFB** as a bundled Library work —
  19,442 verse-anchored comments across all 66 books. A new source *type*,
  `footer-commentary`, distinct from the `commentary` type the Companion
  Bible's notes use: both are verse-keyed, but the Companion Bible reads in
  its own pane while JFB is footer-only (`isFooterOnly` in
  `src/sourceRoles.ts` keeps it out of every pane's source picker). Both
  still file under the `commentary` *category* in the Library, which is
  organisational only — so `footerTabForSource` routes on type, not
  category, or the Companion Bible would be dragged into the footer.
  The tab is a horizontal strip of verse cells scoped to Pane 1's chapter,
  re-populating as you turn the page — read by scanning left-to-right in
  verse order, deliberately not the Dictionary tab's headword-beside-article
  shape. Hovering a verse in any reading pane marks and scrolls to its
  comment cell (and back again) through the existing `hoveredVerses`
  mechanism. **Clicking** a verse pins the strip to it: hover-follow alone
  isn't readable, because moving the mouse from a verse down to its comment
  drags the cursor across every verse in between, and each one scrolls the
  comment away before you reach it. A pin marks its cells, holds position,
  and suppresses hover entirely until released (✕ on the pin chip, or
  clearing the pane selection). A selection landing on no comment doesn't
  pin, so clicking an uncommented verse leaves the strip live rather than
  freezing it on nothing. A comment covering a verse range is **one** entries row —
  `entries.verse` holds the first verse covered, `entries.position_ref` the
  whole range ("5-6") in the notation `versesInRefRange()` already parses for
  Bullinger's Structure lines (moved to `src/scripture.ts` so both share it).
  `buildChapterIndex` builds the verse → comments index once per chapter
  load, not per hover. That index is what resolves **overlaps**: 2,713 verses
  carry more than one comment (JFB comments on 1 Chr 1:4-23 and again on
  1 Chr 1:12), and both are shown — the narrower nested inside the wider
  one's cell. One new nullable column, `entries.heading`, carries JFB's own
  section headings (1,275 of them, e.g. "Ge 2:2-7. The First Sabbath.")
  as the label above a cell; no new tables.
  **Provenance:** the CrossWire Bible Society's `jfb` OSIS module
  (`DistributionLicense: Public Domain`, derived from CCEL's transcription);
  all three authors died over a century ago. Built by `tools/jfb/build.mjs`
  (standalone, run outside the app), which refuses any module not marked
  public domain, parses the file as a flat milestone stream rather than a DOM
  tree (comments cross `<p>` boundaries — Genesis 2:1 spans three
  paragraphs), and fails loudly on any `osisID` it can't parse.
  **Excluded, deliberately:** both introductions, both of David Brown's
  chronological tables (Parables, Miracles), the per-book introductions and
  the OSIS header — none is verse-anchored, so none can be placed in a
  verse-keyed footer. Logged block by block to `tools/jfb/jfb-exclusions.txt`
  (571 blocks, ~708 KB), same audit-trail standard as the Josephus
  footnote-exclusion and ANF Vol. 10 precedents.
- **Calvin's Commentaries (Calvin Translation Society, 1844–56).** John
  Calvin's verse-by-verse exposition, shipped as **23 bundled Library works**,
  one per book-group — 13,459 comments and 37,569 paragraphs across the **48
  of 66 books** he actually wrote on. He is often described as commenting on
  nearly the whole Bible; he did not, and the Library panel says so rather
  than leaving a reader to discover the gap by failing to find Proverbs.
  Absent because they were never written: Judges through Esther, Job,
  Proverbs, Ecclesiastes, Song of Solomon, 2 John, 3 John and Revelation.
  **Type `footer-commentary`, the same as JFB** — read in the study footer's
  Commentary tab as a strip of verse cells following Pane 1's chapter, with
  `isFooterOnly` (`src/sourceRoles.ts`) keeping it out of every pane's source
  picker. The tab's own dropdown picks between Calvin and JFB.
  **This reverses the first build of this feature, and the reversal is the
  interesting part.** It shipped first as type `commentary` — a pane beside a
  translation, the Companion Bible's behaviour — reasoning that Calvin argues
  at paragraph length where JFB glosses in a line, so he needed the room. Read
  in the actual app, that was wrong: a verse-by-verse commentary is read
  *against* the verse it comments on, so spending a whole reading column on it
  while losing the footer's hover-and-pin gesture cost more than the extra
  width was worth. The lesson is about where the judgement came from — the
  original call was made from the shape of the *text* (long prose wants a
  column) when it should have been made from the shape of the *reading*
  (verse commentary is read against its verse), and only using it surfaced the
  difference.
  **The cost of the move, stated plainly:** a comment is now **one entry**
  rather than one per paragraph, so a highlight, note or link binds the whole
  comment instead of a single paragraph of it. That is forced by the footer's
  model rather than chosen — `buildChapterIndex` treats one entry as one cell,
  so paragraph-level entries would shatter a single comment into a dozen
  identical verse cells — and it is exactly how JFB already behaves. The
  paragraphs themselves are preserved, joined by a blank line in
  `entries.text`, which is what the cell splits on to lay them out.
  **Calvin's opening catchword is kept in bold.** He opens most comments by
  quoting the words he is about to expound ("*1. In the beginning.* To expound
  the term…"), which is the same job JFB's bold lemma does, and the footer
  already renders `**…**` as bold. The build marks it from the source's own
  `<b>`/`<i>` pair, on a comment's first paragraph only — unlike JFB, where
  every paragraph opens a new catchword, Calvin quotes once and then argues.
  **9,169 of the 13,459 comments (68%)** open that way and are marked; the
  rest do not carry the pattern and are left alone rather than guessed at.
  **ONE source, not one per book-group — and the reversal of that split is
  worth recording.** It first shipped as 23 independently installable sources,
  one per CCEL book-group, justified by the corpus being 34MB against JFB's
  12MB. That compared *file sizes* when the cost that actually governs an
  install is *row count*, and on that measure Calvin is 13,459 entries against
  JFB's 19,442 — a third fewer. The 34MB is long comments (2,590 characters on
  average, against JFB's 540), not more of them; the heuristic was inherited
  from the Talmud, where 43MB and 81,481 rows happened to point the same way,
  and was applied here without separating the two.
  Against that non-reason sat a real cost, and it was the move to the footer
  that exposed it: the Commentary tab's picker is a single dropdown that does
  **not** follow the book being read. 23 sources meant a 24-entry list and a
  manual switch at every book boundary — "No commentary on Romans 1" until you
  worked out that Romans lived in "Calvin 17". JFB never poses that question,
  because one source covers all 66 books and the strip just follows you. So
  the 23 bundles stay as the *build's* unit (the largest single file is 4.3MB,
  and they are fetched one at a time so only one raw JSON is ever alive), but
  they install as one source with one `books` row per Bible book, appearing
  once in the Library and once in the footer dropdown as "John Calvin's
  Commentaries". No series heading, no numbering, nothing for the reader to
  choose between.
  **The 18 books Calvin never wrote on simply have no `books` row**, so the
  strip reports no commentary there exactly as it does for a chapter JFB
  passes over. That is the intended behaviour rather than a gap to paper over:
  a commentary that silently kept showing the last book's notes would be
  worse than one that says it has nothing.
  Filed under the Library's existing **Commentaries** section. No new
  `SourceCategory`, no new `SourceType`, no new tables, and no new
  search-scope chip — the existing Commentaries chip already covers
  `category = 'commentary'`.
  **The two Harmonies needed no special anchoring model**, and that was
  settled by reading the markup rather than guessing at it. Harmony of the
  Law (Exodus–Deuteronomy) and Harmony of the Evangelists (Matthew/Mark/Luke)
  divide themselves topically — "The Law: The First Commandment", not
  "Exodus 20" — and discuss corresponding passages side by side. But every
  comment in both works still carries exactly **one** `<scripCom>` naming one
  book and one verse, so each anchors like any other comment and its
  cross-book references stay inline as Calvin's own prose. One `books` row
  per underlying Bible book; the topical division titles are not carried.
  **Anchoring:** `entries.verse` holds the verse and `entries.position_ref`
  the range covered, in the notation `versesInRefRange()` parses — the same
  two columns JFB uses. Every range here is a single verse: not one of the
  13,459 comments is anchored to a span, which is the one place this corpus is
  simpler than JFB and its "5-6" blocks, and it means no cell ever nests
  inside another the way 2,713 of JFB's verses do.
  **Provenance:** CCEL's "Calvin's Commentaries — Complete"
  (`ccel.org/ccel/calvin/commentaries.i.html`), which is the **Calvin
  Translation Society**'s English translation (Edinburgh, **1844–56**), by a
  team of period translators including John King, Charles Bingham, James
  Anderson and William Pringle, digitised by CCEL from the OnLine Bible
  project's Ages Software transcription and fetched as ThML. Built by
  `tools/calvin-commentaries/build.mjs` (standalone, run outside the app),
  which hard-fails unless the volume's own `<DC.Rights>` reads "Public
  Domain" **and** its `<bookID>` and author line match the volume expected —
  checked per volume across all 45, not once for the set, because Internet
  Archive's mirror of this corpus carries a "some restricted to
  non-commercial use" caveat. That caveat concerns a later reprint layered on
  the CTS text, but the point of a guard is not to take that on trust. No
  disclaimer is needed in the panel: unlike the two Talmuds, this is
  straightforwardly public domain.
  **Parsed as a flat milestone stream, not a DOM tree**, for the same reason
  `tools/jfb/build.mjs` is — and the reason was found by inspection, not
  assumed. Most volumes wrap each comment in a `<div class="Commentary">`,
  but the Harmony volumes never close it: the div around Exodus 10:18's
  comment runs on through the Scripture table for 10:21–29 and into the
  comments after it. A build that trusted the wrapper either truncated those
  comments or swallowed the Scripture text into them, so the `<scripCom>`
  milestone — the one thing uniform across all 45 volumes — is used as both
  anchor and boundary, cut at division edges. Genesis rebuilds byte-identically
  under the milestone rule, which is how the change was checked, following the
  NPNF practice of rebuilding earlier volumes whenever a rule changes.
  **Excluded, deliberately:** the parallel Authorised Version / Calvin's-Latin
  Scripture tables that head each chapter (Scripture text, not exposition —
  Foundation already ships the KJV, and a commentary reprinting the text in
  duplicates what the reader already has open); the CTS editors' footnotes; and the
  volumes' front and back matter — the translators' prefaces, the facsimile
  title pages, the publishers' dedicatory epistles and CCEL's word indexes.
  Calvin's own Arguments, Prefaces and Epistles Dedicatory are kept out of
  the verse bundles too, since a verse-keyed source has nowhere to put them,
  but they are not dropped. The same build writes them to a separate reading
  work (see "Calvin's Arguments, Prefaces and Dedications" below). Some other
  Calvin prose *is* still missing, and isn't logged; see "Calvin prose still
  missing from the verse commentary". Everything else excluded is logged to
  `tools/calvin-commentaries/exclusions.txt` (22,441 items), same audit-trail
  standard as the Josephus, JFB and ANF precedents. The audit list is built by
  asking whether a division actually contains a verse-anchored comment, not by
  reading its `type` attribute: the 45 volumes use "chapter", "Chapter",
  "section", "Psalm", "psalm", "book", "Book", "lecture", "front", "Front",
  "back", "translation", "Scripture" and no type at all, and judging by type
  logged all 150 of the Psalms commentary's own divisions as excluded while
  their contents were in fact being imported. An audit list that is wrong is
  worse than none, because it gets trusted.
- **Calvin's Institutes of the Christian Religion (tr. Beveridge, 1845).**
  Calvin's systematic theology as a bundled Library work — the four Books in
  **80 chapters and 1,394 numbered sections**, 2,868 paragraphs, one
  `extra-biblical` source in the **`reformation`** category beside Luther's
  Philadelphia Edition. A compound work in the Josephus mould: six `books`
  rows (the four Books, plus the prefatory material and the appended One
  Hundred Aphorisms) under a three-level **Book → Chapter → Section** table of
  contents, on the existing `ParsedTocEntry.bookIndex` / grouping-row
  machinery — no `toc_entries` schema change, no new category, no new type,
  and no new search chip (the Reformation chip added for Luther already covers
  `category = 'reformation'`).
  **Why `reformation` and not `commentary` or `historical`** — the same
  reasoning already recorded for Luther, reaching the same answer. It is not
  verse-anchored Scripture commentary, which is what `commentary` is reserved
  for; note that Calvin's *Commentaries* ARE filed there, and the two are
  deliberately not folded together. And it is not a historian's narrative,
  which is what `historical` stays.
  **Citation.** `entries.position_ref` carries the standard scholarly
  reference — `1.7.4` for Book 1, chapter 7, section 4 — on the paragraph that
  OPENS each section, since sections run to several paragraphs and repeating
  the citation on every one would be noise. Same placement the Talmud uses for
  a daf. `entries.chapter` holds the chapter ordinal purely as a loading unit.
  **Translation: Beveridge, deliberately not the Gutenberg option.** Three
  English candidates exist — John Allen (1813, Project Gutenberg), Henry
  Beveridge (1845, CCEL) and Thomas Norton (1561, CCEL). Beveridge is the more
  polished standard 19th-century rendering and the one most cited in
  English-language Calvin scholarship, and scholarly standing was judged to
  outweigh the usual preference for a Gutenberg source — the same call the
  Talmud made in taking the complete Steinsaltz over the easier-to-source
  Rodkinson. Norton is excluded for the reason Rodkinson was: archaic English,
  a curiosity rather than a reading copy.
  **LICENCE — the source file is not uniformly public domain, and this is the
  find worth carrying forward.** CCEL's `<DC.Rights>` for the work says
  "Public Domain", which is true of Calvin and of Beveridge many times over.
  But CCEL has bundled into the same file a modern editorial **Introduction by
  John Murray (1898–1975)** — the Westminster professor — written for a
  20th-century reprint and opening "the publishers have confidence...". That
  essay is **still in copyright** (life+70 runs to 2045) and is not what the
  work-level statement describes. It is excluded, and `build.mjs` guards it
  twice: it refuses to build if it cannot find that division where it expects
  it, and it then re-scans the finished bundle for Murray's name and dies if a
  single trace survives. A tripwire rather than a filter, because a filter
  that silently stops matching is worse than none. The general lesson: **a
  work-level rights statement is evidence about the work, not about every
  block inside the file.** The Internet Archive's caveat on Calvin's
  Commentaries raised the same question and turned out to be about a different
  edition; here the non-free component is real.

  **Calvin's Scripture citations are clickable.** 3,183 references link to
  the verse, the same way Bullinger's do in the Companion Bible notes. They
  come from CCEL's `osisRef` attributes rather than from parsing the printed
  citation, so bare continuations ("Rom. 8:32; 12:6") resolve exactly. The
  build turns each `<scripRef>` into sentinel characters, then lifts them out
  into character offsets once a paragraph's text is final, so the stored
  text is identical to the build without links (checked byte for byte). The
  offsets go in a new additive table, **`entry_refs`** (entry, char range,
  book/chapter/verse). `ReferenceText` partitions the text by those stored
  spans and falls back to the Bullinger parser only when an entry has none.
  75 are left as plain text and logged to `exclusions.txt`: 69 carry no
  `osisRef`, mostly Augustine's "Ep. 28"-style letters, which CCEL
  mis-tagged as Scripture, and 6 point into the Apocrypha (Maccabees,
  Ecclesiasticus, Baruch), which Foundation doesn't carry. A range or list
  links to its first passage.

- **Calvin's Arguments, Prefaces and Dedications to the Commentaries.** The
  front matter Calvin wrote for his commentaries, as a second Reformation
  work beside the Institutes: **57 pieces in 22 groups**, 671 paragraphs.
  That is 30 Arguments or Prefaces (among them the Preface to the Psalms,
  and prefaces to eight of the Minor Prophets), 26 Epistles Dedicatory (to
  Edward VI twice, Queen Elizabeth, Gustavus of Sweden, Sigismund Augustus,
  Grynaeus, Farel and Viret, Cordier and others), and one address to the
  reader. One `extra-biblical` source in `reformation`, one `books` row per
  commentary group, each piece a chapter, with a group → piece table of
  contents. No schema change. Built by the commentaries build
  (`FRONT_MATTER` in `tools/calvin-commentaries/build.mjs`) into
  `public/library/reformation/calvin-prefaces.json` and installed by
  `src/calvinPrefacesImport.ts`. The verse bundles are unchanged, checked
  byte for byte.

  **The earlier count was wrong.** The ROADMAP had queued "23 Arguments
  and 6 Epistles Dedicatory, already located". The exclusion log only
  looked at top-level divisions, so it missed every Argument and preface
  nested one level down: all the Pauline and Catholic epistles and the
  Minor Prophets. The real set came from walking every division in all 45
  volumes.

  **Chosen by name, not by pattern.** A volume's front matter mixes Calvin
  with his translators, printers and later dedicators. Golding, Cotton,
  Paget, Featherstone, Beza, Gallars, Budaeus, Crispin and Jonviller all
  wrote pieces that are not included. Each kept piece is listed with its
  opening words, and the build stops unless every one matches exactly one
  division. Titles in the source aren't usable for this: several volumes
  name every piece "front ii" or "The Argument".

- **Huldrych Zwingli — *Selected Works* (Jackson, 1901).** Item 4 of
  "Other Reformation-era contemporaries of Luther" (Near-term), done. One
  `extra-biblical` source in `reformation`, listed flat (no series), with
  **6 books, 18 sections, 461 paragraphs**: Jackson's preface and
  introduction, then the five documents in the edition's order — the letter
  on the Bishop of Constance's delegation (1522), the petition of eleven
  priests to marry (1522), the Acts of the First Zurich Disputation with the
  **Sixty-seven Articles** (1523), the Zurich Marriage Ordinance (1525) and
  the Refutation of the Tricks of the Catabaptists (1527). Built by
  `tools/zwingli/build.mjs` into `public/library/reformation/zwingli.json`
  and installed by `src/zwingliImport.ts`. The install mechanics are now
  shared with Calvin's prefaces in `src/pieceBundleImport.ts` (same bundle
  shape). No schema change.

  **What the brief's caveat turned into.** It *is* the only volume: a
  selection of papers Jackson says had never been translated, not the
  opening volume of a collected works. The later, separate *Latin Works*
  series (1912, 1922, 1929) is a different edition and was not checked
  for this. The Library text says "a selection, not collected works".

  **OCR, not a transcription.** No transcription of this volume was found.
  The source is Internet Archive's DjVu XML for `translationsrepr01pennuoft`.
  Footnotes are told apart by line pitch against page height (footnotes
  16–23.3, body 24–25), and printed paragraphs are recovered from first-line
  indents, because the DjVu blocks often merge whole pages. Expect some
  misread letters in the text. **Jackson's special introduction to each
  document is excluded**, because the edition prints it as a footnote to the
  title, mixed in with the source citations. Keeping it would mean telling
  editorial essay apart from citation footnote. Worth revisiting if those
  introductions are wanted. The build stops unless every declared document
  and section is found and all 67 Articles come out as separate paragraphs.

- **Heinrich Bullinger — *The Decades* (Parker Society, 1849–52).** Item 5
  of "Other Reformation-era contemporaries of Luther" (Near-term), done. One
  `extra-biblical` source in `reformation`, listed flat, with **6 books, 56
  pieces, 2,080 paragraphs**: a prefatory book (the translator's preface,
  Bullinger's Four General Synods, his dedications to Edward VI, the Marquis
  of Dorset and Gualter/Simler, Harding's Biographical Notice), then the five
  Decades of ten sermons each. Built by `tools/bullinger/build.mjs` into
  `public/library/reformation/bullinger.json`, installed by
  `src/bullingerDecadesImport.ts` on the shared `pieceBundleImport.ts`. No
  schema change.

  **OCR, not a transcription** — the brief's "full text on Internet Archive"
  turned out to mean scans; none of the four volumes has a transcription.
  These scans' DjVu blocks often run a whole page together, so the build
  reads line by line: margin notes are cut by position against the page's
  column, footnotes start at a bracketed numeral (or its OCR misreadings),
  a small face low on the page, or an "Lat.]" gloss. About 16 footnote
  fragments still leak into the text. The printed **margin notes are
  excluded** rather than kept as `entries.heading` the way Luther's are —
  their OCR comes out as scattered fragments. Worth revisiting if wanted.

- **Works of John Knox, Selected (Lennox 1905, Arber 1878).** Item 6 of "Other Reformation-era
  contemporaries of Luther" (Near-term), done — as a selection, not the
  Laing *Works* the entry named. One `extra-biblical` source in
  `reformation` with **4 books, 51 pieces, 1,213 paragraphs**: the History
  of the Reformation in Scotland (Books I–IV, one piece each), the Scots
  Confession (Preface + 25 chapters), the First Book of Discipline (16 heads
  + Conclusion), and the First Blast (Preface, the Blast, To the Reader, the
  1559 letters to Cecil and Elizabeth). Built by `tools/knox/build.mjs` from
  two CCEL ThML files into `public/library/reformation/knox.json`, installed
  by `src/knoxImport.ts` on `pieceBundleImport.ts`. No schema change.

  **Scope, as found:** CCEL's "complete" Knox is four files — Laing Vol. 1
  only (History I–II, duplicated by Lennox's whole History, so not used),
  Lennox's 1905 History (used), Arber's 1878 First Blast (used), and a
  *Treatise on Prayer* extracted from a modern Still Waters Revival Books
  edition with a modern editor's note (**not used** — not cleared). History Books I and IV load as single
  pieces of ~300–400 paragraphs; Lennox's side notes are dropped, though
  they're clean enough to keep as `entries.heading` if the shared installer
  learns headings.

- **Works of John Knox, ed. David Laing (1846–64).** Done: the complete
  six-volume edition as its own `reformation` entry beside Selected Works,
  **6 books (one per volume), 71 works, ~7,600 paragraphs**. Built by
  `tools/knox/laing.mjs` into `public/library/reformation/knox-laing.json`,
  installed by `src/knoxLaingImport.ts` on `pieceBundleImport.ts`. No schema
  change. Vol. I is CCEL ThML (Gutenberg #21938), Vol. II Gutenberg #40886
  HTML; Vols. III–VI are OCR of the Princeton Seminary scans on Internet
  Archive, read with `tools/shared/djvu.mjs` — Bullinger's page reader,
  lifted into a shared module (Bullinger's bundle rebuilds byte-identical).
  Work boundaries are declared by scan page index and checked against each
  printed contents list. About 40 footnote/margin fragments leak into the
  text; long works (On Predestination, the Vol. VI letter runs) load as
  single pieces of 200–700 paragraphs. Splitting the letter collections per
  letter, and the Selected Works' side notes as `entries.heading`, are the
  obvious follow-ups if wanted.

- **Works of William Tyndale, Vol. I: Doctrinal Treatises (ed. Walter,
  1848).** Done: its own `reformation` entry, **4 books, 50 pieces, ~1,290
  paragraphs, ~216,000 words**. Built by `tools/tyndale/build.mjs` into
  `public/library/reformation/tyndale-vol1.json`, installed by
  `src/tyndaleImport.ts` on `pieceBundleImport.ts`. That installer now
  accepts a paragraph as `{ text, heading }` as well as a plain string, so
  older bundles are unchanged. No schema change.
  - *Marginal notes:* all 2,112 printed notes (2,092 once page-break
    halves are joined) are on `entries.heading` beside the paragraph they
    annotate, from the proofread `vol1.notes.txt`.
  - *Body text:* each page's text column is read by Tesseract. IA's OCR is
    used only to find the column, because it merged the margin notes into
    the text lines.
  - *Walter's matter:* his Biographical Notice and introductory notices are
    kept as pieces labelled "(Walter)". His footnotes are excluded and
    logged, about 3,700 lines.
  - *Audits:* a coverage check that every page with text contributes lines,
    and a leak check that no footnote opens or sits inside a paragraph.
  - *Known residue:* scattered OCR misreads (about 1 visibly garbled token
    per 1,000), and a few drop capitals read with a bracket ("[I po marvel"
    for "I do marvel"). Long treatises (Obedience: 354 paragraphs) load as
    single pieces.
  - *Not yet done:* Vol. II (Expositions; its scan needs most notes
    transcribed rather than corrected, see the Tyndale candidate entry) and
    Vol. III (optional). Linking the book prologues to their Bible books is
    a possible follow-up.

- **Calvin prose still missing from the verse commentary.** Found while
  inventorying the front matter. The commentary build takes text only
  from each verse comment's milestone onward, so prose that sits in a
  division before the first milestone never reaches any bundle, and isn't
  logged either. Confirmed missing by searching the bundles:
  - Calvin's short argument heading each Psalm (about 150).
  - The opening of lectures that resume "yesterday's" verse. This includes
    the prefaces to Jeremiah, Daniel and Malachi, which are spoken at the
    start of Lecture One.
  - The Harmony of the Law's topical essays ("The Use of the Law", "The
    Song of Moses").

  The prayers that close each lecture were in this list and are now done
  (see "Calvin's lecture prayers" below). The study footer takes no new
  features, so the rest needs a home that doesn't change it. Options are
  joining each piece onto the adjacent verse comment in the existing
  bundles (a data change, not a footer change), or a pane work like the
  prayers. Needs a decision before it's fixed. At the very least, the build
  should log this prose, so the exclusion list stops understating what's
  left out.

- **Calvin's lecture prayers.** The 524 prayers closing Calvin's lectures on
  Jeremiah, Lamentations, Ezekiel, Daniel and the Minor Prophets, as a
  verse-keyed work (`type: 'commentary'`, filed under `reformation`). You
  pick it in any Bible pane's source list, and it follows that pane's sync
  group like the Companion Bible notes. Each prayer is filed in the chapter
  its lecture opened in and labelled with the lecture and passage ("Lecture
  19 · Jeremiah 5:4–9"). A prayer answers a whole lecture, not a verse, so
  its entry has no verse number and the pane draws it as a labelled block.
  The passage comes from the verse markers between one prayer and the next.
  Lecture 170 on Malachi has none in CCEL's file (it carries on from
  Malachi 1:5), so it is filed there as "continuing Malachi 1:5". Built by
  the commentaries build into `public/library/reformation/calvin-prayers.json`
  and installed by `src/calvinPrayersImport.ts`.
  **Provenance:** John Calvin (1509–1564), *Institutes of the Christian
  Religion*, final Latin edition 1559, in **Henry Beveridge's** English
  translation, first published **1845** for the **Calvin Translation Society**;
  Beveridge died in 1863. Text from **CCEL**'s ThML edition
  (`ccel.org/ccel/calvin/institutes`). Built by
  `tools/calvin-institutes/build.mjs`, which hard-fails unless the file
  declares itself public domain AND names Beveridge as translator, Calvin as
  author, and `institutes` as its bookID.
  **Structure was read from the markup, not assumed, and it repaid the
  reading.** The Institutes has only two div levels — div1 Book, div2 Chapter,
  no div3 at all — and its *sections*, the unit the citation names, are not
  elements: they are body paragraphs opening with a bare number. So
  `tools/npnf2/shared/thml.mjs` was **not** reused. That module is built around
  div-nesting and container-vs-flat-run voting, none of which can find a
  section here; adapting it would have meant disabling most of it and bolting
  on the one thing it does not do. Only its habits carry over (note stripping,
  inline unwrapping).
  Two parsing defects were found and fixed by checking extracted text against
  known citations rather than by eyeballing counts. First, each chapter prints
  an analytical **outline** before the prose, one line per section; some
  chapters mark it `class="intro"` and many carry no class at all, so a
  class-based filter passed the outline through **as the body** — the text
  stored for `1.7.4` was its one-line summary, with Calvin's actual prose
  appended as continuation. The fix reads the structure instead: the outline
  runs between the "Sections." marker and the point where the numbering
  **restarts at 1**, which is the body beginning. Second, a strict "next number
  in sequence" rule let a single malformed numeral cascade — Book 3 ch. 22 lost
  **sections 2 through 11** to one "2." the scan never rendered. Section
  numbers are now accepted anywhere ahead of the last one and within the
  outline's count, and every bridged gap is logged. The outline doubles as a
  **cross-check**: across all **80** chapters that carry one, the body's
  highest section number equals the outline's line count, with zero
  mismatches.
  **Excluded, deliberately:** the Murray introduction (on licence grounds,
  above); the title page; CCEL's reference apparatus — Tables I–III of
  Scripture/Hebrew/Greek words, the Index to Authors Quoted, the General Index
  of Chapters and the two Indexes divisions; and Beveridge's numbered
  footnotes, the same call made for Whiston's in `josephus/build.mjs`.
  **Calvin's own Scripture citations are primary content and are kept** —
  `<scripRef>` is unwrapped to its text, not dropped. Everything excluded is
  logged to `tools/calvin-institutes/exclusions.txt` (859 items), the same
  audit-trail standard as the JFB and Josephus logs. The edition's chapter
  outlines are **kept** rather than dropped, marked `entries.is_apparatus` so
  the pane sets them apart from Calvin's argument and labels the run once —
  the column added for Riley's notes on Ovid, used here for the same reason:
  the reader should be able to see which words are the editor's.
- **Open source** — MIT-licensed (see `LICENSE`). The license covers the app
  only; imported/downloaded texts keep their own license status.
- **KJV + Strong's numbers, with smart search.** An optional Library add-on
  (`📚 Library → Add-ons → "KJV — add Strong's numbers"`) tags each word of
  the installed KJV with its original Hebrew/Greek Strong's number, sourced
  from the CrossWire KJV2003 OSIS module (word tagging) and the
  OpenScriptures Strong's Hebrew/Greek dictionaries (glosses) — see
  `src/strongsImport.ts` for provenance and licensing detail on both. Once
  installed, searching a word groups results by which original word it
  actually translates (e.g. "love" splits into agapē vs phileō vs chesed),
  each group showing a gloss, a verse list, and the specific occurrence
  highlighted inline — this is additive to the regular full-text search,
  which still runs and displays normally alongside it. In the reader,
  Strong's-tagged words render as individually clickable spans (click one to
  search every other occurrence of that same original word); words with no
  match (untranslated particles, or any non-KJV/non-tagged source) render
  exactly as before. A click looks the word up by its own Strong's
  number(s), not by its English text — going through the English surface
  ranked every original word sharing that rendering by frequency, so
  clicking "unto God" (H410) in Gen 35:1 led with H430 and reported a count
  that shifted with the tagged span rather than the word. Spans are located
  with punctuation folded (typographic apostrophes, en-dashes), which the
  source and the seeded text disagree on; that recovers ~2,700 otherwise
  unclickable tagged words. The ~2,000 spans still unmatched are a
  versification difference — the source puts those words in a neighbouring
  verse — and fall back to plain text, since verse text is never rebuilt
  from tags. Schema: `strongs_words` / `strongs_dict` in `src/db.ts`.
  Dictionary cards lead with the word's root as Strong's prints it ("From
  H5172; a snake…"), the root number clickable; stored in
  `strongs_dict.derivation`, filled by re-running the Strong's import.
  **Known limit: tagging granularity.** CrossWire tags phrases, not words —
  106,878 of 342,640 tagged spans cover three or more words ("and, lo, my
  sheaf" = H485 only; Gen 37:7's "For, behold, we" carries no tag at all,
  and H8432 is misattached to "binding"). The parser reproduces the file
  faithfully, so word-level precision like e-Sword's KJV+ needs a
  finer-tagged, license-checked KJV source — not yet identified.
  (e-Sword's KJV+ is Rick Meyers' copyrighted work; eBible.org's KJV is the
  same CrossWire tagging, trimmed.) **In progress:** refine CrossWire with
  STEPBible's word-level TAHOT (CC BY 4.0) — prototype in
  `tools/strongs-align/` places missing numbers by word order and the
  KJV's usual rendering. Whole OT (23,138 verses): 73% of missing numbers
  placed. Measured against `tools/strongs-align/answer-key.json` — 609 of
  its own placements judged by hand in e-Sword over three rounds
  (`--checklist` lists unjudged ones, `--score` measures; the key stores
  only our output plus a verdict, never e-Sword text): 96.5% overall, but
  that includes rounds the rules were tuned on. Fresh rounds read 96.9%
  and 91.5%, so the honest figure is ~93-94%. The held-out self-check is
  too optimistic; trust the key.
  TAHOT's affix parts (H9002 "and", H9003 "in", suffix "my"/"your"…) mark
  their English words as spoken for, so no number lands on them (2Chr 9:5:
  H5921 goes on the two "of"s, not "in"); a one-word TAHOT gloss ("on" for
  H5921A) counts as a rendering even where the KJV lexicon lacks it; a
  number found only outside its neighbouring anchors is placed only on a
  word TAHOT glosses it with; KJV italics (translator-supplied) never take
  a number; ties go to the word nearest the Hebrew word's anchored
  neighbours. Remaining errors don't share a pattern (H1961 on "be"/"is",
  small prepositions). Tried and dropped: checking pronouns against
  TAHOT's person/number codes (blocked 24 placements OT-wide, fixed none
  judged — the pronoun errors are the right person on the wrong word). Open question before the app uses these: accept
  ~93% shown as distinct STEPBible-added numbers, or use only the
  gloss-backed subset. Next:
  TAGNT (NT) before any in-app add-on.
  The grouped view also docks as a **Concordance pane** (🔤) beside the Bible
  panes, scrolling in isolation, fed by word clicks when open — with the
  search modal as the lighter-weight default when it's closed, including an
  "Open in pane →" hand-off button and a total-occurrences count.
- **Translator's notes as footnotes.** The KJV's ~7,000 marginal notes
  (alternate readings, literal Hebrew/Greek renderings) are captured into
  `entry_notes` during the Strong's import and shown as small `°` markers
  with hover/click popovers — never inline in the verse text. This also
  fixed a seeding-era bug where those notes leaked into `entries.text`
  (braces stripped, note text kept); a one-time offline repair at boot
  restores the affected ~6,500 verses from the corrected seed conversion.
- **Themes + reader fonts.** Six CSS-variable themes (`src/themes.css`,
  spec in `docs/THEMES.md`) with per-theme gradient shells, and a curated set of
  system reader fonts — both in the 🎨 Appearance popover with live hover
  preview, alongside a text-size slider. **Texture system** implemented
  per docs/THEMES.md § "Texture & depth": shared SVG feTurbulence grain overlay
  on `body::after`, per-theme grain tuning (Obsidian brushed-metal lines,
  Midnight frosted-glass modals, Sunset heat-shimmer tint, Emerald edge
  vignette, Nova warm paper-grain shadows), Cosmic drift gated by
  `--texture-opacity`, and a global "Enhanced depth" toggle in the
  Appearance popover (`data-texture="off"` on `<html>`, persisted via
  `loadPref`/`savePref`). Auto-defaults to off when `prefers-reduced-motion`
  or `prefers-contrast: more` is set.
- **Cosmic reworked** (`docs/THEMES.md` § 3 updated; the original spec is
  kept there under a collapsed section). Live testing showed the black base
  with full-strength cyan and pink read as unserious, and the scattered
  nebula was invisible behind opaque panes. Now violet-bodied with one
  bottom-anchored oval and a vignette, panes at 60% opacity so the glow
  carries across the frame (13.3:1 / 9.7:1 reading contrast, both clear of
  AAA; `data-texture="off"` restores opaque panes), muted cyan as the single
  accent, and pink reserved for the Strong's glow and its word hover. A
  dev-only harness lives at the repo root — `themelab.html` renders the real
  stylesheets against representative markup, `themelab-compare.html` frames
  it twice for side-by-side theme comparison, and `themelab-legacy.css`
  holds the superseded Cosmic for that purpose. None of the three is
  referenced by the app or included in its bundle.
- **Highlighters.** Labeled, editable palette (`highlighters` table) applied
  to verses (`highlights`, one color per canonical verse, unique-indexed
  upsert) from the reader action bar. Highlights persist and render across
  translations as a translucent verse background; a Highlights tab in the
  Notes panel manages the palette and lists highlighted verses grouped by
  color with jump-to-verse and add-to-note. Each highlighter in the palette
  manager carries an eye toggle that filters its group out of that list
  (a view-only filter, remembered in `localStorage`, never touching the
  stored highlights or the reader's rendering). Works in the popped-out
  notes window via the same cross-window events.
- **Verse links (bindings).** Bind two verses across panes (`links` table:
  two canonical endpoints + optional `highlighter_id` for color). Bound
  verses render a dashed outline; a Links tab in the Notes panel lists
  bindings with both verses' text, Loose (delete), add-to-note, and an
  associate-highlighter swatch. Cross-window via `links:changed`.
- **Markdown notes workspace.** Notes are Markdown documents edited with a
  formatting toolbar + Write/Preview (`marked` + `DOMPurify`;
  `src/components/NoteEditor.tsx`). Shift+click selects verse ranges in the
  reader and inserts them as scripture blockquotes (`src/scripture.ts`).
  The list scopes to one of three views — the current chapter, the
  unanchored **Free-form** notes, or **All notes**, every note in the
  database in canonical book order — so notes written chapters ago stay
  findable without browsing back to them.
  Import legacy notes from Markdown/text/RTF/HTML — converted to Markdown
  (`src/notesconvert.ts`) — and export to one Markdown file (Rust
  `write_file_text` command) through a picker
  (`src/components/NoteExportDialog.tsx`) that groups notes by anchor and
  starts fully selected, so exporting everything stays one click while any
  subset is a few checkboxes. The panel pops out into a second Tauri
  window (`?window=notes` → `src/NotesWindow.tsx`), sharing the database and
  staying live-synced over cross-window events (`src/notesbus.ts`).
- **Talmud (Bavli) — William Davidson Talmud.** The complete Babylonian
  Talmud in Rabbi Adin Even-Israel Steinsaltz's English translation, shipped
  as bundled Library works with no network call at read time: 37 tractates,
  5,349 dafim, 81,481 paragraphs. A **compound work** in the Josephus mould
  — one `books` row per tractate, entries anchored by `position_ref`
  (`"Berakhot 2a"`) rather than canonical verse, since the Talmud isn't
  Bible-verse-keyed — with a three-level **Seder → Tractate → Daf** table of
  contents built on the existing `ParsedTocEntry.bookIndex` / grouping-row
  (`entryIndex: -1`) machinery, so no new `toc_entries` schema was needed.
  Paragraph-per-entry granularity, not one entry per daf, for the same reason
  the Companion Bible Appendixes and the EPUB importer chose it: highlights,
  notes and links need a paragraph-sized selection unit. `entries.chapter`
  carries the daf *ordinal* purely as a loading unit (the printed `2a`/`2b`
  citation isn't an integer and lives in `position_ref`), so a pane fetches
  one daf at a time instead of Seder Moed's 21,000 paragraphs at once.
  **Split into six sources, one per Seder**, rather than one atomic install.
  Josephus folds four works into a single entry because it totals 4MB; the
  Talmud is 43MB, and one blob would be ~3.5× the largest bundle the Library
  ships (JFB, 12MB). Per-Seder keeps the biggest install (Moed, 11.1MB) just
  inside that established ceiling and lets a user take the orders they
  actually study — the same reasoning that split the Church Fathers into 37
  independently installable volumes. Per-*tractate* was considered and
  rejected: it would flatten the Seder level out of the TOC, and
  Seder → Tractate → Daf is how the work is navigated.
  A new `SourceCategory`, **`rabbinic`**, files it in its own collapsible
  Library section (grouped by series, like the Church Fathers) with a
  matching **Rabbinic** search scope chip. Deliberately not `historical` —
  which stays Josephus-only, an actual historian's narrative — and not
  `commentary`, which is reserved for works commenting on the Bible
  (Companion Bible, JFB). `rabbinic` is the umbrella for the Mishnah and
  Midrash Rabbah later, parallel to how `patristic` became its own category
  once the Church Fathers outgrew being filed elsewhere. Behaviourally it is
  `type: 'extra-biblical'`, the same bucket as Josephus and EPUB imports:
  its own pane, no sync group, out of verse-scoped search.
  **Licence — the one deliberate exception.** This is the only text in the
  Library restricted to non-commercial use — the Jerusalem Talmud, added
  later, is also not public domain, but CC BY, attribution only. It is
  **CC BY-NC 4.0**: shareable and
  adaptable with attribution, **non-commercial use only**. Foundation makes
  no money and ships offline, so it sits inside those terms — but that is a
  fact about this app, not a general licence to add more non-PD texts, and
  the exception should not be generalised without the same explicit
  sign-off. The restriction sits alongside, but is separate from, this
  project's own MIT-licensed code. It is disclosed **in the Library panel
  itself** via `SERIES_NOTES['Babylonian Talmud']`, rendered the same way the
  ANF Vol. 10 omission note is — visible where the user decides whether to
  install, not buried in a comment — and repeated in each entry's
  `licenseDetail` and in `sources.license_note`.
  **Provenance:** the William Davidson Talmud, published by
  [Sefaria](https://www.sefaria.org/) — Rabbi Adin Even-Israel Steinsaltz's
  English translation of the Koren Noé Talmud (Koren Publishers Jerusalem),
  the digital edition underwritten by the **William Davidson Foundation**.
  Chosen over the only public-domain alternative, Michael Rodkinson's 1918
  translation, which covers roughly a third of the tractates and was harshly
  criticised by its contemporaries for translation quality; Steinsaltz is
  complete and modern, and that completeness was the deciding factor. Built
  by `tools/talmud/build.mjs` (standalone, run outside the app), which
  **hard-fails** if Sefaria's metadata reports anything other than the
  `CC-BY-NC` licence token, or a version that isn't the William Davidson
  edition — so an upstream licence change breaks the build instead of
  shipping silently. (Sefaria carries no version number in that field; the
  4.0 comes from their site-wide terms, so the guard pins the exact token
  they publish.) The script also captures Sefaria's Talmud↔Tanakh citation
  links to `tools/talmud/links.json` — 24,345 of them across all 37 tractates
  and 40 Tanakh books — unused by the app today; see the pinned
  verse-citation item below.
  **Known limitation:** Sefaria distinguishes Steinsaltz's explanatory
  expansions from the literal translation with `<b>` markup. `entries.text`
  is plain text everywhere in this app and no pane renders markup, so the
  build strips it and the two read as one continuous text. Restoring the
  distinction would mean either markup in `entries.text` (which the
  additive-only rule in CLAUDE.md exists to prevent) or an additive span
  table in the `strongs_words` mould — not attempted here.
- **Talmud (Yerushalmi) — the Jerusalem Talmud.** The complete Yerushalmi in
  Heinrich W. Guggenheimer's English translation, shipped as a bundled
  Library work with no network call at read time: 39 tractates across five
  Sedarim, 2,204 halakhot, 12,243 paragraphs. Built on the Bavli's
  compound-work pattern above rather than a new one — one `books` row per
  tractate, freeform entries anchored by `position_ref`, a three-level table
  of contents on the existing `ParsedTocEntry.bookIndex` / grouping-row
  (`entryIndex: -1`) machinery, paragraph-per-entry granularity so any
  passage can be highlighted, annotated and bound. Same `rabbinic` category,
  so the existing **Rabbinic** search chip picks it up with no search-scope
  work; a distinct `'Jerusalem Talmud'` series keeps it a group of its own
  under Rabbinic literature rather than merging into the Bavli's.
  **Cited by chapter and halakhah**, not daf. The Yerushalmi has no standard
  pagination, and Sefaria's text array for it is three levels deep
  (Chapter → Halakhah → Segment) against the Bavli's two, plainly 1-indexed
  with none of the notional-daf-1 offset `dafLabel()` exists to correct —
  verified against Berakhot (9 chapters), Shabbat (24) and Niddah (4), all
  three matching the printed tractate. So the TOC is
  **Seder → Tractate → Chapter:Halakhah**, `position_ref` reads
  `"Jerusalem Talmud Berakhot 1:1"`, and `entries.chapter` carries the
  halakhah *ordinal* as a loading unit exactly as the Bavli carries the daf's.
  **One source, not six.** The Bavli splits per Seder because it is 43MB and
  one blob would be ~3.5× the largest bundle the Library ships. The
  Yerushalmi is a different size of problem: **7.3MB**, one install already
  inside that ceiling. Splitting it per Seder anyway would have produced a
  Seder Tahorot install of a single tractate (Niddah, 98 paragraphs, ~90KB) —
  a Library row costing more to explain than it saves to skip. The Seder
  survives as the top level of the TOC instead of as an install boundary.
  Only five Sedarim appear because only five have Yerushalmi: Kodashim has
  none at all, and Tahorot survives only as Niddah — a fact about the work,
  not a gap in the build.
  **Licence — not a second exception.** Guggenheimer's translation is
  **CC BY**: attribution only, with none of the non-commercial restriction
  the Bavli carries, so it is *looser* than the Talmud exception and does not
  extend it. It is still not public domain, so the attribution obligation is
  disclosed in the Library panel itself via
  `SERIES_NOTES['Jerusalem Talmud']`, and repeated in the entry's
  `licenseDetail` and in `sources.license_note`.
  **Provenance:** Heinrich W. Guggenheimer's translation and commentary,
  published in 17 volumes by Walter de Gruyter (Berlin, 1999–2015) and
  digitised and published by [Sefaria](https://www.sefaria.org/). Chosen over
  two alternatives, on completeness measured rather than assumed:
  Moses Schwab's 1886 translation is the only public-domain English
  Yerushalmi but covers Berakhot alone — 1 of 39 tractates — and Sefaria's
  **CC0** "Sefaria Community Translation", whose looser licence would have
  been preferred on terms alone, turns out to reach only 20 tractates and 116
  segments: **0.9%** of the corpus, a crowd-filled placeholder rather than an
  edition. Guggenheimer is 39 of 39 tractates with 2 empty segments in the
  whole work. Built by `tools/yerushalmi/build.mjs` (standalone, run outside
  the app), which **hard-fails** if Sefaria's metadata reports anything other
  than the `CC-BY` licence token or a version that isn't Guggenheimer's, and
  which also cross-checks the tractate list it is about to build against what
  Sefaria actually publishes — the canonical Seder order has to be pinned in
  the script, since the export carries none, so a tractate renamed or added
  upstream fails the build instead of being silently dropped or misshelved.
  **Fetch path:** Sefaria's own published export bucket
  ([Sefaria-Export](https://github.com/Sefaria/Sefaria-Export)) rather than
  their live API — the same per-version metadata (`license`, `versionTitle`,
  `versionSource`) that the licence guard reads off an API response, but one
  request per tractate instead of one per daf, and no rate limiting.
  **Known limitation:** Guggenheimer's edition is a translation *and
  commentary*, and Sefaria splices the commentary into the middle of the
  translated sentence as footnotes — roughly a third of the shipped
  characters. The build strips them: inlining them would weld a note into the
  sentence it interrupts, which is the same note-leak that had to be repaired
  out of `entries.text` once already (the `{braces}` repair in `src/seed.ts`).
  That is a real loss, not a rounding error. Restoring the notes belongs in
  an additive `entry_notes` path — see the pinned item below — not in
  `entries.text`. Note also that Guggenheimer uses bare angle brackets as an
  editorial convention for supplied text (`<and were there until this day.>`);
  those are content and are preserved, which is why the builder's tag strip
  is a closed whitelist rather than a general `<[^>]+>` pass at that stage.
- **Fox's Book of Martyrs — Gutenberg #22400 compilation.** John Foxe's
  martyrology as a freeform historical narrative, in the same mould as
  Josephus: a single-compiler primary source, not Bible-verse-keyed,
  navigated by a hand-built table of contents rather than book/chapter/verse.
  **One source, not a compound work** — Josephus folds four Gutenberg texts
  into one entry and the Talmud splits into six, but this is one Gutenberg
  text end to end, so it is one `sources` row with one book beneath it and
  the 23 printed chapters carried in `entries.chapter`.
  **Two-level TOC, Chapter → named entry**, built on the same
  `ParsedTocEntry.bookIndex` / grouping-row machinery generalised for
  Josephus and the Talmud — no `toc_entries` schema change. Unlike Josephus's
  "Work" level, the chapter row is *jumpable* rather than a bare grouping
  heading: chapters IX, XI and XV are a single continuous narrative with no
  named sub-entries, and as grouping rows they would be unreachable dead rows
  in the dropdown.
  `position_ref`-anchored, like Josephus and the Talmud, with a readable
  citation (`Chapter II — The First Persecution under Nero, A. D. 67`) on the
  paragraph that opens each named entry; `searchAll` already resolves a hit
  to the nearest preceding labelled entry in the same chapter.
  Paragraph-per-entry granularity, not chapter-per-entry and not one entry
  per named sub-section — a single martyr's account often runs several
  paragraphs (Cyprian, Origen, Vincent), and highlights, notes and links need
  a paragraph-sized selection unit. `entries.heading`, the nullable column
  added for JFB, carries each named sub-entry's own heading rather than a
  parallel column being invented. **Amended during the Luther work**: this
  originally *also* appended the heading to `position_ref`, which is what
  actually put it on screen back when `Pane.tsx` rendered `position_ref` and
  ignored `heading`. Once the pane learned to render `heading` the duplicate
  would have printed every unit name twice, so it was removed and `heading`
  now carries it alone — with the search citation's dependency on that
  duplication moved into `RESOLVED_POSITION_REF` rather than dropped. Foxe's
  paragraph and named-entry counts are unchanged (2,715 and 195); the label
  moved fields, nothing was lost.
  Files under the existing **`historical`** category alongside Josephus, and
  under `type: 'extra-biblical'` — its own pane, no sync group, out of
  verse-scoped search. Deliberately *not* a new category: unlike the Talmud,
  which needed `rabbinic` because it is neither commentary-on-the-Bible nor
  historian's narrative, this is exactly the compiler's narrative
  `historical` already exists for. `historical` is already a search scope
  chip, so search coverage needed no change.
  **Provenance:** Project Gutenberg ebook
  [#22400](https://www.gutenberg.org/ebooks/22400), released 25 August 2007,
  produced by the **Online Distributed Proofreading Team** (pgdp.net) —
  *Fox's Book of Martyrs, Or A History of the Lives, Sufferings, and
  Triumphant Deaths of the Primitive Protestant Martyrs*, published by The
  John C. Winston Co. **This is not Foxe's own text.** It is a 19th-century
  compilation and abridgement built *on* his work — its own preface says so
  ("This work is strictly what its title page imports, a COMPILATION…") —
  whose unnamed editor extended it to cover persecution history down to 1830;
  Foxe died in 1587 and his *Actes and Monuments* appeared in 1563/1570. That
  distinction is recorded in `sources.license_note` and repeated in the
  Library panel's entry, the same care taken to distinguish Whiston's
  Josephus from a modern copyrighted translation. Chosen over the
  better-known **1926 Forbush edition**, whose clean-text availability is
  weaker — scans and OCR rather than a DP-proofread plain text — and over
  sourcing ***Actes and Monuments*** directly: far larger, Early Modern
  English, and no equivalently clean public-domain digitisation currently in
  hand. Public domain (pre-1928 US publication), so a normal addition to the
  Library rather than an exception like the Talmud. Built by
  `tools/foxe/build.mjs`, which **hard-fails** if the download no longer
  carries Gutenberg's standard licence boilerplate, and again if the parse
  doesn't yield 23 titled chapters with named sub-entries everywhere except
  IX/XI/XV — a parser that has drifted from the text stops the build instead
  of shipping a bundle quietly missing half the martyrs.
  Built out to **2,715 paragraphs across the 23 chapters, with 195 named
  entries**; the bundle is 1.5MB, comfortably inside the ceiling Josephus
  (4.2MB) already set.
  **Two anomalies in the source, handled rather than hidden.** The body's
  chapter headers are misnumbered twice — position 13 is printed
  `CHAPTER XII.` and position 19 `CHAPTER IX.`, each duplicating an earlier
  numeral, where the CONTENTS page correctly says XIII and XIX (the
  chapters' own titles confirm which is which). Chapter numbers are
  therefore taken from **position, never from the printed numeral**: a
  numeral taken at face value would give two chapters numbered 12 and two
  numbered 9, and since `entries.chapter` is the pane's loading unit, two
  pairs of chapters would have silently merged and their TOC rows collided.
  The displayed numeral is derived from position too, so the dropdown reads
  XIII and XIX rather than repeating XII and IX — that corrects a navigation
  label only; no chapter text is altered, and both anomalies are recorded in
  the bundle's `metadata.source_anomalies`. Chapter VII additionally has no
  ALL-CAPS body title at all, opening straight onto an italic heading
  carrying the same words CONTENTS prints in capitals, so a missing title is
  reported but is not a build failure.
  **Heading detection is structural, never lexical.** The front-matter
  CONTENTS page is not a parsing spec: the body marks named sub-entries with
  at least three conventions — roman numeral + name (`_I. St. Stephen_`),
  ordinal word + descriptive title (`_The First Persecution under Nero, A. D.
  67._`) and, in Chapter III, a bare descriptive title with no numbering at
  all (`_Persecutions under the Arian Heretics._`). All three are one shape:
  a short, wholly-italicised block standing alone as its own paragraph. The
  parser keys on that and nothing else, so a fourth convention would still
  parse. The length cap on such a block is measured, not guessed: of the 196
  candidates in the real text the median is 38 characters and the longest
  163, with nothing between 164 and 400, so the cap sits at 300 in that gap.
  An earlier cap of 160 silently dropped the two longest headings — Wishart's
  and the Gunpowder Plot's — taking chapters XII and XIV's only named entries
  with them. Trailing punctuation sits on either
  side of the closing italic marker (`_II. James the Great._` but
  `_IV. Matthew_,`), so the block is not required to end with the marker —
  only for the tail after it to be punctuation. That punctuation is trimmed
  from the TOC/`position_ref` label whichever side it sat on, while
  `entries.text` keeps the source's own wording untouched.
  The compiler's own bracketed asides, signed `--_Ed._`, are **kept** in
  `entries.text`: they are part of this edition, not a proofreading artifact
  and not a footnote of the kind stripped from Josephus and the Church
  Fathers. `node build.mjs --audit` lists every signed aside and every other
  long bracketed passage, so the rule is checked against all of them rather
  than inferred from the first one found. Gutenberg's `_underscore_` italics
  are unwrapped, since `entries.text` is plain text everywhere and no pane
  renders markup — the same call the Talmud import made with Sefaria's `<b>`.

- **Reformation writings — Luther, Philadelphia Edition (Vols. I–III).**
  Martin Luther's major treatises, sermons and open letters as a freeform,
  `position_ref`-anchored library work in the same mould as Josephus, the
  Talmud and the martyrology — read straight through under a hand-built table
  of contents, never keyed to Bible book/chapter/verse.
  **Three of the edition's six volumes**, and the Library says so rather than
  implying otherwise: the source titles carry their volume number and the
  panel's series note states the scope outright. Volumes I (1915) and II
  (1916) are the two Project Gutenberg has digitised as clean transcribed
  text (#31604, #34904). **Volume III (1930) has no transcription** and is
  recovered from Internet Archive page scans by
  `tools/luther/vol3-normalise.mjs`, which rebuilds the printed apparatus
  from the scan's own page geometry — see the note below. Volumes IV–VI are
  absent because they are **still under US copyright** until 2027 and 2028,
  not because they are hard; the findings are pinned below. Staging it this way — ship what is cleanly available, prove the
  pattern, extend later — is how the Companion Bible shipped Philemon first
  and how the patristic volumes arrived one at a time rather than as a single
  37-volume commitment.
  **A new `reformation` category**, parallel to `patristic` and `rabbinic`,
  each of which became its own category once its content stopped fitting
  anywhere else. Deliberately *not* `historical`, which stays narrative
  history — Josephus and the martyrology, not treatises, sermons and
  catechisms — and *not* `commentary`, which is reserved for works commenting
  on the Bible, which most of this collection is not. Named for the
  **movement rather than for Luther**, so Calvin, Melanchthon and the rest can
  file here later without reopening the question.
  `type: 'extra-biblical'`, the same behavioural bucket as Josephus and the
  Talmud — its own pane per volume, no sync group, out of verse-scoped
  search. A **"Reformation" search scope chip** sits alongside the existing
  ones; `searchAll` already filters on `sources.category` generically, so the
  chip needed no query change.
  **One source per volume**, the Church Fathers' precedent rather than
  Josephus's four-works-in-one. Neither volume is near the size that forced
  the Talmud's per-Seder split (0.71MB and 0.84MB against JFB's 12MB), so the
  split is about shelving, not bytes: it is how every other multi-volume work
  here is filed, and it is what Volumes III–VI slot into without restructuring
  I–II. **One `books` row per work** — the eight treatises in each volume, plus
  Volume I's own general introduction and translators' note, which are kept
  for the same reason each work's introduction is kept, for 17 books in all —
  and a
  two-level **Work → Section TOC** on the existing `ParsedTocEntry.bookIndex`
  / grouping-row machinery, no `toc_entries` schema change. The work row is a
  grouping heading (`entryIndex: -1`) as Josephus's is; unlike Foxe, where
  three chapters had no named sub-entries and would have become unreachable
  dead rows, every work here has sections beneath it. A section index becomes
  `entries.chapter` purely as a *loading* unit, so the pane fetches one
  section at a time instead of pulling a 553-paragraph treatise into the DOM.
  Paragraph-per-entry granularity — a section can run to 233 paragraphs, and
  highlights, notes and links need a paragraph-sized selection unit.
  **Editorial apparatus excluded, content kept, and the difference argued
  rather than assumed.** The translators' and editors' numbered FOOTNOTES
  blocks, the front matter and the printed back-matter index (page numbers
  only, meaningless without the print pagination the text does not carry) are
  excluded and logged to `tools/luther/luther-exclusions.txt`, the standard
  JFB and Josephus set. Kept: each work's **scholarly introduction and its
  translator's signature** — the edition is titled "with Introductions and
  Notes", the introductions are content, and the attribution stays where the
  edition puts it rather than being lifted into a metadata column `books` does
  not have; and the **bracketed Scripture citations** (`[Matt. 16:18]`, ~960
  of them), which is why the inline footnote-marker strip is numeric-only —
  a greedier rule would have silently deleted every citation. The 532 printed
  **marginal sidenotes** are lifted onto `entries.heading`, the nullable
  column added for JFB and reused by Foxe, rather than dropped or left inline
  as bracketed noise mid-column.
  **A defect found and fixed before any live verification.** `entries.heading`
  was, until this work, rendered in exactly one place — `FooterCommentary.tsx`,
  the JFB footer strip. The reading pane rendered `position_ref` and ignored
  `heading` entirely, so all 532 sidenotes were stored and invisible. Foxe
  appeared unaffected only because it *duplicated* its heading into
  `position_ref`; its own `entries.heading` was equally a no-op. `Pane.tsx` now
  renders `heading` beneath the section citation, which is why an otherwise
  unrelated **`foxeImport.ts` changed as a dependency of this fix**: with the
  pane rendering both fields, Foxe's duplicate would have printed every unit
  name twice, so the duplication was removed and `heading` carries it alone.
  The one thing that depended on that duplication — the search citation, which
  resolved a mid-unit hit to the nearest preceding `position_ref` and so got
  the unit name for free — moved with it: `RESOLVED_POSITION_REF` now folds the
  nearest preceding `heading` into its *fallback* branch only, so a Foxe hit
  still cites "Chapter I — I. St. Stephen" while JFB, whose every entry carries
  its own `position_ref`, short-circuits and is untouched. The column is no
  longer a silent no-op for any future pane source that writes to it.
  **Provenance:** *Works of Martin Luther, with Introductions and Notes* —
  the Philadelphia Edition, **A. J. Holman Company**, Philadelphia, 1915–1932,
  translated by a team of Lutheran scholars: **Henry Eyster Jacobs**, **Adolph
  Spaeth**, **Charles M. Jacobs**, **A. T. W. Steinhaeuser**, **J. J.
  Schindel**, **W. A. Lambert**, **A. Steimle**, **J. L. Neve** and others,
  each work carrying its own introduction and translator credit. Digitised as
  Project Gutenberg ebooks [#31604](https://www.gutenberg.org/ebooks/31604)
  (Vol. I, released 2010) and
  [#34904](https://www.gutenberg.org/ebooks/34904) (Vol. II, released 2011),
  both produced by **Michael McDermott** from Internet Archive scans. Public
  domain — US copyright on a 1915/1916 publication has long expired — so a
  normal addition rather than an exception like the Bavli, and no disclaimer
  to show. Chosen over the **Lenker** translation series (1904 onward, also
  public domain, but organised as verse-by-verse Scripture commentary rather
  than collected treatises — a plausible *second* source later, not a
  substitute) and over **Henry Cole's** 1820s *Select Works*, earlier,
  thinner, and superseded in scholarly regard by the Philadelphia Edition.
  Cross-linking Luther's own Scripture citations into the study pane is out of
  scope for the same reason the Talmud's verse-citation item is pinned rather
  than built: a separate feature, not needed to ship the base text.
  **Volume III arrives differently, and the Library says so.** It is OCR of a
  page scan, not a transcription, so it reads a little rougher; its title page
  carries **A. J. Holman Company and The Castle Press** (the imprint the set
  adds from Vol. III on) and no edition name at all — "Philadelphia Edition"
  is in fact the *Muhlenberg Press* reprint's name, which is why the volume's
  own title reads "Holman & Castle Press, 1930" while the series keeps the
  familiar name. It is public domain on **term expiry**: published 1930, so
  its 95-year US copyright ran out on 1 January 2026. That date is asserted
  against the printed notice and explicitly *not* against Internet Archive's
  catalogue field, which says 1915 — the six-volume set's date — and is wrong
  for this volume.
  **Built by `tools/luther/build.mjs`, which hard-fails three ways** rather
  than shipping a doubtful text: on provenance (for I–II, a file whose
  Gutenberg header does not name this edition and the matching volume, carry
  the matching ebook id, show the Holman imprint and printed year, and carry
  the licence boilerplate; for III, a file whose provenance block does not
  name the edition, the volume, the 1930 printed year, the scan it came from
  and a scan actually showing that date — checked again, independently,
  against the title page in the text); on structure (every declared boundary —
  nine in Vol. I, eight each in Vols. II and III, the difference being Vol.
  I's own volume-level introduction — found exactly once and in document
  order); and on **conservation** — every
  body paragraph must end up either in a bundle or in a logged exclusion, so
  a mis-declared boundary or a runaway FOOTNOTES block cannot swallow real
  treatise text while the build still reports success. That third gate exists
  because this project has shipped exactly that shape of bug once already
  (the `{braces}` note-leak repaired in `src/seed.ts`).
  **Work boundaries are declared, not inferred**, because the two volumes are
  marked up differently and neither carries semantic markup to lean on — five
  CSS classes in the whole file, all Gutenberg's own chrome, and sequential
  autogenerated ids. Volume II is regular (`<h3>` title, `<h3> INTRODUCTION`,
  eight times); Volume I has no `<h3>` at all, demotes `FOOTNOTES` from
  `<h4>` to `<h5>`, and opens its first four works variously by half-title, by
  a bare INTRODUCTION with the title *after* it, or by a styled `<p>` that is
  a heading in everything but its tag. Inference would have needed
  special-casing anyway and would have failed silently when it guessed wrong.
  Built out to **17 books, 140 sections and 1,997 paragraphs** across the two
  volumes — 0.72MB and 0.84MB, against the 12MB JFB ceiling.
  **Two source anomalies, handled rather than hidden.** Volume I's "A
  Discussion of Confession" skips **FOURTH** in its numbered points (FIRST,
  SECOND, THIRD, FIFTH … LAST) — the edition's own numbering, confirmed
  against both the HTML and the plain-text release, with no missing text
  between them. And the edition sets what is one printed heading as several
  successive tags ("CHAPTER I" / "THE FIRST IMAGE" / "THE EVIL WITHIN US"),
  which are joined back with " — "; read one-heading-per-section they would
  have produced empty sections and silently dropped the chapter numbering.

- **G.K. Chesterton — Christian Apologetics.** Four of Chesterton's works of
  apologetics and theology as a freeform, `position_ref`-anchored library work
  in the same mould as Josephus, the Talmud, the martyrology and Luther —
  read straight through under a hand-built table of contents, never keyed to
  Bible book/chapter/verse. *Heretics* (1905), *Orthodoxy* (1908),
  *St. Francis of Assisi* (1923) and *The Everlasting Man* (1925): 918
  paragraphs across 58 chapters.
  **His apologetics only.** Chesterton also wrote detective fiction, poetry
  and a great deal of social criticism, and none of it is here. That is the
  point of the entry rather than a gap in it: a Library row meaning
  "Chesterton's Christian writings" stops meaning anything the moment Father
  Brown is filed under it.
  **A new `apologetics` category**, parallel to `patristic`, `rabbinic` and
  `reformation`, each of which became its own category once its content
  stopped fitting anywhere else. Deliberately *not* `historical` — that stays
  an actual historian's narrative, Josephus and the martyrology, where
  Chesterton is arguing a case rather than narrating events — and *not*
  `commentary`, which is reserved for works commenting on the Bible itself,
  which these do not do verse by verse. Named for the **genre rather than for
  Chesterton**, so other public-domain apologists can file here later without
  reopening the question.
  `type: 'extra-biblical'`, the same behavioural bucket as Josephus and
  Luther — its own pane, no sync group, out of verse-scoped search. An
  **"Apologetics" search scope chip** sits alongside the existing ones;
  `searchAll` already filters on `sources.category` generically, so the chip
  needed no query change.
  **One compound source, not four Library rows** — Josephus's precedent
  rather than Luther's one-source-per-volume. Four near-identical rows would
  be Library clutter for what is really one shelf, the same reasoning that
  keeps the Wars, the Antiquities, the Life and Against Apion under a single
  Josephus row. **One `books` row per title**, and a two-level
  **Title → Chapter TOC** on the existing `ParsedTocEntry.bookIndex` /
  grouping-row machinery, no `toc_entries` schema change. Unlike Josephus's
  "Work" row the title row is jumpable rather than a bare grouping heading:
  here one title is exactly one book, so the row has an obvious place to
  open. A chapter index becomes `entries.chapter` purely as a *loading* unit,
  so the pane fetches one chapter at a time. Paragraph-per-entry granularity,
  since highlights, notes and links all need a paragraph-sized selection unit.
  **The Everlasting Man's parts are folded into the chapter label**
  ("Part 1, Chapter 3") rather than given a TOC level of their own. The
  machinery would carry a third level quite happily — Josephus uses one — but
  it is the only one of the four books with parts, and a dropdown whose depth
  changes between books reads as a glitch. Its prefatory note, introduction,
  conclusion and two appendices are all Chesterton's own writing and are all
  kept, labelled as themselves.
  **Built by `tools/chesterton/build.mjs`, which hard-fails rather than
  shipping a doubtful text**: on licence (a file carrying none of Project
  Gutenberg's licence boilerplate), on authorship (a header not declaring
  `Author: G. K. Chesterton`, or not naming the title asked for — so a
  mistyped ebook number fails loudly instead of shipping somebody else's
  book), and on structure (each book's chapter count, a title on every
  numbered chapter, and a word-count floor per chapter, so a Gutenberg
  re-release that changes a heading's spelling fails the build instead of
  quietly shipping a book with half its chapters swallowed into the one
  before). **Four parsers, not one sniffer**: the four transcriptions mark
  their chapters four different ways — a bare `I.  Title` line, a
  `CHAPTER I.--_Title_` line, a `CHAPTER I` line with its title beneath, an
  indented `_Chapter I_` / `_Title_` pair — and there is no honest common
  regex, so each book gets its own small named parser. Gutenberg's boilerplate
  and each transcription's non-Chesterton matter (the repeated tables of
  contents, *Heretics*'s transcriber-written biography, *The Everlasting
  Man*'s transcriber's note, *St. Francis*'s publisher catalogue and
  printer's colophon) are stripped and never reach `entries.text`.
  **Provenance:** Project Gutenberg, the same trust basis as Josephus and
  Fox's Book of Martyrs — *Heretics* (1905, ebook #470), *Orthodoxy* (1908,
  #16769), *St. Francis of Assisi* (1923, #63084) and *The Everlasting Man*
  (1925, #65688). All four were published in 1925 or earlier and are public
  domain in the US. No disclaimer accompanies this source: unlike the two
  Talmuds it is not an exception to the Library's public-domain rule.
- **Thomas Aquinas — *Summa Contra Gentiles* (tr. Rickaby, 1905).** The
  second `apologetics` source and the category's medieval anchor: Aquinas's
  case for the faith addressed to those outside it, in Joseph Rickaby's *Of
  God and His Creatures* (Burns & Oates, 1905), from CCEL's ThML. One source,
  a `books` row per Book plus Rickaby's preface and afterword, Book → Chapter
  TOC, citation ("I.13", merged chapters "II.32, 35") in `position_ref`.
  **Edition pinned:** Rickaby over the complete English Dominican Fathers
  translation (1923–29, also US public domain) because the Dominican text
  exists only as uncorrected archive.org OCR, and CCEL's Rickaby is clean,
  structured text. The cost is that Rickaby is **abridged** — 383 chapters
  against the Latin's 463, physics- and astronomy-bound chapters omitted or
  summarised, some objection/reply chapters merged — and the Library entry
  says so. **Licence guard:** CCEL's `DC.Rights` for this file is empty, so
  the Calvin builds' "Public Domain" gate can't apply; `build.mjs` instead
  refuses any file whose head and title page don't name the 1905 Burns &
  Oates Rickaby printing, and tripwires the bundle for CCEL's staff
  description. **Rickaby's footnotes are kept** (unlike Beveridge's): they
  are his annotation, where he says what he left out and why. Each becomes
  apparatus after its chapter, with a `[n]` marker left in the prose. 930
  Scripture citations link via `entry_refs`; Apocrypha and Vulgate-numbered
  references (51) are left as plain text. Four CCEL chapter-number typos
  (III "LVIII"→68, "LVIX"→69, "CXLIV"→149; IV "CXVI"→96) are corrected by an
  explicit, per-chapter list in the build and logged to `exclusions.txt`.
- **Ovid's Metamorphoses — Riley translation (1851).** The complete poem in
  Henry T. Riley's literal English prose, as a freeform classical work: fifteen
  books of numbered Fables, not Bible-verse-keyed, navigated by a hand-built
  table of contents. **A compound work in the Josephus mould** — two separate
  Project Gutenberg texts (Books I–VII, 21765; Books VIII–XV, 26073) folded
  into ONE `historical` source with fifteen `books` rows beneath it, rather
  than two Library entries for one poem.
  **Two-level TOC, Book → Fable**, on the same `ParsedTocEntry.bookIndex` /
  grouping-row machinery generalised for Josephus and the Talmud — no
  `toc_entries` schema change. Two levels rather than Josephus's three because
  Josephus folds four distinct *works* together and needs a Work level above
  the books; the Metamorphoses is one work already, so Book → Fable is the
  natural depth. Like Fox's chapter rows and unlike Josephus's Work rows, the
  book row is *jumpable* rather than a bare grouping heading: with only two
  levels there is no third level for a grouping row to label, so an
  unjumpable one would be a dead row in the dropdown.
  `position_ref`-anchored, like Josephus and the Talmud, with the citation
  (`I.7`, Book.Fable) on the paragraph that opens each fable; `searchAll`
  already resolves a hit to the nearest preceding labelled entry in the same
  chapter. Each fable is an `entries.chapter` purely as a loading unit, so the
  pane fetches one fable at a time. Paragraph-per-entry granularity, not
  fable-per-entry — highlights, notes and links need a paragraph-sized
  selection unit, the same reasoning every other freeform import here used.
  Files under the existing **`historical`** category alongside Josephus, and
  under `type: 'extra-biblical'` — its own pane, no sync group, out of
  verse-scoped search. Deliberately *not* a new category for one work.
  `historical` was scoped to "an actual historian's narrative" and Ovid is a
  poet, but the *shape* is what the category sorts on — freeform,
  non-Biblical, compound, `position_ref`-anchored — and that is exactly
  Josephus's shape. If a second non-historical classical text is ever added,
  revisit then. `historical` is already a search scope chip, so search
  coverage needed no change and no chip was added.
  **Riley's apparatus is kept, and kept out of the footer.** He closes each
  fable with his own "Explanation" of it, and each book with numbered
  footnotes. Both render at the foot of the fable they belong to, *inside the
  pane*, labelled through `entries.heading` — the nullable column added for
  JFB — and set apart from the narrative by a divider and smaller type. They
  are deliberately **not** routed to the Study footer's Commentary tab even
  though the plumbing would accept them: that tab is for works commenting on
  *the Bible* (JFB today), and Riley is commenting on a classical poem, so
  filing him there would be a category error.
  **The pane is told, not left to guess** — one new column,
  `entries.is_apparatus`, set by the importer that knows. This was originally
  inferred instead, from "carries a heading but no `position_ref` of its
  own", which is true of Riley's notes and equally true of Luther's printed
  **marginal sidenotes**: 571 paragraphs across Vols. I–III that are part of
  his text, not footnotes on it, and that the inference would have dimmed and
  rule-separated. The branch predated Vol. III and could not have seen it.
  The lesson is the one `entries.heading` already taught — a presentational
  rule inferred from data that happens to correlate will find the next source
  that correlates by accident.
  **Footnotes are captured, not excluded** — the opposite call from Josephus,
  for a concrete reason rather than a change of heart. Whiston's are dropped
  because the transcription fuses their markers onto the preceding word as
  bare digits, indistinguishable from a numeral belonging to Josephus.
  Riley's are *anchored*: the builder parses Gutenberg's HTML rather than its
  plain text, and there every marker links to the note it points at, so a note
  is filed under the unit whose prose carries its marker. The mapping is
  **exact rather than inferred**, and the build fails if a single note is left
  unclaimed — an unclaimed note means a marker was missed, which means prose
  was missed. All **1,273** map.
  The page/line locators themselves are **stripped entirely** from the
  reading text. They are typesetting artifacts of the two reprints, not
  Ovid's or Riley's words, and unlike JFB's verse ranges there is no parallel
  worth preserving. They are removed by *element* (`span.linenum`,
  `span.pagenum`) rather than by pattern, and that distinction turned out to
  matter: Riley cites classical works in exactly the locators' form inside
  his own notes ("in the Fourth Book of Virgil's Georgics, I. 281-314"), so a
  regex tight enough to catch the furniture would have silently mangled the
  citation. The case is checked after every build. Front matter — both
  publishers' introductions and the "Synoptical View", a book-by-book plot
  synopsis — is **excluded and logged** into the bundle's
  `metadata.exclusions`, along with the Gutenberg transcriber's own notes,
  supplementary notes and indexes, the same audit-trail standard as Whiston's
  Josephus front matter and JFB's introductions.
  **Provenance:** Publius Ovidius Naso (43 BC – AD 17/18), translated into
  English prose by **Henry T. Riley** (1816–1878), first published 1851 in
  Bohn's Classical Library. The two source transcriptions are of the **George
  Bell & Sons** reprint (London, 1893) and the **David McKay** reprint
  (Philadelphia, 1899): Project Gutenberg ebooks
  [#21765](https://www.gutenberg.org/ebooks/21765) (Books I–VII) and
  [#26073](https://www.gutenberg.org/ebooks/26073) (Books VIII–XV). Riley
  died in 1878 and both reprints are pre-1928 US publications, so this is
  public domain twice over — a normal addition, with no licence exception to
  guard the way the Talmud has one. Built by `tools/ovid/build.mjs`, which
  hard-fails on any edition whose Gutenberg header doesn't name Riley — the
  modern translations (Melville, Lombardo, Martin, Raeburn) are separately
  copyrighted — and again if the parse doesn't yield fifteen books numbered
  I–XV with prose in every fable.
  **Units are not always one fable, and the ordinal is not the citation.**
  Riley sometimes prints two or three fables under a single heading ("FABLES
  IV. V. AND VI."), and the two source files disagree about how to anchor
  that — Book II gives such a heading one anchor, Book XIII one per fable —
  so the split is on the printed heading, which is what the book itself
  divides on. That forces two different numbers, deliberately kept apart:
  `entries.chapter` carries the **unit's ordinal**, dense and unique within
  its book because it comes from position, which is what stops two units
  merging (the fault Fox's Book of Martyrs exposed on first contact with its
  real text, where two duplicated chapter numerals would have fused two pairs
  of chapters); `position_ref` carries **Riley's own numbering** — `II.8`, or
  `II.6-7`, or `XV.4-6`. Numbering the units by position *and* citing them by
  position would have renumbered every fable after a combined heading, citing
  Riley's Fable VIII in Book II as `II.7` and so on to the end of the book.
  **One real anomaly in the source, reported rather than guessed at.** Book
  XIII's printed fable numbering reads 1, 3, 4, 5, 6, 7, 8 — no Fable II. The
  Gutenberg transcriber suspected the same and marked the heading `error for
  'Fables I. and II.'?`, so the McKay reprint most likely dropped "and II."
  from a combined heading. It is recorded in `metadata.source_anomalies`;
  reading order and loading units are unaffected, and the unit is cited
  `XIII.1` because that is what the page prints. Recording the doubt beats
  encoding a guess as a citation.
  **Built out to 136 fables in 123 units across the 15 books** — 788
  paragraphs of translation, 350 paragraphs of Riley's Explanations and 1,273
  footnotes, 2,411 entries in all; the bundle is 1.5MB, comfortably inside the
  4.2MB ceiling Josephus set. Book I additionally keeps **THE ARGUMENT**,
  Ovid's proem, which stands before Fable I: it is his own words, not
  apparatus, so it carries its own citation and its own TOC row rather than
  being folded invisibly into Fable I or dropped.
  **The builder parses Gutenberg's HTML, not its plain text**, and that is a
  design decision rather than a convenience. The HTML marks book and fable
  boundaries with stable anchors, classes Riley's commentary (`p.explanation`)
  and his fable synopses (`p.synopsis`), links every footnote marker to its
  note, and — decisively — wraps the two reprints' page and line locators in
  their own spans. In the plain-text edition every one of those is a guess.
  The two files are not marked up alike, either: Books I–VII head each book
  with `<h2>` inside a `div.chapter`, Books VIII–XV with `<h4 class="chapter">`
  and no chapter div at all, so the parser keys on the anchor names both
  share. See `tools/ovid/README.md`.

  Still outstanding: the live install and the highlight/note/link round-trip,
  which need the running app and the real database.

## Near-term

- **Remember the selected dictionary.** The footer's Dictionary picker
  defaults to the installed dictionary with the lowest source id and does
  not persist the choice. Reinstalling Smith's gives it a new id, which can
  make Easton's the default. Persist the picked dictionary (by title, so a
  reinstall keeps it) alongside the footer's other saved state.
- **Remote-fetched manifest.** The library list is currently bundled with the
  app (`LIBRARY_MANIFEST` in `src/library.ts`), so adding a translation means
  shipping a new build. Once the project has a public repo, move the
  manifest to a JSON file hosted there so the list can grow without an app
  update — still no server, no accounts, just a static file fetch.
- **More verified public-domain sources.** Seven added 2026-07-18 from
  scrollmapper/bible_databases (ASV, BSB, YLT, Darby, Douay-Rheims
  Challoner, Geneva 1599, JPS 1917 Tanakh — all individually
  license-checked; see `src/library.ts`). Still open:
  - *World English Bible* — **done** 2026-12-05: WEB, WEB British Edition
    and World Messianic Bible (= Hebrew Names Version) install from
    eBible.org's zipped USFX via `src/ebibleUsfx.ts` (`ebible-usfx` format;
    `ebible.org` added to the HTTP scope), each guarded on a phrase in the
    zip's own `copr.htm`. Webster 1833 added from scrollmapper alongside.
    Partial texts followed the same day: Leeser Tanakh, Noyes and the Open
    English Bible (eBible, each with a `requireBooks` list) and Rotherham
    (scrollmapper). The English Revised Version (eBible) followed after
    the §3.6a follow-up. Tyndale NT and the WEB deuterocanon are on hold. The
    AKJV and Wycliffe (full and portions) were rejected on 2026-12-05 as
    not worth the residual licence risk (audit §3.12).
  - *English candidates audit (2026-12-05)* — see `docs/BIBLE-LICENSE-AUDIT-ENGLISH.md`.
  - *Septuagint* — **added** 2026-12-05: Brenton's English Septuagint and
    the Greek text of his edition, two `bible` entries from eBible read side
    by side in parallel panes (same LXX verse grid; no word-level alignment).
    `ebibleUsfx.ts` gained a per-entry `bookMap` for the Greek Esther and
    Daniel, Esdras B (split into Ezra/Nehemiah) and the deuterocanon. LXX
    Psalm numbering is kept as printed, as for the DRC. Still open: an
    LXX↔Hebrew Psalm/Jeremiah mapping table, which would benefit the DRC too;
    Thomson (rejected for now) and Swete (needs sign-off). See
    `docs/SEPTUAGINT-AUDIT.md`.
  - *Commentaries* — CCEL hosts Matthew Henry (both the Concise and the
    full six-volume Commentary, explicitly marked public domain) and
    Jamieson-Fausset-Brown in HTML and SWORD-module form. The SWORD route
    is likely cleaner for verse-keyed import; CCEL's per-chapter HTML would
    map to the freeform importer's `position_ref` model with a scoped
    fetcher. Either way, manual license check per work before adding.
  - *Extra-biblical texts* — **done** 2026-10-10 as a new `extrabiblical`
    Library category: the KJV Apocrypha (14 books cut from scrollmapper's
    `KJVA.json` into one source), 1 Enoch and Jubilees (R. H. Charles), and
    Jasher (1840 Noah/Gould), the last three from the
    `bible_databases_deuterocanonical` repo. All `type: 'extra-biblical'`,
    installed as freeform works with a Book → Chapter TOC (own pane, like
    Josephus); entries keep their verse numbers. The source file has no
    1 Enoch chapter 44 (a single verse in Charles). That repo's Apocrypha files were *not* used (Sirach repeats
    chapters 17–20 with SQL debris in 20:9), and most of its other texts
    (Book of Giants, Genesis Apocryphon, other Qumran material) are modern
    translations — check each one before adding more from it. The repo
    gives no provenance, so translations were identified from their text.
    Live-installed and checked in the running app the same day: row counts,
    TOC rows, chapter and cross-book TOC jumps, entry-anchored highlight,
    scoped search.
  - *Josephus — Complete Works* (William Whiston's 1737 translation, public
    domain) — **done**, and the first **compound work**: four separate
    Project Gutenberg texts (Wars 2850, Antiquities 2848, Life 2846,
    Against Apion 2849) combined into ONE `historical` source with 31 books
    and ~2,280 sections beneath it, rather than 27-odd Library entries.
    Josephus's own Book.Chapter.Section citation doesn't map to Bible
    book/chapter/verse, so it imports freeform and `position_ref`-anchored
    like an EPUB, opening in the dedicated pane with a three-level
    Work → Book → Chapter TOC dropdown. Each chapter is an `entries.chapter`
    purely as a loading unit, so the pane fetches one chapter at a time
    instead of all 2,280 sections — the same fix the Appendixes needed.
    Built by `tools/josephus/build.mjs` (standalone, run outside the app), which
    hard-fails on any edition whose Gutenberg header doesn't say
    `Translator: William Whiston` — the modern translations (Loeb, Feldman,
    Mason/Brill) are separately copyrighted and must never be substituted.
    Whiston's translator footnotes are **excluded, not captured**: three
    block formats are stripped, and inline markers — which the
    transcription fuses onto the preceding word (`Red Sea.4 Now`) — are
    removed only in that unambiguous fused form, never when a digit stands
    alone and might belong to Josephus (`Genesis 44:20`). They aren't
    captured into an `entry_notes`-style table because anchoring them would
    mean guessing which digits are markers, and a wrong guess rewrites the
    text; losing Whiston's commentary is the better trade. See
    `tools/josephus/README.md` and the header of `src/josephusImport.ts`.

    The generalisation this drove lives in `db.ts`, not in the Josephus
    importer: `insertTocEntries` used to hard-code `parsed.books[0]`, so a
    TOC could only cover a single-book source. It now resolves per book via
    `ParsedTocEntry.bookIndex`, batches its inserts, and accepts grouping
    rows (`entryIndex: -1`) that label their children without being
    jumpable — which is what makes an arbitrarily nested TOC possible.
    `toc_entries` gained a joined `book_name`, and `getEntryLocation`
    replaced `getEntryChapter`, because a compound work restarts chapter
    numbering in every book: a jump that set only the chapter would land in
    whichever book the pane happened to be showing. The Companion Bible
    commentary was already one source with many books, so it needs no
    change to adopt the same TOC treatment.
  - *Companion Bible Appendixes* (E.W. Bullinger, public domain) — all 198
    scraped and cleaned to Markdown by a standalone script
    (`tools/companion-bible-appendix/scrape.mjs`, run outside the app with
    `node scrape.mjs`; not part of `src-tauri` or the app runtime), then
    packaged and wired up as a bundled (no-network) Library entry: the
    JSON ships at `public/library/commentaries/companion-bible-appendixes.json`,
    `src/companionAppendixImport.ts` is its dedicated, fixed-schema
    importer (flattens the archival Markdown to the plain text every
    freeform entry already uses, builds one `entries` row per paragraph —
    6,800+ across the 198 appendixes, not one giant entry per appendix;
    same per-paragraph-entry fix as the EPUB importer's walkEpubBody, for
    the same reason: highlight/note/link/copy needs a paragraph-sized
    selection unit, not the whole appendix — plus a `toc_entries` row per
    appendix pointing at its first paragraph). Each appendix is also its
    own `entries.chapter` (1-198), not one giant `chapter: null` freeform
    book — the pane only loads the currently-viewed appendix's ~34
    paragraphs (`getEntries(source, book, chapter)`, same query a Bible
    chapter uses) instead of all 6,800+ at once, which was both a real
    performance cost and the "endless scroll" (fixed 2026-07-25). Jumping
    to an arbitrary entry (the TOC dropdown, a cross-reference, a
    Highlights/Links row) now goes through one shared `Pane.jumpToEntry`
    (exposed via `forwardRef`/`useImperativeHandle` so `App.tsx` can call
    it from outside): if the target isn't already on screen it looks up
    that entry's chapter (`getEntryChapter`) and switches to it first, then
    scrolls once the new chapter's entries land — `toc_entries` carries a
    `chapter` column now for exactly this. It shows up under a
    "Reference works" section in the Library panel (`src/library.ts`'s
    `BUNDLED_LIBRARY`, `src/components/LibraryPanel.tsx`, reinstallable
    like the Strong's add-on — "Reinstall / repair" clears the old copy,
    cascading to its highlights/notes/links, before installing fresh).
    Installs as `type: 'commentary'` (not `'reference'`) so it reads and
    files like Bullinger's actual notes on the text; installing it opens
    it straight into its own dedicated pane, pinned rightmost like any
    imported text, and it's excluded from the Library's "Imported texts"
    list (shown only once, under "Reference works", not duplicated). The
    Markdown flattener also converts the 54 appendixes that use tables
    into pipe-free "cell — cell" lines instead of leaking literal `|`
    characters (fixed 2026-07-25 — the original regex's `\s*$` was greedy
    enough to swallow the newline between adjacent table rows, collapsing
    them onto one line as well as leaving the pipes in). One appendix
    (#12, a long constellation-name list) has a single ~14k-character
    paragraph with no internal line breaks at all in the source scrape —
    a known outlier, not worth risky sentence-splitting heuristics to fix.
    Still open: rendering each appendix's `references` array (301
    cross-references captured structurally during scraping, currently
    unused after import)
    as clickable in-app jump links between appendixes.
- **Companion Bible verse-keyed marginal notes.** The marginal commentary
  itself (as opposed to the Appendixes above). Installs from the Library's
  "Reference works" section as a single `commentary` source containing one
  `books` row per transcribed book — the whole **Old Testament**, Genesis
  to Malachi (39 books), and the **four Gospels and Acts**, Matthew to
  Acts — as one add-on, listed with the Appendixes under Library → Add-ons.
  Philemon is
  transcribed but held out of the shipped bundle (`build.mjs --books=…`)
  until the rest of the New Testament is done. An install from an earlier
  release gains the books it lacks in place on startup
  (`addCompanionNotesBooks`, once per release flag), so its
  annotations survive; "Reinstall / repair" would delete them. Two content
  shapes share it:
  - *Structure diagrams* — Bullinger's nested outlines, stored as **data**
    (one `entries` row per outline line) rather than as page images, so
    highlighting, binding and annotating work on an individual outline line
    through the existing `entry_id` anchor with no new schema for those three
    features. Schema: `structure_diagrams` / `structure_lines` /
    `structure_groups` / `structure_group_members` in `src/db.ts`. The
    scanned page is kept as a supplementary "View original page" link, which
    opens the archive's own page PDF in a pop-out window (`?window=refpage`,
    same pattern as the notes popout) where it can be scrolled and zoomed by
    the webview's built-in PDF viewer — the whole scanned chapter, not a
    cropped image. `tools/companion-bible-notes/build.mjs` copies the referenced
    PDF into `public/library/commentaries/companion-bible-notes/` so it ships offline. Never required: a diagram
    with no `[[pdf:]]` renders exactly the same, minus the link.
  - *Prose notes* — ordinary verse-keyed entries, no new table.

  Transcribed by hand from page scans via a small indentation-based notation
  and compiled by a standalone script (`tools/companion-bible-notes/build.mjs`, run
  outside the app with `node build.mjs`; notation documented in that
  directory's README). The parser rejects rather than guesses on ambiguous
  indentation, malformed verse ranges or unresolvable group references —
  a silent misparse of hand-transcribed content is worse than a crash.

  This is the first **verse-keyed non-Bible** source, which split the single
  `type !== 'bible'` test that used to mean two things at once into
  `isNavigable` / `isEntryAnchored` / `isDedicatedPane` in
  `src/sourceRoles.ts`: it navigates by book/chapter and joins a sync group
  like a translation, but its highlights/links/notes anchor to its own
  entries like an imported text. That anchoring is deliberate — `deleteSource`
  only removes entry-anchored rows, so verse-anchored commentary marks would
  outlive the source and show up on every translation.

  The commentary follows Pane 1's book/chapter like a translation, but is
  excluded from *scroll* sync in both directions (`scrollSyncable` in
  `src/App.tsx`): its content doesn't run parallel to the verse text — a
  Structure diagram is a block of outline lines with no verse numbers — so
  matching scroll offsets by verse only yanks a pane somewhere unrelated.

  In place of scroll sync, panes are tied together **on hover**: pointing at
  a note marks the verse it annotates in every other pane, and pointing at a
  verse marks its note — plus every outline line whose range covers it,
  since a Structure line spans a range rather than one verse
  (`versesInRefRange` in `src/components/Pane.tsx` parses Bullinger's "4-6",
  "18, 19-", "-19" forms). Shared through `hoveredVerses` in `src/App.tsx`,
  drawn as a left rule so it doesn't fight highlighter colours or the
  selection ring. This applies between any two panes, so parallel
  translations line up on hover as well.

  Bullinger's marginal notes are **complete for all 25 verses**, plus his
  four introductory notes, transcribed by cross-referencing the four
  renderings of the Internet Archive scan supplied under
  `tools/companion-bible-notes/` (page image, HOCR, PDF, EPUB — all from one OCR
  pass, so they fix reading order rather than character accuracy). The PDF's
  `-layout` output was primary, since it alone keeps the note column
  separate and in verse order. OCR damage to Bullinger's transliterated
  Greek was repaired, and two appendix cross-references were corrected
  against the appendix titles already bundled in
  `tools/companion-bible-appendix/` — Ap. 185 → 135 on *agapetos*, Ap. 182 → 132
  on *acknowledging*/*knowing*. The full correction policy, including what
  was deliberately left as-OCR'd, is in the header of `philemon.notes.txt`.

  **Genesis** is complete: 71 Structure diagrams and 1,018 verse entries
  across all 50 chapters. It was read from the page scans themselves (the
  `_text.pdf` carries the page images), not from the OCR, which shatters
  Genesis's full-width bottom-of-page notes; the OCR was used only to
  locate columns and as a completeness cross-check. Multi-chapter books
  needed one notation addition — prose notes are keyed `C:V` — and
  `[[group: -]]` for a member printed between two braces. Corrections and
  what was left as printed are in the header of `genesis.notes.txt`.

  **Exodus** is complete the same way: 78 Structure diagrams and 795
  verse entries across all 40 chapters; corrections are in the header of
  `exodus.notes.txt`. It surfaced a parser bug, now fixed in
  `src/bullingerRefs.ts`: a 1-3 directly before a book name is that book's
  ordinal, so "So 1 Cor. 10. 7" no longer links Song of Solomon 1 and
  "Deut. 32. 9, 1 Chron. 16. 18" no longer swallows the "1" as a verse.

  **Leviticus** is complete the same way: 36 Structure diagrams and 588
  verse entries across all 27 chapters; one appendix number corrected
  (Ap. 8 -> 18), the rest as printed — see the header of
  `leviticus.notes.txt`. No `src/` change was needed.

  **Numbers** is complete the same way: 104 Structure diagrams and 744
  verse entries across all 36 chapters; three damaged readings restored
  from context, the rest as printed — see the header of
  `numbers.notes.txt`. No `src/` change was needed.

  **Deuteronomy** is complete the same way: 91 Structure diagrams and 728
  verse entries across all 34 chapters, with no corrections needed; likely
  printer's slips are listed in the header of `deuteronomy.notes.txt`.
  That completes the Pentateuch.

  **Joshua** is complete: 65 Structure diagrams and 380 verse entries
  across all 24 chapters, the first book cross-checked with
  `ocr-check.py` (a fresh Tesseract OCR) instead of the archive's OCR.

  **Judges** is complete: 89 Structure diagrams and 419 verse entries
  across all 21 chapters, checked the same way. Likely printer's slips
  are left as printed and listed in the headers of `judges.notes.txt`
  and `judges.structure.txt`.

  **Ruth** is complete: 9 Structure diagrams and 57 verse entries across
  all 4 chapters. The genealogy chart on its last page is a drawing, not
  an outline, so it is left to the page scan; its footnote is kept with
  the 4:18 note.

  **1 and 2 Samuel** are transcribed (31 and 24 chapters) as two books from
  one scan. Not yet run through the in-app checklist; Structure indentation
  is set from the page and not machine-proven (the HOCR comparison is too
  noisy to confirm it).

  A bare `C. V` is linked only after a cue word ("Cp.", "See", "as in",
  "note on"): to the book of a reference just before it ("Ex. 30. 12
  (cp. 38. 25)", or across a full stop inside that reference's bracket,
  "(Dan. 9. 1. Cp. 6. 1)"), else to a book named in the prose, else the
  note's own book. Known gap: a bare `C. V` with no cue ("the three thirteens: 3. 12, 13", Est. 3. 12)
  still reads as plain text, since it can't be told from dates and figures.

  **Structure depths were corrected across the Torah** after a review against
  the page scans. `updateCompanionNotesLayout` applies such corrections once on
  boot, changing only `structure_lines.depth` and `parent_id`, so annotations
  survive. "Reinstall / repair" still deletes the source and its annotations.
  Tested on a database copy, not yet run inside the app.

  **Bullinger's cross-references are clickable.** His notes are dense with
  them — 119 in Philemon alone — in two forms: scripture (`Eph. 3. 1`, where
  chapter and verse are separated by periods, and chains continue
  `; 4. 1` for a new chapter or `, 25` for another verse, so
  `Acts 12. 12, 25; 15. 37, 39` is four references) and appendixes
  (`Ap. 98. XII`). Bare `v. 22` resolves against the note's own book.
  `src/bullingerRefs.ts` finds them; `src/components/ReferenceText.tsx`
  renders them. Detection is render-time and **never rewrites the note** —
  the parser's segments concatenate back to `entries.text` exactly, the same
  contract `StrongsWords` keeps for a verse.

  Clicking a scripture reference drives group A, so it always lands in the
  main KJV pane. Clicking an appendix reference opens the Appendixes source,
  offering to install it first if it isn't present (it's bundled, so no
  network), and opening its pane if it isn't already showing. Appendix
  lookups go through the `toc_entries` row per appendix, so they're exact;
  the section within it (`XII`) is best-effort on top, matching a paragraph
  that opens with that label — 10 of Philemon's 39 section citations land
  exactly (including `Ap. 98. XII` → "XII. CHRIST JESUS."), and the rest fall
  back to the top of the appendix rather than guessing.

  **Adding a book is now a data task, not an engineering one.** The pipeline
  is per-book: transcribe, `node build.mjs --book=<slug>` to compile and
  validate that book alone, test it in the app, then `--all` to fold it into
  the single `public/library/commentaries/companion-bible-notes.json` that deploys with
  the app. The importer installs whatever books the bundle holds, so no code
  changes per book. The full workflow — source-selection, the staircase
  pitfall, the OCR correction policy, and the two automated verification
  gates (no invented text; every cross-reference parses) — is captured as the
  `companion-bible-book` skill in `.claude/skills/`.

  Still open:
  - The remaining 55 books.
  - Section-level appendix jumps only work where the appendix prints the
    section as its own paragraph label. Ap. 104 (Prepositions) numbers its
    entries differently, so its `iv`/`xv`/`xvii` citations open at the top.
  - Extraction is by hand. A future HOCR column-classification pass could
    draft the note column automatically; the notation and build script are
    ready for whatever produces the text, and the verification gates would
    still apply.
  - Bullinger's roman/italic distinction between the two halves of a
    correspondence pair isn't captured in `structure_lines.label`; it stays
    visible only via the scanned page.
- **Per-source search filter — DONE.** Full-text search now covers all
  installed sources (Bibles, commentaries, historical works, patristic
  volumes). Scope chips in the search modal let the user filter by
  category (Bibles, All sources, Commentaries, Reference, Historical,
  Church Fathers). Defaults to Bibles to keep common-word results
  manageable; "All sources" broadens to the full library. Strong's
  concordance grouping only appears for Bible-scoped searches.
- **Church Fathers — Ante-Nicene Fathers: COMPLETE (Vols. 1–9).**
  - Vol. 1 — Apostolic Fathers with Justin Martyr and Irenaeus (8 authors, 56 works, ~1,900 para)
  - Vol. 2 — Fathers of the Second Century: Hermas, Tatian, Athenagoras, Theophilus, Clement of Alexandria (5 authors, 18 works, ~2,980 para)
  - Vol. 3 — Latin Christianity: Its Founder, Tertullian (5 groups, 31 works, ~2,270 para)
  - Vol. 4 — Tertullian Part Fourth; Minucius Felix; Commodian; Origen (5 groups, 26 works, ~5,760 para)
  - Vol. 5 — Hippolytus, Cyprian, Caius, Novatian, Appendix (6 groups, 24 works, ~4,180 para)
  - Vol. 6 — Gregory Thaumaturgus, Dionysius, Julius Africanus, Anatolius, Minor Writers, Methodius, Arnobius (11 groups, 64 works, ~2,720 para)
  - Vol. 7 — Fathers of the Third and Fourth Centuries: Lactantius, Venantius, Victorinus, Dionysius, Apostolic Teaching, Constitutions, Liturgies (11 groups, 35 works, ~3,100 para)
  - Vol. 8 — Twelve Patriarchs, Clementina, Apocrypha, Decretals, Syriac Documents (9 groups, 119 works, ~6,490 para)
  - Vol. 9 — Recently Discovered Additions: Gospel of Peter, Diatessaron of Tatian, Apocalypse of Peter, and others (15 groups, 42 works, ~2,380 para)
  - Vol. 10 (General Index) intentionally omitted — it is a finding aid, not primary reading content; Foundation's search covers cross-volume lookup. A note in the Library panel explains the omission.

  Each installed from a bundled JSON built by `anf0N/build.mjs` from CCEL's
  public-domain ThML XML. Uses the compound-work + nested toc_entries pattern
  already built for Josephus: one `patristic` source per volume, one `books`
  row per work, Author → Work → Chapter TOC hierarchy that adapts to each
  work's actual structure. Roberts/Donaldson and Coxe footnotes are excluded,
  not captured — full exclusion to avoid partial leaking into entries.text.
  Filed in the Library under "Church Fathers" → "Ante-Nicene Fathers" (series
  sub-grouping).

  Still open: **Vol. 5's "The Extant Works and Fragments of Hippolytus" has a
  flat TOC.** That work holds *On Christ and Antichrist*, *Against Noetus*,
  *Against Plato*, *Against Beron and Helix* and the Daniel/Genesis/Psalms
  exegetical fragments, but is split into exactly two chapters titled
  "Part I" and "Part II", with each individual treatise title sitting as
  plain paragraph text rather than a TOC row of its own. Navigability gap,
  not a content or licensing one — the text is all there. Almost certainly
  because the ANF build (now `tools/anf/build.mjs`, shared by all nine) predates the depth-recursion fix documented for
  NPNF Series II below. Worth revisiting when that fix is generalised
  backwards.

- **Hippolytus — The Apostolic Tradition (tr. Easton, 1934).** A `patristic`
  source shelved with the Ante-Nicene Fathers but deliberately **not one of
  them**, and explicitly **not "Vol. 10"** — Vol. 10 is the Roberts/Donaldson
  General Index, omitted above for unrelated reasons, and conflating the two
  would misrepresent both. The ANF translation was made in the 1880s, before
  Hippolytus was identified as this work's author and before any critical text
  of it existed; ANF Vol. 5 carries his *Refutation of All Heresies* and his
  extant fragments and nothing of the Apostolic Tradition. So this is a later,
  separately-sourced addition, listed after Vol. 9 in the same series
  sub-grouping so it reads as a supplement rather than a numbered
  continuation, with the series note in `src/library.ts` saying so in as many
  words.

  **Second copyright edge case after the Talmud, and given the same
  individual verification.** The work survives only through derivative later
  manuscripts — a Latin palimpsest at Verona, plus Sahidic, Arabic and
  Ethiopic versions — so every usable English text is a modern scholarly
  reconstruction rather than a 19th-century translation that has aged into the
  public domain. The edition used is **Burton Scott Easton's**, published 1934
  by Cambridge University Press. Crucially it was *printed in the United
  States* and carries a US copyright notice, which makes it a domestic
  1909-Act work rather than a foreign-first-publication case needing URAA
  restoration analysis — that distinction matters, because Easton did not die
  until 1950 and UK copyright runs life + 70. As a domestic 1909-Act work it
  needed a renewal filed inside a 28-year window, which for a 1934 publication
  falls somewhere in 1961–1962 depending on the month. **All four candidate
  half-year volumes of the Catalog of Copyright Entries, Third Series
  (Renewals) were checked by hand** — Jan–Jun 1961, Jul–Dec 1961, Jan–Jun
  1962, Jul–Dec 1962 — with no entry for Easton in any of them. The term
  therefore lapsed unrenewed and the text is public domain in the US. Project
  Gutenberg cleared it independently (ebook #61614) and the Online Books Page
  lists it. **No Library disclaimer**, unlike the two Talmuds: this is not an
  exception to the public-domain rule, so it gets the same no-caveat treatment
  as the rest of the Church Fathers collection.
  **Gregory Dix's 1937 edition and the Dix/Chadwick 1968 revision are still in
  copyright** (SPCK) and are neither used as a source text nor consulted for
  wording.

  **A real chapter/section TOC, deliberately unlike the ANF Vol. 5 gap above.**
  Two `books` rows under one source — Easton's introduction and Hippolytus's
  text — each opening a level-0 TOC branch, with 61 rows in all. The
  translation reads Part → Chapter: *Part I. Ordination*, *Part II. Baptism*,
  *Part III. Church Laws*, *Part IV. Lay Devotions*, *Later Additions*, with
  Hippolytus's preamble (chapter 1) sitting at the parts' own level because it
  stands outside them. **The section titles are Easton's, not invented.** He
  gives the printed translation no section titles at all — but he heads his
  *Notes* with them ("2 / THE BISHOP", "4-6 / THE EUCHARIST", "11-15 / MINOR
  ORDERS"), and the part names likewise ("PART I / Ordination"), so those are
  carried across. A heading covering a span of chapters is attached to the
  chapter that opens the span and names the span in the row ("Chapters 4–6.
  The Eucharist"); the chapters inside it are left untitled, because he did
  not separately title them and naming each one would be putting words in his
  mouth. **Easton's chapter numbering is not a simple run** — there is no
  chapter 7, and 24, 26, 31 and 32 appear twice over, once in place and once
  among the "Later Additions" — so `entries.chapter` is a running loading
  index rather than his numbering, and his number is what the reader sees, in
  the entry's `position_ref` and the TOC row. The Notes' section titles are
  *not* carried onto the Later Additions duplicates: a note headed "26 The
  Agape" is about chapter 26 of the treatise, not its Ethiopic variant.

  **Easton's introduction is included; his notes are not.** The introduction
  is its own `books` row with its own TOC branch (Prefatory Note; The
  Important Books; I. Church Orders, with its ten named subsections;
  II. Hippolytus), clearly attributed and separate from the primary text. A
  reconstructed work with this much transmission history behind it is not
  usefully read without the essay explaining that transmission, and ANF Vol. 5
  sets the precedent by carrying Hippolytus's own Introductory Notice as a
  first-class work entry rather than marginalia. His **notes, footnotes and
  indexes are excluded** and stripped in the builder, so none of his prose
  reaches `entries.text` — the standing rule across the ANF/NPNF volumes,
  Whiston's Josephus and the Strong's import, for the reason the `{braces}`
  note-leak bug taught.

  `type: 'extra-biblical'` and `category: 'patristic'`, so it falls under the
  existing **"Church Fathers" search scope chip** — no new chip needed.
  Paragraph-per-entry granularity, matching the rest of the collection.

  **Built by `tools/hippolytus-apostolic-tradition/build.mjs`** from Project
  Gutenberg ebook #61614's HTML, cached under `raw/`, with no network call at
  read time. It hard-fails rather than shipping a doubtful text: on the PG end
  marker for that exact ebook number, on the transcribers' public-domain
  statement, on the `author`/`DC.Title` metadata naming Easton and this work
  (so a mistyped ebook number or a swapped translation fails loudly), and on
  the two verso lines the clearance actually rests on — "Copyright 1934,
  Cambridge University Press" and "PRINTED IN THE UNITED STATES OF AMERICA".
  It also pins the parsed shape: the exact chapter list of every part, a
  subsection count for each introduction part, and the number of unnumbered
  paragraphs dropped from "Later Additions". That last one matters because
  Easton prints his discussion of each later addition directly beneath it with
  no heading between them; the two are told apart by his paragraphs carrying
  none of the superscript verse numbers every translated paragraph has, and a
  changed count means either his prose is reaching the text or Hippolytus's is
  being thrown away. Gutenberg's boilerplate, the printed page numbers, the
  footnote markers and the marginal manuscript sigla (LAT/GRE/SAH/ETH) are all
  stripped — the sigla are real information, but Foundation has nowhere to put
  a margin, and dropped into the run of the text they read as words Hippolytus
  wrote. Easton's superscript sentence numbers **are** kept: his notes, his
  introduction and the scholarly literature all cite the work as "36. 12", and
  without them that citation cannot be followed in the reading pane.

- **Church Fathers — Nicene and Post-Nicene Fathers, Series I: COMPLETE (Vols. 1–14).**
  - Vol. 1 — Augustine: Prolegomena, Confessions, Letters (4 sections, 23 works, ~2,915 para)
  - Vol. 2 — Augustine: City of God, On Christian Doctrine (4 sections, 32 works, ~2,448 para)
  - Vol. 3 — Augustine: On the Holy Trinity, Doctrinal Treatises, Moral Treatises (4 sections, 18 works, ~1,580 para)
  - Vol. 4 — Augustine: Anti-Manichaean Writings, Anti-Donatist Writings (3 sections, 17 works, ~2,361 para)
  - Vol. 5 — Augustine: Anti-Pelagian Writings (18 sections, 54 works, ~2,464 para)
  - Vol. 6 — Augustine: Sermon on the Mount, Harmony of the Gospels, Homilies on the Gospels (4 sections, 11 works, ~1,955 para)
  - Vol. 7 — Augustine: Homilies on the Gospel of John, Homilies on the First Epistle of John, Soliloquies (3 sections, 5 works, ~1,652 para)
  - Vol. 8 — Augustine: Expositions on the Psalms (1 section, 3 works, ~2,940 para)
  - Vol. 9 — Chrysostom: On the Priesthood, Ascetic Treatises, Select Homilies and Letters, Homilies on the Statues (17 sections, 28 works, ~1,191 para)
  - Vol. 10 — Chrysostom: Homilies on the Gospel of St. Matthew (2 sections, 4 works, ~4,682 para)
  - Vol. 11 — Chrysostom: Homilies on the Acts of the Apostles and the Epistle to the Romans (5 sections, 7 works, ~1,437 para)
  - Vol. 12 — Chrysostom: Homilies on First and Second Corinthians (2 sections, 3 works, ~2,908 para)
  - Vol. 13 — Chrysostom: Homilies on Galatians through Philemon (4 sections, 14 works, ~3,373 para)
  - Vol. 14 — Chrysostom: Homilies on the Gospel of St. John, Homilies on Hebrews (3 sections, 7 works, ~3,892 para)

  Each installed from a bundled JSON built by `tools/npnf1/build.mjs npnf1NN` from CCEL's
  public-domain ThML XML. Same compound-work + nested toc_entries pattern as
  Ante-Nicene Fathers: one `patristic` source per volume, Section → Work →
  Chapter TOC hierarchy adapted to each work's actual structure (Augustine's
  Confessions has Books with Chapters; Letters is a flat list). Schaff's
  editorial footnotes excluded. Filed in the Library under "Church Fathers" →
  "Nicene and Post-Nicene Fathers, Series I" (series sub-grouping).

  Vols. 5–8 needed a structural rule Vols. 1–4 did not. Those volumes mix
  treatises whose div2s are Books (holding div3 chapters) with works whose
  div2s *are* the chapters — Vol. 7's 125 Tractates on John, Vol. 6's 97
  Sermons, Vol. 8's 150 Psalm expositions. Vol. 2's one-work-per-div2 rule
  would have shattered those into dozens of one-chapter works, so
  `groupDiv2s()` decides by where the body text actually lives: mostly inside
  div3s means a Book container, mostly held directly by div2s means a flat
  run that becomes one work's chapters. The count of div3-bearing div2s is
  *not* a usable signal — four Psalms are internally subdivided (Psalm CXIX
  into its 22 acrostic stanzas), and those stay one chapter each with the
  stanza headings kept inline, so Vol. 8 lands as exactly 150 expositions,
  Psalm I–CL.

  The Chrysostom volumes (9–11) are a third structural shape, and a flatter
  one: there is no div3 anywhere in them. A div1 is a work and a div2 is a
  Book, Letter, Instruction or Homily holding its text directly, so the
  natural depth is Work → Homily rather than Augustine's Book → Chapter.
  `groupDiv2s()` lands on that unchanged, but the importer now drops the
  group header when a section holds exactly one work of its own name (Vol.
  11's 55 homilies on Acts), which would otherwise render the same title
  twice — once as a disabled header, once as the work beneath it — and push
  homilies a level deeper than they need.

  Vols. 12–14 kept the flat shape except Vol. 13, the one volume in the
  series with div3 throughout: its ten epistles are not ten div1s but three,
  matching the original three-part publication (Galatians+Ephesians;
  Philippians+Colossians+Thessalonians; Timothy+Titus+Philemon), with div2 an
  epistle and div3 a homily. `groupDiv2s()` reads that as a Book container
  and gives every epistle its own work, so all ten stay delineated.

  Where a homily's number lives is the thing that varied most, and
  `divTitle()` — applied at div2 and div3 alike, since which level holds a
  homily also varies — handles the three cases found:
  - **Vol. 10** puts the sequence in `shorttitle` ("Homily II") and the
    scripture in `title` ("Matthew I. 1.", repeated three times running).
  - **Vol. 14** leaves `shorttitle` empty and repeats `title` ("John 1.1"
    three times), so neither attribute distinguishes its homilies. The number
    comes from each homily's own opening paragraph ("Homily II.") — source
    text, not inference. 88 John homilies, zero duplicate titles after
    folding.
  - **Vols. 9, 11, 12** already carry both in `title`; **Vol. 13**'s 114
    scripture-range titles are distinct already, so folding there is about
    reading consistently beside the others, not rescuing ambiguity.

  Footnote conventions are likewise not uniform — three turned up across the
  series: `<note id n place>` (most volumes), `<note id n>` (Vol. 10) and
  `<note anchored id n place>` (Vol. 13). The strip is attribute-agnostic so
  none of it broke, but every volume was audited rather than assumed: in all
  fourteen `<note>` is the only apparatus element, every one is balanced,
  none nested, none self-closing, and all sit inside a `<p>` — which is why
  stripping must precede paragraph extraction.

  All 14 volumes now share **one importer generation**. The data-prep
  scripts had drifted into seven variants and the importers into three, so
  Vols 1–4 still showed doubled book names ("Editor's Preface — Editor's
  Preface") and sat a TOC level deeper than the collapse rule intends, and
  Vols 1–8 never got the label folding. Every `npnf1NN/build.mjs` (since folded into one `tools/npnf1/build.mjs`) and
  `src/npnf1NNImport.ts` (since folded, with the ANF and Series II
  importers, into the one `src/patristicVolumeImport.ts`) is now byte-identical bar its own constants and
  provenance note (verified by hashing with ids and titles normalised away
  — a single hash across all fourteen). Rebuilding Vols 1–11 through it:

  - Vols 1–4 gain descriptive TOC titles. Their original builder preferred
    `shorttitle`, which CCEL uses for truncated labels, so the City of God
    read "Book I" / "Chapter 1" and now reads "Book I. Augustin censures the
    pagans…" / "Chapter 1. Of the Adversaries…".
  - Vol 1's Prolegomena collapses from four one-chapter works into one work
    of four chapters (23 works → 19).
  - Vols 2 and 4 drop their "Editor's Preface" group (13 paragraphs each).
    Their own skip lists always named it, but a broken character class meant
    the curly apostrophe never normalised. Vols 5–14 have excluded it all
    along; this makes 2 and 4 agree. Reversible by dropping
    `"editor's preface"` from `isSkippableDiv1`.
  - Duplicate chapter titles in Vols 5, 6 and 7 are resolved by folding.

  Note for any future re-import: `entries` carries FTS5 triggers, so a
  volume can only be rebuilt from inside the app (the Tauri SQL plugin has
  FTS5; a plain SQLite client does not). And the Library's reinstall path
  deletes the source row and inserts a new one, so it does **not** preserve
  `source_id` — any highlights, links or notes anchored to that volume are
  cascaded away with it. Harmless while a volume carries no user data, but
  it needs an in-place rebuild before re-importing anything a user has
  annotated.

- **Church Fathers — Nicene and Post-Nicene Fathers, Series II: COMPLETE
  (Vols. 1–14).** This volume set completes the whole Church Fathers
  collection: Ante-Nicene Fathers (9 volumes), NPNF Series I (14) and
  NPNF Series II (14) — **37 volumes**, all installed from bundled JSON
  with no network call at read time.
  - Vol. 1 — Eusebius: Church History, Life of Constantine the Great,
    Oration in Praise of Constantine (2 sections, 3 work groups, 32 works,
    674 chapters, 4,974 para)
  - Vol. 2 — Socrates, Sozomenus: Church Histories (2 sections, 22 works,
    511 chapters, 2,354 para)
  - Vol. 3 — Theodoret, Jerome and Gennadius, Rufinus and Jerome:
    Historical Writings (3 sections, 3 work groups, 39 works, 871
    chapters, 5,497 para)
  - Vol. 4 — Athanasius: Select Works and Letters (21 sections, 4 work
    groups, 59 works, 407 chapters, 4,309 para)
  - Vol. 5 — Gregory of Nyssa: Dogmatic Treatises, Select Writings and
    Letters (9 sections, 3 work groups, 32 works, 249 chapters, 1,607 para)
  - Vol. 6 — Jerome: The Principal Works of St. Jerome (4 sections, 15
    works, 211 chapters, 2,826 para)
  - Vol. 7 — Cyril of Jerusalem, Gregory Nazianzen (3 sections, 1 work
    group, 16 works, 152 chapters, 2,361 para)
  - Vol. 8 — Basil: Letters and Select Works (5 sections, 9 works, 420
    chapters, 2,394 para)
  - Vol. 9 — Hilary of Poitiers, John of Damascus (2 sections, 3 work
    groups, 13 works, 124 chapters, 1,716 para)
  - Vol. 10 — Ambrose: Select Works and Letters (3 sections, 5 work
    groups, 28 works, 354 chapters, 3,634 para)
  - Vol. 11 — Sulpitius Severus, Vincent of Lérins, John Cassian
    (3 sections, 8 work groups, 66 works, 1,149 chapters, 2,394 para)
  - Vol. 12 — Leo the Great, Gregory the Great Part I (2 sections, 2 work
    groups, 19 works, 562 chapters, 3,690 para)
  - Vol. 13 — Gregory the Great Part II, Ephraim Syrus, Aphrahat
    (2 sections, 1 work group, 19 works, 263 chapters, 3,249 para)
  - Vol. 14 — The Seven Ecumenical Councils (15 sections, 7 work groups,
    105 works, 694 chapters, 7,600 para)

  Same shape as the other two patristic series — one `patristic` source
  per volume, bundled JSON built from CCEL's public-domain ThML XML,
  editorial footnotes excluded — filed in the Library under "Church
  Fathers" → "Nicene and Post-Nicene Fathers, Series II". Series II is
  co-edited by Philip Schaff **and Henry Wace**, recorded distinctly from
  Series I's Schaff-only provenance.

  Three things Series I's unified importer could not do, added here and
  shared by all three volumes from `tools/npnf2/shared/thml.mjs` rather
  than copied per volume (the copying is what let Series I Vols. 1–8
  drift):
  - **Depth recursion.** Series I stopped at div3. Vols. 1 and 3 run to
    div4 — a div2 container holding div3 Books holding div4 chapters — so
    the container-vs-flat-run test is applied recursively instead of
    hard-coded to div2/div3. A container of containers emits a TOC *group*
    (Section → Group → Work → Chapter); Series I's walk would have
    collapsed each such Book into one undivided chapter and dropped 687
    div4 headings across the two volumes.
  - **Prefix label recovery.** Series I could read a sequence label from a
    `shorttitle` or from a leading paragraph that *was* the label ("Homily
    II."). Vol. 2's 487 chapters and Vol. 3's 342 carry neither: the
    number opens the first paragraph as a prefix ("Chapter II.—By what
    Means…"), which is now read as well.
  - **Sibling label-kind inference.** Theodoret's 182 letters lead with a
    bare "II. To the Same." after a first letter whose `shorttitle` reads
    "Letter I". Without the kind, dozens of them read "To the Same." and
    are indistinguishable in the TOC. The kind comes from whichever
    siblings do spell it out. A bare numeral is believed only where it
    behaves like a count of the run (greater than the last number, no
    greater than the position), which is what stops Jerome's "II. Jerome."
    — numbering his part of the volume — from renaming his first Life.

  Also new: a container division's own opening paragraphs are kept (Vol.
  1's Prolegomena opens with five before its first chapter); Series I
  dropped them. And the downloader is built on `node:https` with no body
  timeout — CCEL streams these chunked and slowly, and `fetch()` aborted
  every attempt at Vol. 1 (5.4 MB) at its 300s limit.

  Footnote convention audited per volume, not assumed: all three use
  `<note id,n,place>` — 8,677 notes, all balanced, none nested or
  self-closing. Series I had three different conventions across 14
  volumes, so the strip stays attribute-agnostic.

  Vol. 3's four works are not four peer div1s: the source gives three,
  splitting the middle one at div2 so Jerome's *Lives of Illustrious Men*
  and Gennadius's continuation sit one level below Theodoret and Rufinus.
  They still resolve to separate works, by the same rule that keeps Series
  I Vol. 11's Acts and Romans apart.

  Vols. 4–6 forced four more changes into the shared module, all of them
  found by treating each volume as its own discovery pass rather than as a
  repeat of a proven pattern. None of the four changes any run in
  Vols. 1–3, which rebuild byte-identically:
  - **Index skipping narrowed to apparatus naming.** The old rule matched
    the word "index" anywhere in a title and silently dropped Vol. 4's
    div2 *The Festal Letters, and their Index.* — fifty letters. It now
    matches only "Indexes", "Index of…", "General Index to…", which also
    keeps Vol. 4's div3 *Index.*, the ancient Festal Index and 49
    paragraphs of real text.
  - **Front matter no longer votes on run shape.** Even once kept, those
    fifty letters collapsed into two chapters: the editor's 564-paragraph
    introduction to them outweighed the letters in the container-vs-flat
    test. Front matter is split off by both branches anyway, so its bulk
    says nothing about how the body is shaped.
  - **"From Letter N.—" read as a label.** Vol. 4 prints the letters
    surviving only in excerpt that way; without it seven rows were titled
    by their year alone beside fifty siblings reading "Letter N."
  - **Repeated sibling titles qualified.** Vol. 6's twenty Vulgate
    prefaces are one flat list with an unmarked divider at position 15, so
    *Chronicles.* appears at 5 and again at 16. The structure is left as
    the source wrote it — inventing a level from a guess is worse than a
    longer title — and only the repeated row takes the divider's name.

  Vol. 5 is also the first volume whose footnotes do *not* use the
  `id,n,place` convention every other volume shares: all 2,272 carry
  `anchored,id,n,place`. The strip is attribute-agnostic and was
  unaffected, which is the point of auditing rather than assuming.

  Vols. 7–9 forced two more changes into the shared module, and again the
  discipline of auditing each volume rather than trusting the pattern is
  what found them. Neither changes any run in Vols. 1–6, which rebuild
  byte-identically:
  - **"Lecture" added as a sequence kind.** Cyril of Jerusalem's
    twenty-three Catechetical Lectures number themselves in their opening
    paragraph ("Lecture II.") and nowhere else — only "Lecture I" carries
    a `shorttitle` — so without the kind all twenty-three read as bare
    subjects in the TOC ("On Baptism.", "Of Faith.") with no number
    anywhere.
  - **A division with children is not a title page.** This was data loss
    on the scale of the Vol. 4 index bug. Vol. 9 files the *entire* Hilary
    of Poitiers half of the volume — Introduction, *De Synodis*, the
    twelve books of *De Trinitate*, the Homilies on the Psalms, 1,042
    paragraphs — inside a div1 whose `title` attribute is the bare string
    "Title Page", because the container is named after its own opening
    page. The old skip rule matched the title and dropped all of it, and
    nothing would have looked wrong: it would simply have been a John of
    Damascus volume with Hilary's name on the cover. Front-matter titles
    are now believed only of a division that holds no divisions (apparatus
    indexes, which really are containers, keep being skipped either way),
    and the section's name is read off its printed title page — "St.
    Hilary of Poitiers. Select Works.", the same *Author: Work.* form the
    sibling div1 spells out in its own attribute.

  Counts were checked against what each volume claims to hold rather than
  only against dangling TOC rows, which is the check that would have caught
  the Vol. 4 bug: Cyril's Procatechesis + Lectures I–XXIII (24), Gregory's
  25 select orations and 99 select letters, Basil's *De Spiritu Sancto*
  (30 chapters), the nine homilies of the Hexæmeron, all 366 numbered
  letters (in 356 rows — the source itself collapses three short groups of
  fragments into one division each), Hilary's twelve books of *De
  Trinitate* and three Psalm homilies, and John of Damascus's Exposition at
  14/30/29/27 chapters across its four books. Vol. 8's "Genealogical
  Tables" division is genuinely empty — a single scanned plate with no
  caption — and is dropped with nothing lost.

  Footnotes stayed on the majority convention for all three: `<note
  id,n,place>`, 10,836 notes, all balanced, none nested or self-closing,
  and every note of 60 characters or more searched for verbatim in the
  built text with zero matches.

  Vols. 10–14 close the series, and forced four more changes into the
  shared module. None changes any run in Vols. 1–9, which rebuild
  byte-identically:
  - **"Title Pages" is a title page.** Vols. 10 and 14 head their front
    matter with the plural, which the singular pattern missed, so both
    opened with a section of publisher's boilerplate.
  - **A container's own text is its own paragraphs.** `extractParagraphs`
    falls back to the bare text of a division carrying no `<p>` at all,
    which is right for a leaf and wrong for a container: the only thing
    between a container's opening tag and its first child is the printed
    heading. Vols. 10 and 11 hit the fallback sixty-eight times between
    them, every one a heading restating the division's own title, and
    Ambrose's *De Officiis* Book I came out with 51 chapters against the
    source's 50 and *De Mysteriis* with 11 against its 9.
  - **A section's own opening paragraphs are kept.** This batch's silent
    loss, though a small one. `resolveRun` is handed a div1's children and
    never sees what the div1 holds itself, so Vol. 10's two opening
    paragraphs were read by nothing — the editor's *Note on the Letters of
    St. Ambrose*, which is exactly the note the reader needs there: it
    says the sixteen letters printed are a selection out of the ninety-one
    the Benedictine editors count genuine.
  - **Repeated work titles qualified.** The chapter-level repair of Vols.
    4–6, applied to the works of a section. Vol. 14 prints a council's
    documents in the order the acts were read, so the extracts resume
    under an unchanged heading after each document quoted in full, giving
    Ephesus two works titled *Extracts from the Acts. Session I.
    (Continued).* and Chalcedon two of *…Session II. (Continued).*

  **Vol. 14 is a different kind of book** — canons and conciliar decrees,
  not authored prose — and was treated as a fresh discovery pass on the
  assumption that none of the chapter/homily/letter handling would apply.
  It needed no new depth model. The source lays it out as div1 = a council
  or a collection of local synods, div2 = one of its documents (a creed, a
  letter, an excursus, a session's extracts, or its collection of canons),
  div3 = a single canon with its notes — which is the same Section → Work
  → Chapter shape the other thirteen use, with the council in the slot an
  author takes elsewhere. Forcing a Council → Canon model on it would have
  flattened away the sessions, letters and definitions that sit beside the
  canons. Eleven of its thirteen council and synod sections read as
  container runs on the existing vote; the Fifth and Sixth Councils
  enacted no canons, so they have no subdivided document, read as flat
  runs, and their documents become chapters of one work. Same rule,
  different data.

  Counts were again checked against what each volume claims rather than
  only against dangling TOC rows. Every canon collection in Vol. 14 was
  verified canon by canon against the documented total — Nicaea I 20,
  Constantinople I 7, Ephesus 8, Chalcedon 30, Trullo 102, Nicaea II 22,
  Ancyra 25, Neocæsarea 15, Gangra 20, Antioch 25, Laodicea 60, Sardica
  20, Carthage 138 — each numbered I–N with no gaps or repeats. Leo's 173
  letters reconcile exactly across 167 rows, the source itself printing
  three ranges as one row each. Elsewhere: Ambrose's *De Officiis* at
  50/30/22 chapters, *De Mysteriis* at 9 and *Concerning Widows* at 15;
  Vincent's 33 chapters and three appendices; Cassian's twelve Books, 24
  Conferences and seven Books on the Incarnation; Gregory's Register Books
  I–VIII in Vol. 12 continuing as IX–XIV in Vol. 13; and Ephraim's hymn
  sets, whose own titles count them (19 on the Nativity, 15 for the
  Epiphany, seven in *The Pearl*, three Homilies).

  Four apparent shortfalls turned out to be the source's own and are
  recorded rather than repaired. Cassian's Institutes Book VI and
  Conferences XII and XXII hold one paragraph each, because the translator
  declined to render them ("We have thought best to omit altogether the
  translation of this book"). Leo's 48 sermons are a numbered selection
  out of 96. Chalcedon's canons run I–XXVIII, XXX, XXXI — the print
  edition skips the number XXIX under a heading calling the set "The XXX
  Canons". And Ephraim's Nisibene section has 47 divisions of which two
  are the editor's bracketed notes on hymns wanting, so it prints 45
  hymns where Gwynn's preface says forty-six; every division in the file
  is in the bundle and no hymn heading hides inside a sibling.

  Footnote conventions were audited per volume rather than assumed, and
  the batch splits: Vols. 10, 13 and 14 use `<note id,n,place>`, Vols. 11
  and 12 use `<note id,n>`. 10,077 notes across the five, all balanced,
  none nested or self-closing, and every note of 60 characters or more
  searched for verbatim in the built text with zero matches.

## Longer-term / exploratory

- **Further Chesterton titles, if their public-domain status is
  independently confirmed.** *St. Thomas Aquinas* (1933) and *The Catholic
  Church and Conversion* (1926). Neither is on Project Gutenberg as of the
  Chesterton build, and Aquinas sits close enough to the rolling US
  public-domain cutoff (published 1930 or earlier → public domain as of
  1 January 2026) that it must not be eyeballed. Pinned, not built:
  `assertGutenbergPublicDomain()` in `tools/chesterton/build.mjs` is the gate
  that decides either of them, not manual judgement.
- **Other public-domain Christian apologists** as candidates for the same
  `apologetics` category — which is why it is named for the genre rather
  than for Chesterton. A pinned, not-yet-built curation list, one title at a
  time, **each individually licence-checked** the same way Chesterton's four
  titles were:
  1. ~~**Thomas Aquinas — *Summa Contra Gentiles*.**~~ Built — see
     "Current". Pinned to Rickaby's 1905 *Of God and His Creatures*.
  2. **Blaise Pascal — *Pensées*.** His notes toward a planned "Apology for
     the Christian Religion." Project Gutenberg #18269 (W.F. Trotter
     translation) — a clean source needing no extra verification beyond the
     standard PD guard.
  3. **William Paley — *Evidences of Christianity*** (1794). Argument from
     design and historical evidence. Project Gutenberg #14780.
  4. **Joseph Butler — *The Analogy of Religion*** (1736). An 18th-century
     reply to deism. Project Gutenberg #53346.
  5. **John Henry Newman — *Apologia Pro Vita Sua*** (1864). His own
     intellectual/spiritual defense of his conversion — "apologia" is
     literally the title. Project Gutenberg #19690 and #22088 (two
     editions — pick one).
  6. **Simon Greenleaf — *Testimony of the Evangelists*** (1874). A Harvard
     law professor applying courtroom rules of evidence to the Gospel
     accounts — a distinct legal-evidentiary angle from the rest of this
     list. Public domain (author died 1853), but only found on archive.org
     so far, not Gutenberg — needs the same OCR-quality scrutiny Smith's
     Bible Dictionary got before its CrossWire module was chosen over the
     corrupted archive.org scan.
  7. **Frank Morison — *Who Moved the Stone?*** (1930). A resurrection-
     focused apologetic. Notable because it only entered US public domain in
     2026 under the rolling pre-1931 cutoff — right at the boundary rather
     than comfortably inside it, so the build-time PD guard matters more
     here than for the older titles above; confirm the exact edition/date
     before building against it.

  Each is a standalone `apologetics` source rather than a compound work —
  Chesterton's four titles are one author's coherent body of work, which is
  why they're bundled; these are seven separate authors and stand alone.

  **Not for this category — flagged separately.** Eusebius's *Praeparatio
  Evangelica* (Preparation for the Gospel, Gifford's 1903 translation) is a
  major ancient apologetic work not yet in the Library, but Eusebius already
  has a `patristic` volume (NPNF Series II Vol. 1, Church History/Life of
  Constantine) — so this belongs as an addition to the existing patristic
  collection, not a new `apologetics` entry. Pinned here only as a pointer,
  not scoped further.

  **C.S. Lewis is not a candidate**: most of his work is still in copyright,
  and no amount of wanting *Mere Christianity* on the shelf changes that.

- **Volumes IV–VI of the Philadelphia Edition.** Blocked on US copyright,
  not on effort — see the investigation below. Vol. III shipped; IV and V
  cannot be touched before **1 January 2027** and VI before
  **1 January 2028**.

### Luther Vols. III–VI — investigation findings (September 2026)

Recorded here because they are expensive to re-derive and easy to lose. The
edition-identity and copyright findings are settled; do not re-litigate them.

**One edition, one set.** Vols. III–VI are the same six-volume set as I–II —
one Library of Congress record (LCCN 15007839), one OCLC number (5262057),
the same editorial committee (Adolph Spaeth as organising chairman, Henry
Eyster Jacobs) and the same translator pool. The catalogue note repeated
across every record reads: *"Vols. III-VI have imprint: Philadelphia, Pa.,
A.J. Holman and The Castle press"*, and the title pages confirm it. **The
Castle Press is a printing partner, not a co-publisher and not a separate
edition** — the decisive evidence being that it never appears as copyright
claimant: every notice in III–VI reads "Copyright, 19xx, by A. J. Holman
Company" alone.

**"The Philadelphia Edition" is the reprint's name.** It is printed on the
*Muhlenberg Press* title page, not on the Holman/Castle Press original, which
carries no edition name at all. The name is still used for the series, since
that is how the set is generally known — but Vol. III's own title says
"Holman & Castle Press", and the Library's provenance note explains why.

**Per-volume copyright.** Not evenly spaced: I–II are 1915/1916, then a
fourteen-year gap, then III–VI in 1930–32.

| Vol. | Published | US public domain | Evidence |
|---|---|---|---|
| I | 1915 | yes | shipped |
| II | 1916 | yes | shipped |
| III | **1930** | **1 January 2026** — shipped | printed notice, read from the page image and corroborated by both control scans |
| IV | 1931 | 1 January 2027 | no renewal found (CCE 1958–59) |
| V | 1931 | 1 January 2027 | **copyright renewed** — CCE 1959, reg. A40377 (3 Jul 1931), renewal **R238530** (26 Jun 1959) |
| VI | 1932 | 1 January 2028 | no renewal found (CCE 1959–60) |

HathiTrust's independent rights review agrees on the shape: v.1 and v.2
`pdus`, v.5 `ic` (in copyright), v.3/v.4/v.6 `und` (undetermined). The
absence of a renewal for IV and VI is negative evidence from a third-party
transcription and is **not** treated as establishing public domain — it does
not need to be, since both clear on term expiry anyway on the dates above.

**Internet Archive's date metadata for this set is wrong.** Item
`worksofmartinlut03luth_0` is catalogued `date: 1915`; it is a 1930 book. The
1915 is the set-level date inherited from the shared record. Any future work
on IV–VI **must read the printed copyright notice**, not IA's fields — the
Vol. III gate does exactly this and refuses the metadata explicitly.

**OCR quality, measured not assumed.** Out-of-vocabulary rate against a
reference vocabulary built from the clean Gutenberg Vols. I–II (same
translators, same subject):

| Vol. | Tokens | OOV | Verdict |
|---|---|---|---|
| III | 152k | 4.3 % | good — shipped |
| IV | 134k | 4.4 % | good |
| V | 115k | 5.1 % | good |
| VI | 144k | **12.4 %** | degraded |

For III–V the out-of-vocabulary head is almost entirely legitimate — proper
nouns and end-of-line hyphenation splits. Vol. VI is three times worse, and
while some of that is inherent (it is Luther's *Liturgical Writings*, dense
with Latin and German), systematic character-class failure is confirmed on
sampled pages: `th→tli` (`tlie` ×68, `tliat` ×46), `ci→d` (`predsely`,
`dty`), and the running head "Luther's Liturgical Writings" read as
"Lumber's".

**Available source material.** The Internet Archive copies of IV, V and VI
scanned under `internetarchivebooks` are `access-restricted-item` (lending,
LCP DRM) and unusable. The only open scans are the Digital Library of India
copies — `in.ernet.dli.2015.75685` (IV), `in.ernet.dli.2015.58313` (V),
`in.ernet.dli.2015.180138` (VI). Note that DLI hosts material without regard
to US copyright; its presence is **not** evidence of public domain. Those
scans are ABBYY-era and carry no hOCR, only `_djvu.xml`; their line-level
segmentation merges marginal notes into body lines, though word-level
coordinates still separate cleanly.

**Recommended pipeline when they unlock.**

- **Vols. IV and V** — the Vol. III approach (`vol3-normalise.mjs` plus the
  shared builder) should carry over, but **re-OCR the page images with
  current Tesseract first** rather than consuming the ABBYY-era DLI text.
  Vol. III's own scan is a 2026 re-scan at 360 ppi with modern Tesseract, and
  that is most of why its margins segment as cleanly as they do.
- **Vol. VI** — re-OCR and re-assess before committing to anything. If a
  fresh OCR does not fix the quality, this falls to the Companion Bible
  hand-transcription pipeline (`tools/companion-bible-notes/`), which would be
  **the largest single transcription effort this project has taken on** —
  roughly 530 pages of liturgical material with interleaved Latin and German,
  hymn texts and rubrical formatting. That is a different kind of work order,
  not a bigger version of this one. Do not scope it as a follow-on.

- **Lenker's Luther commentary series** as a further `reformation` source.
  J. N. Lenker's translations (Genesis, the Psalms, and others, 1904 onward)
  are public domain and cover ground the Philadelphia Edition does not, but
  they are organised as **verse-by-verse Scripture commentary** rather than
  as collected treatises. That may well warrant a verse-keyed or
  footer-commentary treatment — closer to JFB than to the freeform pane the
  Philadelphia Edition uses — so it gets its own structure investigation
  when picked up, not an assumption that it matches the Luther brief.
  Individually licence-checked before import, like everything else here.

- **Other Reformation-era contemporaries of Luther**, individually
  researched rather than assumed as a group. Confirmed candidates, each
  its own future `reformation`-category source unless noted otherwise:
  1. **John Calvin — *Institutes of the Christian Religion*.** The
     obvious anchor alongside Luther. Two real translation candidates,
     both long PD: **Henry Beveridge's 1845 translation** (hosted on
     CCEL; generally the more polished, more commonly cited 19th-century
     English rendering) and **John Allen's 1813 translation** (Project
     Gutenberg #45001/#64392, revised through a "Sixth American
     Edition"). Beveridge is the likely pick for quality; Allen is the
     Gutenberg-native option if consistency with how Foxe and Luther were
     sourced matters more. A third, earlier option — Thomas Norton's 1561
     translation, the original English rendering, on CCEL — is the
     Rodkinson of this list: historically significant, archaic English,
     a curiosity rather than a primary reading copy.
  2. **John Calvin — *Commentaries*. — DONE**, see "Calvin's
     Commentaries" under Current. The category call flagged here was
     right and held: it shipped under `commentary`, not `reformation`,
     and did not drift by association with Calvin's other work. Two
     things this entry guessed wrong are worth keeping visible — it is
     48 of the 66 books, not "nearly the whole Bible", and it reads in
     the study footer beside JFB rather than in a pane.
     Its Arguments, Prefaces and Epistles Dedicatory now ship as their
     own Reformation work; see "Calvin's Arguments, Prefaces and
     Dedications" under Current.
  3. **Philip Melanchthon — *The Book of Concord* (Bente/Dau, 1921).**
     Melanchthon's two most significant primary works — the Augsburg
     Confession and its Apology, plus the Treatise on the Power and
     Primacy of the Pope — are contained in this compilation alongside
     Luther's catechisms and the Formula of Concord. Confirmed
     public-domain (publisher-declared, Concordia Publishing House,
     1921). See the separate Book of Concord implementation brief for
     the mixed-authorship compound-work structure — not duplicated here.
  4. **Huldrych Zwingli — *Selected Works of Huldrich Zwingli*. — DONE**,
     see "Huldrych Zwingli — Selected Works" under Current. Original entry:
     (trans.
     Samuel Macauley Jackson, 1901). Zwingli independently originated
     Reformation ideas in Zurich at roughly the same time as Luther, not
     as his follower. Confirmed public domain (explicitly marked so by
     the Online Library of Liberty, which hosts it; also on Internet
     Archive). Covers his major writings including the 67 Articles.
     Note: Jackson's edition may represent only the first of an intended
     larger series — confirm exactly what it covers before treating it
     as complete, rather than assuming parity with a finished collected
     works.
  5. **Heinrich Bullinger — *The Decades*. — DONE**, see "Heinrich
     Bullinger — The Decades" under Current. Original entry: (trans. H.I., ed. Thomas
     Harding, Parker Society, Cambridge, 1849–52, 4 volumes). Zwingli's
     successor in Zurich; the Decades were, by some measure, more widely
     circulated in England during the Reformation than Calvin's
     Institutes. Confirmed public domain, full text on Internet Archive.
     Incidental note: Bullinger is recorded as a relative of E. W.
     Bullinger, whose Companion Bible notes and appendixes are already in
     this Library — worth a line in the eventual provenance note, not
     load-bearing for the decision to include him.
  6. **John Knox — *The Works of John Knox*. — DONE**, see
     "Works of John Knox, Selected" and "Works of John Knox, ed. David Laing"
     under Current. Original entry: (ed. David Laing,
     1846–1864, 6–7 volumes). Wrote natively in English — no translation
     quality question at all, the same advantage Foxe has. Confirmed on
     Project Gutenberg (at least Vols. 1–2 digitized) and complete on
     CCEL. Includes *History of the Reformation in Scotland* and *The
     First Blast of the Trumpet Against the Monstrous Regiment of
     Women*.
  7. **William Tyndale — collected *Works*. — Vol. I DONE**, see "Works of
     William Tyndale, Vol. I" under Current; Vols. II–III open. Original
     entry: (ed. Rev. Henry Walter,
     Parker Society, 1848–1850, 3 volumes: *Doctrinal Treatises*,
     *Expositions and Notes*, *An Answer to Sir Thomas More's Dialogue*).
     Wrote natively in English. Confirmed public domain — 1848–1850
     Parker Society publication, no plausible copyright claim. **Source
     quality is the open question here, not PD status**: only Internet
     Archive page scans were found during this research pass, no clean
     transcribed-text source (unlike Zwingli/Bullinger/Knox, all found
     with usable transcriptions). This likely needs the same
     OCR-quality-assessment and coordinate-to-markup treatment Luther
     Vol. III required, not a straightforward fetch-and-parse — confirm
     with a real Phase 0b-style inspection before scoping any build,
     rather than assuming it matches the easier candidates on this list.

     **Phase 0b inspection (2026-09-26): confirmed an OCR build, Luther
     Vol. III class, somewhat harder.** Findings:
     - *No transcription exists.* Not on CCEL or Project Gutenberg (PG has
       only the 1526 New Testament and Genesis). Wikisource's Author page
       lists *Obedience*, *Wicked Mammon*, and *Practice of Prelates*, but
       *Obedience* is a single unsourced paragraph and the other two pages
       don't exist.
     - *Best scans:* the University of Toronto copies of all three volumes,
       `doctrinaltreatis00tynduoft` (Vol. I, 624 leaves),
       `expositionsnotes00tynduoft` (Vol. II, 366), and
       `tyndalesanswer00tynduoft` (Vol. III, 366). Emory, Princeton and Google
       copies exist as fallbacks.
     - *Body text is good:* sampled mid-volume passages read almost clean
       (occasional `phicketh`/`plucketh`, `aud`/`and`), and there are 954 and
       415 junk tokens in Vols. I and III respectively.
     - *The margin is the hard part, and it matters more than Luther's.*
       Tyndale's own glosses (marked `W. T.` by Walter), Walter's scripture
       references and his bracketed editorial footnotes all sit on the page.
       Unlike the Luther scans, the OCR merges each margin note *into the
       body line beside it*: line bboxes run x≈214→2290 against a body right
       edge of ≈2023. So segmentation must happen per word, not per line. On
       the sampled page (Vol. I leaf 195) word boxes split cleanly at the
       column edge. The margin text itself is badly damaged (`iiom. u.` =
       Rom. ii., `Rom. vin.` = Rom. viii., `m'eai. w. T.`), so Luther's
       resolve-or-drop citation rule would be essential here, and the roman-numeral chapter
       repairs are new work.
     - *Format split:* Vols. I and III have hOCR (what
       `tools/luther/vol3-normalise.mjs` reads). Vol. II has only
       `_djvu.xml` and ABBYY, so it needs a second geometry reader or an
       adapter.
     - *Editorial apparatus to exclude or attribute:* Walter's biographical
       notice and introductory notices are 1848–50 and PD, so rights aren't
       the issue. They just aren't Tyndale, and need labelling the way the
       CCEL per-block rule does.
     **Verdict: worth building, one volume at a time.** Most of the KJV
     New Testament is Tyndale's wording, and much of this edition
     attaches to Scripture: book prologues, and running expositions of
     Matthew 5–7 and 1 John. So it fits `sources → books → entries`
     better than the freestanding treatises on this shelf.
     **Order:** Vol. I first (hOCR, so the Luther reader carries over;
     book prologues, *Obedience*, *Wicked Mammon*). Then Vol. II (the
     expositions, the best fit for the study footer, but they need the
     `_djvu.xml` reader). Vol. III (*Answer to More*, polemic) is
     optional. Next step: a per-word margin splitter over Vol. I,
     measured against a few dozen hand-checked pages. If the glosses
     can't be recovered reliably, reconsider: either ship body text only
     (losing much of the value) or rank Tyndale behind cheaper candidates.

     **Margin-splitter result (2026-10-10, `tools/tyndale/`):** the
     geometry works and the existing OCR doesn't. On four hand-checked
     Vol. I leaves (100, 195, 196, 450) the per-word splitter found all 21
     printed notes at the right height. But only about 1 of the 16 topic
     glosses and 1–2 of the 5 citations are legible. The notes are set
     two lines per body line, and the OCR dropped or merged every second
     note line. IA's ABBYY output has the same damage, since the hOCR was
     derived from it. So the glosses need fresh reading from the page
     images; body text from the existing OCR is fine. **Open decision:**
     (a) re-OCR only the located margin crops with a locally installed
     Tesseract, quality unknown until tried; (b) transcribe the margin
     crops by hand/vision, as `tools/companion-bible-notes/` does
     (accurate; the splitter locates 1,747 notes on 588 Vol. I leaves); or
     (c) body text only.

     **Tesseract trial (2026-10-10): option (a) works.** The same four
     margins were cropped from the full-resolution page images (2574 ×
     4134, the hOCR's own coordinates) and run through Tesseract 5 LSTM
     (`tesseract.js`, `eng`, PSM 6, no upscaling: 2× upscaling scored
     worse). All 21 notes now read, and all 5 citations are exact
     (`1 Cor. iii.`, `Rom. ii.`, `Matt. xxviii.`, `Matt. xviii.`,
     `Eph. iii.`). Of ~190 note words, ~12 are wrong. Half of those are
     the small-caps `W. T.` mark (`WwW. bs`, `We Es`, `Were.`). That's a
     fixed token at a note's end whose only alternative is `Ant. ed.`, so
     it is repairable by pattern. The rest are scattered glyph errors
     (`hearing` → `Deane`, `doc-` → `doe-`, `bringeth` → `bringzth`, one
     `of` → `0`). Luther's body-vocabulary check would catch most of
     them, and `PSM 11` read `hearing` correctly, so a second pass could
     settle disagreements. **Next step:** fold this into `split.mjs`: crop
     each located note, OCR it, repair `W. T.`/`Ant. ed.`, and
     vocabulary-check the gloss text. Then measure on a fresh sample of
     leaves that weren't used to tune it.

     **Pipeline measured (2026-10-10, `tools/tyndale/split.mjs`).** Built
     as planned, plus two-inset reading (3 px and 10 px; the gutter is too
     narrow for one) and book-name validation of citations. Tuned on the
     4 trial leaves plus a seeded sample of 24. Then measured on a second
     seeded sample of **20 untouched leaves** (95 108 119 129 222 262 299
     302 303 309 375 382 384 403 449 497 503 512 522 566), every note
     checked against the scan:
     - 93 printed notes; 24 outputs flagged for hand reading (**~26%**).
       About 6 of those are false alarms (`Matt. v. & x.` and `John i.`
       tripping the gloss checks; `birth-poison`, a real compound; one
       speck).
     - **4 silent errors (~4%)**, wrong but unflagged: `Jaw` for "law"
       (a real word, so the vocabulary check passes it), `py` for
       "plainly" (two letters, below both checks), one `W. T.` mark left
       as `We. Te` (OCR junk in the body vocabulary made it look like
       words), and one note split in two with correct text.
     - Recurring flagged causes: spaces the print itself squeezes out
       (`Godrequireth`, `throughJesus`, `restis`), real words the body
       text never uses (`utterer`, `professors`, `commodity`), and
       several adjacent citations merged into one line.
     **Against the decision rule** ("switch to reading every image if more
     than about 1 in 5 notes is flagged"), this lands just over the line.
     Cheap, general fixes would likely bring it under. These are: split
     joined words that segment into body vocabulary; fix the citation
     false alarms; flag words that occur rarely in the body (catches
     `Jaw`); flag unknown two-letter words (catches `py`). But any such fix
     needs a third untouched sample to measure honestly. Hand-reading the
     flagged notes is still roughly a quarter of the work of reading every
     note, though most leaves with notes will need opening for at least
     one.

     **Fixes and third sample (2026-10-10).** Added all four fixes, plus a
     flag for stray symbols. Tested only against sample 2, where they
     caught every silent error and cut flags from 29 to 25 lines. Then the
     code was frozen and measured on a third seeded sample of **20
     untouched leaves** (12 92 126 130 140 143 197 230 238 242 339 347 421
     437 439 440 477 521 586 603), every note checked against the scan:
     - Leaf 12 is the table of contents. The body-column finder accepted
       an 84 px "column" and produced noise. All of it was flagged, but a
       build needs a body-width sanity check to skip such pages. Excluded
       below.
     - 89 printed notes on the other 19 leaves: 58 correct and unflagged,
       22 flagged with a real error, 4 flagged though correct. **Flagged
       ~29%.**
     - **5 silent errors (~5.6%)**, all of new kinds the sample-2 fixes
       didn't anticipate: two notes merged into one, where "Ant. ed."
       broke across lines so the first note never closed; `80` for "so";
       `drive eth` for "driveth" (both halves are words); and `Matt. vi.
       & vii.` split, losing the "&". There was also one orphaned `W. T.`
       entry.
     **Conclusion: the OCR route measures at ~25–30% flagged and ~4–6%
     silently wrong across two untouched samples.** That's over the agreed
     1-in-5 line. Each round of fixes removed the errors it targeted and
     met new ones of similar frequency. More importantly, a ~5% silent
     error rate means every note would need proofreading against the scan
     before shipping anyway. **Recommendation:** read every note from the
     image, the way the Companion Bible notes are done, but use this
     pipeline's output as the draft. Then each note is checked and
     corrected rather than typed from scratch, and the splitter supplies
     each note's position. The body text from the hOCR is unaffected by
     this decision.

     **Vol. II assessed (2026-10-10).** `split.mjs --vol 2` reads the
     Toronto scan's DjVu XML (`expositionsnotes00tynduoft`; IA has no hOCR
     for it). Its word boxes match the served page images to within 1 px
     (checked on ~70 words on each of leaves 120 and 300), even though the
     DjVu page box is larger than the image. 340 of 362 leaves have a body
     column; ~1,109 notes located.
     - *Body text:* reads clean in the passages sampled during the first
       Tyndale research pass, with no non-Latin junk tokens. Same verdict
       as Vol. I.
     - *Margin draft: much weaker than Vol. I.* On a seeded sample of 12
       leaves (44 66 117 190 235 264 272 325 337 348 352 354), Tesseract
       produced 59 note fragments and flagged 32 (54%). Four leaves were
       checked against the scan (44, 190, 264, 352): about 7 of 19 notes
       came out right. Causes: the scan is grey, low-contrast, 400 ppi, and
       the reverse side's notes show through as faint ghost text, which
       fragments notes and adds junk lines. One silent error was a wrong
       chapter (`Gal. i.` for "Gal. ii."), the worst kind for a Bible app.
     - *No better scan.* The Google copy (`expositionsandn00waltgoog`) is
       785 × 1258 px, far too small. The India copy
       (`india.history.resource.40518`) is the same printing, crisp and
       bitonal but 300 ppi; a one-page test read its notes no better.
     - The joined-word repair wrongly split a correct word the body never
       uses (`vainest` → `vain est`). Under proofreading that's caught, but
       repairs must be shown to the proofreader, never applied silently.
     **Verdict:** Vol. II is buildable on the same plan as Vol. I (body from
     IA OCR, every note read from the image), but its OCR draft saves
     little. Expect to transcribe most of its ~1,100 notes, not correct
     them. Order unchanged: Vol. I first.

     **Vol. I marginal notes proofread (2026-10-10):**
     `tools/tyndale/vol1.notes.txt` holds all 2,112 notes, every one read
     against the page image. The notes are keyed by IA leaf and y-position,
     so each can be placed beside its body line. 775 are marked `W. T.`,
     270 `Ant. ed.`, one `M. B.`, and the rest carry no mark. Three things
     the draft or splitter missed came out only by reading every page:
     notes on 4 leaves the splitter called margin-less (found by measuring
     margin ink), notes on 2 of the 38 leaves it skipped entirely (found on
     contact sheets), and one wrong attribution the draft invented (leaf
     516). A consistency pass found no open continuations, malformed marks
     or impossible chapter numerals. **Next:** the Vol. I body text,
     segmented into its treatises and prologues. Then a build that
     attaches each note to the paragraph it sits beside (`entry_notes` or
     headings, decided with the schema). The book prologues could anchor
     to their books.

  **Investigated and found too thin to be a real candidate yet:**
  **Martin Bucer** (Strasbourg, hugely influential on both Calvin and the
  English Reformation) has much thinner and more scattered English
  translation coverage than the names above — closer to the Loci
  Communes situation than to Zwingli/Bullinger/Knox. Not pinned as a
  numbered candidate; would need its own dedicated research pass before
  being treated as viable.

  **Investigated and explicitly declined:** Melanchthon's *Loci
  Communes* — his foundational systematic theology, not covered by the
  Book of Concord above — has no complete public-domain English
  translation at any edition (1521/1535/1543/1559) that could be found.
  Every modern scholarly translation (Manschreck 1965, Preus 1992,
  Christian Preus 2014) is in-copyright. The closest Reformation-era
  material, a 1548 partial translation of a different, shorter work
  (*The Justification of Man by Faith Only*), survives only as
  unrestored page scans and doesn't cover the actual Loci Communes.
  Declined for now, not silently dropped — same standard as the
  Yerushalmi brief's "stop and report rather than proceed on a maybe."

  Each candidate above gets its own implementation brief and its own
  license/structure verification when picked up — this list records
  research findings, not build authorization.

- **Talmud commentary & study aids.** Documented, not built. Five tiers,
  cheapest first:
  1. *Guides and introductions* (Darkhei HaTalmud, Mevo HaTalmud,
     Steinsaltz's *Introductions to the Babylonian Talmud*). Freeform
     reference works in their own pane, TOC-driven, cross-linked from a
     tractate's opening the way Bullinger's appendix cross-references work
     today. No new schema — the cheapest tier by a wide margin. Sefaria
     already shelves these under Bavli → Guides.
  2. *Classical line-by-line marginalia* (Rashi, Tosafot). **Not** a
     commentary pane: extend **Parallel View** so Rashi/Tosafot read beside
     the Talmud text the way translations read beside each other today. That
     requires generalising scroll/selection sync to key on the Talmud's own
     `position_ref` (daf/amud) instead of canonical verse — the same seam
     that made Structure diagrams opt out of scroll sync, approached from the
     opposite side. The structural work is the sync generalisation, not the
     import.
  3. *Modern topical commentaries* (Rav Shagar's *Ahevukha Ad Mavet*, *Beur
     Reuven* on Bava Kamma, Hauptman's *Rereading the Rabbis*, Soloveitchik's
     *Reshimot Shiurim*, *Daf Shevui*). Selective rather than systematic —
     these cover particular tractates, not the whole Talmud — so: freeform
     works with cross-reference links into specific passages, added one at a
     time, **each individually licence-checked**. An open-ended curation
     list, the same shape as the additional-translations item below, and
     subject to the same caveat: the Talmud's CC BY-NC exception covers the
     Steinsaltz translation only and extends to nothing here automatically.
  4. *Steinsaltz's own explanatory expansions.* The Talmud already ships with
     commentary woven into it: Sefaria marks Steinsaltz's added explanation
     apart from the literal Gemara translation with `<b>` markup, and
     `build.mjs` strips it, so the two currently read as one undifferentiated
     text (see the "Known limitation" in the Current entry above). That makes
     this the same problem as tiers 1-3 — telling commentary apart from the
     primary text — except the commentary is already inside the bundle being
     shipped rather than a separate work, so there is nothing to source or
     licence-check. Fix means capturing the `<b>` span boundaries during the
     build (they are being discarded, not lost — `htmlToText` still has them
     at strip time) into an additive table in the `strongs_words` /
     `entry_notes` mould, then rendering the distinction — a subtle inline
     style, not a separate pane. Follow-on work once the commentary-tiers
     approach is actually being built, not a blocker for the base translation.
  5. *Guggenheimer's footnotes on the Yerushalmi.* The same shape as tier 4,
     and the larger loss of the two: the Jerusalem Talmud bundle drops
     roughly a third of its characters at build time because Guggenheimer's
     commentary arrives as footnotes spliced into the middle of the
     translated sentence (see the "Known limitation" in the Current entry
     above). Unlike Steinsaltz's expansions, these are not inline
     alternatives to the primary text but genuine notes — they have a natural
     home in `entry_notes`, anchored to the paragraph they interrupt, with no
     need to render an inline distinction at all. `tools/yerushalmi/build.mjs`
     already isolates each note exactly (`stripFootnotes` walks `<i>` depth to
     find the span it is discarding), so the capture side is close to free;
     the work is the notes UI, which is why this is pinned rather than built.
     Doing it would also make the Yerushalmi the first Library source to use
     `entry_notes` for anything other than Strong's data.
- **Mishnah and Midrash Rabbah** as further `rabbinic`-category sources. The
  category was introduced as an umbrella for exactly this, so each should be
  a bundle and an importer, not a schema change. Licence checked per work —
  do not assume the Talmud's exception carries over.
- **Talmud verse-citation linkage.** Connect the Talmud's own citations of
  specific Bible verses into the Bible study side, using the Sefaria
  Talmud↔Tanakh link data already captured to `tools/talmud/links.json`
  during the build. Explicitly a *different* feature from the
  commentary-on-Talmud work above: this points from a Bible verse out to the
  Talmud, not from the Talmud out to its commentators. Surfaced as small
  footnote-style markers on the affected verse — the same visual weight as
  `entry_notes`' `°` markers — rather than a JFB-style systematic strip
  under every verse: the citation density is far too uneven across the canon
  for that pattern to fit — the captured data has Leviticus drawing 6,357
  links and Obadiah 9, a ~700x spread, with the Torah taking two thirds of
  the total and long stretches elsewhere drawing almost nothing.
- **Additional Bible translations in more languages.** The Library ships
  four languages today (English, Arabic, Russian, Chinese) and the intent is
  to keep widening that. The groundwork is done rather than the work itself:
  `sources.language` is now canonically an ISO 639-1 code with `language.ts`
  owning the code↔name mapping, and the Library panel already groups Bibles
  into collapsible per-language sections and filters on language — so adding
  a translation is a manifest entry, not a UI change.
  Which languages and which translations remains an open, ongoing list
  rather than a fixed scope: every candidate needs its own public-domain
  check per edition (modern revisions are frequently still in copyright even
  where an older translation in the same language is free), and that check
  is the actual work. In keeping with the note at the top of this file,
  nothing here is a commitment to a particular language or timeline.
  Septuagint candidates (Brenton, Thomson, Swete, Rahlfs) are audited in docs/SEPTUAGINT-AUDIT.md.
- Original-language (Greek/Hebrew) tooling — explicitly out of scope for v1,
  may be worth revisiting once the core reading/study experience is solid.
- A defined, versioned import/export format for notes and freeform texts, so
  personal data can move between installs without going through SQLite
  directly.
- macOS/Linux packaging (currently only built/tested on Windows).
- Accessibility pass (keyboard navigation throughout, screen-reader labeling).

## Explicit non-goals (unchanged from v1)

- No cloud sync or multi-device support — single desktop, single user.
- No telemetry.
- No marketplace, no paid/premium content, no license-key flows. The Library
  downloader is a curated list of free public-domain texts, not a store.
- No arbitrary user-submitted module uploads without manual license review.
