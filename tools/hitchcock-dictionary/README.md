# Hitchcock's Bible Names Dictionary — bundle builder

Builds `public/library/reference/hitchcock.json`, the bundled copy of
**Hitchcock's Bible Names Dictionary** that installs from the Library's
"Dictionaries" section and reads in the study footer's Dictionary tab. Shared
SWORD helpers, including the zLD parser, live in `tools/shared/sword.mjs`.

```
node build.mjs            # uses raw/Hitchcock.zip if cached
node build.mjs --refetch  # force a fresh download
```

## Provenance

| Field  | Value |
| ------ | ----- |
| Text   | CrossWire SWORD module **Hitchcock** v2.0, 2022-06-04 (`DistributionLicense: Public Domain`, `TextSource: CCEL`) |
| Source | https://www.crosswire.org/ftpmirror/pub/sword/packages/rawzip/Hitchcock.zip |
| Work   | Proper-names dictionary from Roswell D. Hitchcock, *Hitchcock's New and Complete Analysis of the Holy Bible* (1869) — public domain |

The module was built from the CCEL text, so comparing it against CCEL
(https://www.ccel.org/h/hitchcock/bible_names/) catches conversion errors
only. CCEL is never merged in or used as a substitute.

## Module notes (v2.0)

- `zLD`, zlib blocks, UTF-8, TEI: `entryFree n=`, `def`. ASCII only.
- 2,616 index records: no `@LINK` aliases, no empty bodies.
- Every name and meaning matches CCEL's 2,623 lines, except
  `Nebushasi_hahban` (CCEL), which the module spells `Nebushasi-hahban`.
- **Seven names are merged into the record before them** as bare text plus
  their own `<def>`: Aijeleth-Shahar (in AIATH), Caleb-Ephratah, El-elohe-
  Israel, Pahath-Moab, Perez-Uzza, Phalti Palti, Shiloh (name of a city).
  The build splits them back out, for 2,623 entries.
- AHIHUD and IBNEIAH have two `<def>`s with no name between them; they are
  joined as one meaning.
- ABEL, ELI, NOAH and RAHAB appear twice each (different people/places);
  all ship.
- VOPHSI ends with CCEL's "There are no entries for W/X/Y" lines, which are
  dropped. There are no W, X or Y names.

## Guards

The build fails on: a license other than Public Domain or a cipher key; any
undecodable index record; any alias or skipped record; bare text inside a
record other than the seven known merged names; fewer than 2,600 entries; an
empty entry; any markup or entity left in the output.
