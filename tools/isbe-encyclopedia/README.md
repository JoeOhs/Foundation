# International Standard Bible Encyclopedia — bundle builder

Builds `public/library/reference/isbe.json`, the bundled copy of **The
International Standard Bible Encyclopedia** (James Orr, general editor) that
installs from the Library's "Dictionaries" section and reads in the study
footer's Dictionary tab. Shared SWORD helpers, including the zLD parser, live
in `tools/shared/sword.mjs`.

```
node build.mjs            # uses raw/ISBE.zip if cached
node build.mjs --refetch  # force a fresh download
```

## Provenance

| Field  | Value |
| ------ | ----- |
| Text   | CrossWire SWORD module **ISBE** v2.2, 2009-09-07 (`DistributionLicense: Public Domain`; no `TextSource` line) |
| Source | https://www.crosswire.org/ftpmirror/pub/sword/packages/rawzip/ISBE.zip |
| Work   | *The International Standard Bible Encyclopedia*, James Orr (1844–1913), general editor; Howard-Severance, Chicago, 1915 — public domain |

**Edition.** The module's About lists Orr, Nuelsen, Mullins, Evans and
"Melvin Grove Kyle … Revising Editor". Kyle's post belongs to the 1929
revision; he is not on the 1915 masthead. Its "1844-1913 ed." is Orr's
birth and death years. Every passage sampled against the 1915 volume 1
scans (archive.org `the-international-standard-bible-encyclopedia-volume-1`)
matches the 1915 text, but the 1929 revision left most articles unchanged,
so the exact printing is **not determined**. Both are public domain in the
US. The Bromiley revision (Eerdmans, 1979 onward) is a different work and is
never used as a source, supplement or correction.

## Module notes (v2.2)

- `zLD`, zlib blocks, UTF-8, TEI: `entryFree`, `p`, `lb/`,
  `hi rend=underline|italic|bold`, `ref target|osisRef`. No `<title>`.
- 9,380 index records: no `@LINK` aliases, no duplicate headwords. 31
  records are a headword with an empty `<p></p>` (AMNON, DUALISM, PAUL,
  VOYAGE AND SHIPWRECK OF, …); the build skips and lists them, so 9,349
  articles ship. Short "See X" articles (e.g. "A": See ALEPH; ALPHABET)
  ship as ordinary entries.
- **Greek and Hebrew appear only in transliteration.** Orr prints the
  original script before each transliteration (ABIB: אביב, 'abhibh); the
  module keeps only the transliteration, throughout. A few transliterations
  are also damaged in the source (`¦` for a lost vowel mark, `ø` for a
  degree sign, `>` in HUL's "ew>yaquq"). Nothing is sourced elsewhere.
- About 40 tables are already flattened in the source to one paragraph per
  row, with columns run together (GENEALOGY's lists).
- A `|` or `||` opening a paragraph is a source layout marker and is
  dropped.
- Scripture references use Online Bible abbreviations ("Ge", "Le", "Ac");
  some references carry shifted visible text (LOVE: "f; Heb 11:6").

## Guards

The build fails on: a license other than Public Domain or a cipher key; any
index record that cannot be decoded; an alias whose target is missing or is
itself an alias; any skipped record; more than 31 empty-body records; fewer
than 9,300 articles; any markup or entity left in the output.

## Output shape

Same as `smiths.json` and `easton.json`:

```
{ metadata: { title, license_note, source_url },
  letters: [ { letter: "A", entries: [ { word: "AARON", text: "…" } ] } ] }
```
