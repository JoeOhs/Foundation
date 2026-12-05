# Easton's Bible Dictionary — bundle builder

Builds `public/library/reference/easton.json`, the bundled copy of
**Easton's Bible Dictionary** (M. G. Easton, 1897) that installs from the
Library's "Dictionaries" section and reads in the study footer's Dictionary
tab. Shared SWORD helpers live in `tools/shared/sword.mjs`.

```
node build.mjs            # uses raw/Easton.zip if cached
node build.mjs --refetch  # force a fresh download
```

## Provenance

| Field  | Value |
| ------ | ----- |
| Text   | CrossWire SWORD module **Easton** v2.0.1 (`DistributionLicense: Public Domain`, `TextSource=CCEL`) |
| Source | https://www.crosswire.org/ftpmirror/pub/sword/packages/rawzip/Easton.zip |
| Work   | M. G. Easton (1823–1894), *Illustrated Bible Dictionary*, 3rd ed., Thomas Nelson, 1897 — public domain |

The illustrations are not in the module and are not sourced elsewhere.

## Module notes (v2.0.1)

- `zLD` driver, zlib-compressed blocks, UTF-8, TEI markup
  (`entryFree`, `title`, `p`, `ref`, `foreign` only).
- 3,963 index records, all articles: no `@LINK` aliases, no empty or
  introduction records. KADESH and SALMON each have two distinct articles
  under the same headword; both ship.
- Some `osisRef` attributes are wrong (entry "A" tags "11" as Gen 1:11 where
  Rev 1:11 is meant). Only the visible reference text ships, so this does
  not reach the app.
- No headwords start with X.

## Guards

The build fails on: a license other than Public Domain or a cipher key; any
index record that cannot be decoded; any `@LINK` alias (none exist, so one
appearing needs a decision); fewer than 3,900 articles; an article that is
empty after cleanup; any markup or entity left in the output. It prints the
record accounting (articles + aliases + skipped = total).

## Output shape

Same as `smiths.json`:

```
{ metadata: { title, license_note, source_url },
  letters: [ { letter: "A", entries: [ { word: "AARON", text: "…" } ] } ] }
```
