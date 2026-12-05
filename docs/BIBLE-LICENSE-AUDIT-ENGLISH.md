# English Bible translations — license & source audit

Research only. Nothing here has been applied to `src/library.ts`, any importer,
the seed or the manifest. All URLs below were fetched on **2026-12-05**
(abbreviated "acc." where repeated). Samples were fetched into a scratch
directory outside the repo and treated as untrusted data; no code from them
was run.

There is no `docs/BIBLE-LICENSE-AUDIT.md` (foreign-language audit) in the
repo, so this report sets its own table format.

Already in the Library (not re-proposed): KJV, BBE, ASV, BSB, YLT, Darby,
Douay-Rheims (Challoner), Geneva 1599, JPS 1917, KJV Apocrypha.

## 1. Summary

| Edition | Verdict | Best source | Format | Guard string |
|---|---|---|---|---|
| World English Bible, 66 books (`engwebp`) | **CLEARED** | eBible.org `engwebp_usfx.zip` | zipped USFX | translations.csv row `engwebp`: `title` = `World English Bible`, `Copyright` = `public domain` |
| WEB British Edition, 66 books (`engwebpb`) | **CLEARED** | eBible.org `engwebpb_usfx.zip` | zipped USFX | row `engwebpb`: `title` = `World English Bible British Edition`, `Copyright` = `public domain` |
| World Messianic Bible (= Hebrew Names Version) (`engwmb`) | **CLEARED** | eBible.org `engwmb_usfx.zip` | zipped USFX | row `engwmb`: `title` = `World Messianic Bible`, `Copyright` = `public domain` |
| WEB Classic with Deuterocanon (`eng-web`), WEBBE with DC (`eng-webbe`) | **CLEARED-WITH-CAVEAT** (DC books don't fit the Bible pane's canon) | eBible.org | zipped USFX | row `eng-web`: `DCbooks` = `15`, `Copyright` = `public domain` |
| Open English Bible (`engoebus` / `engoebcw`) | **CLEARED-WITH-CAVEAT** (incomplete OT: 17 books) | eBible.org `engoebus_usfx.zip` | zipped USFX | row `engoebus`: `Copyright` = `public domain`, `OTbooks` = `17`; CrossWire `DistributionLicense=Creative Commons: CC0` |
| Webster's Bible 1833 | **CLEARED** | scrollmapper `Webster.json` (or eBible `engwebster`) | scrollmapper-json | `"translation": "Webster: Webster Bible"` |
| Rotherham, Emphasised Bible (1902) | **CLEARED-WITH-CAVEAT** (emphasis marks lost; text not spot-checked beyond Gen 1:1) | scrollmapper `Rotherham.json` | scrollmapper-json | `"translation": "Rotherham: The Emphasised Bible by J. B. Rotherham"` |
| Leeser Tanakh 1853 | **CLEARED-WITH-CAVEAT** (OT only; Psalm titles inside v1) | eBible.org `englee_usfx.zip` | zipped USFX | row `englee`: `Copyright` = `public domain`, `sourceDate` = `2019-10-25` |
| Noyes 1869 (Job–Malachi + NT) | **CLEARED-WITH-CAVEAT** (22 OT books only) | eBible.org `engnoy_usfx.zip` | zipped USFX | row `engnoy`: `OTbooks` = `22`, `NTbooks` = `27`, `Copyright` = `public domain` |
| Tyndale NT (1534) | **CLEARED-WITH-CAVEAT** (NT only, original spelling) | eBible.org `engtnt_usfx.zip` | zipped USFX | row `engtnt`: `NTbooks` = `27`, `OTbooks` = `0`, `Copyright` = `public domain` |
| English Revised Version (1881/1885, eBible "1895 with Apocrypha") | **UNVERIFIED** (life+70 for the reviser committee not established) | eBible.org `eng-rv_usfx.zip` | zipped USFX | row `eng-rv`: `title` = `Revised Version with Apocrypha (1895)` |
| Wycliffe (full, c.1395) | **REJECT** (maintainer decision 2026-12-05: not worth the residual risk; unlicensed transcription chain — see §3.12) | CrossWire / scrollmapper `Wycliffe.json` | scrollmapper-json | — |
| Wycliffe portions (Pentateuch + Gospels) | **REJECT** (maintainer decision 2026-12-05: not worth the residual risk; same Fedosov transcription as the full text — see §3.12) | eBible.org `engWycliffe` | zipped USFX | row `engWycliffe`: `OTbooks` = `5`, `NTbooks` = `4` |
| American King James Version | **REJECT** (maintainer decision 2026-12-05: not worth the residual risk; unexplained CrossWire "Copyrighted" label, no clean source, low value — see §3.12) | BibleCorps GitHub (`p.sfm/`) | USFM (no importer) | front matter `Public Domain on November 8, 1999` |
| Smith's Literal Translation / Julia Smith 1876 | **REJECT** (no structured PD source found) | — | — | — |
| Ferrar Fenton | **REJECT** (no structured source; 1922 edition UNVERIFIED) | — | — | — |
| Coverdale 1535 | **REJECT** (no structured source in priority list) | — | — | — |
| Great Bible 1539 | **REJECT** (no source found) | — | — | — |
| Bishops' Bible 1568/1602 | **REJECT** (no source found) | — | — | — |

## 2. Sources reached

- eBible.org master catalogue: <https://ebible.org/Scriptures/translations.csv> (acc. 2026-12-05). Every eBible row cited below comes from this file (fields `Copyright`, `title`, `OTbooks`, `NTbooks`, `DCbooks`, `swordName`, `sourceDate`).
- eBible detail pages: `https://ebible.org/find/details.php?id=<id>` for `engwebp`, `engwebpb`, `eng-web`, `engwmb`, `eng-rv`, `engwebster`, `englee`, `engnoy`, `engtnt`, `engWycliffe`, `engoebus` (acc. 2026-12-05).
- CrossWire module configs: <https://www.crosswire.org/ftpmirror/pub/sword/raw/mods.d.tar.gz> (431 `.conf` files, acc. 2026-12-05). Fields quoted verbatim.
- scrollmapper listing: <https://api.github.com/repos/scrollmapper/bible_databases/contents/formats/json>; first 500 bytes of each relevant JSON via HTTP range from `raw.githubusercontent.com` (acc. 2026-12-05). Repo README: MIT license for the repo.
- thiagobodruk listing: <https://api.github.com/repos/thiagobodruk/bible/contents/json> (acc. 2026-12-05).

### Cross-cutting findings

- **scrollmapper inherits CrossWire.** Each JSON's `translation` field is
  `<CrossWire module name>: <CrossWire Description>` (e.g. `"AKJV: American King
  James Version"`), so the license of a scrollmapper file is whatever the
  CrossWire module's `DistributionLicense` says, not the repo's MIT license.
- **thiagobodruk is not a trustworthy license source for new English
  additions.** Its `json/` folder includes `en_esv.json`, `en_niv.json`,
  `en_nasb.json`, `en_nlt.json`, `en_csb.json` (all copyrighted), alongside
  `en_web.json`, `en_webbe.json`, `en_wmb.json`. A repo that mixes these
  cannot vouch for the provenance of any one file. Don't use it for anything in
  this batch.
- **No scrollmapper/CrossWire module exists for WEB, WEBBE, WMB/HNV, Leeser,
  English Revised Version, Fenton, Smith, Coverdale, Great Bible or Bishops'**
  (grep across all 431 confs). The WEB family is eBible-only in our priority list.
- Project Gutenberg search returned **no records** for "julia smith bible"
  and "fenton bible", and no Webster Bible
  (<https://www.gutenberg.org/ebooks/search/?query=…>, acc. 2026-12-05).

## 3. Per-candidate evidence

### 3.1 World English Bible family

**Identity.** Public-domain modern English revision of the ASV, by Michael
Paul Johnson / eBible.org. The current eBible editions are all dated in
`translations.csv` with `sourceDate` 2026-11-24 and SWORD names from the
2025 build (`engweb2025eb`, `engweb2025peb`, `engwebbe2025peb`, `engwmb2025eb`).
The eng-web copyright page says: "This is the 2020 stable text edition of
the World English Bible", with only typo fixes after that. worldenglish.bible
(acc. 2026-12-05) says the Classic text is "stable" and the **WEB Updated
is still open to well-justified language updates**.

| eBible id | What it is | OT/NT/DC |
|---|---|---|
| `eng-web` | WEB Classic, US spelling, "Yahweh", with Deuterocanon | 39/27/15 |
| `engwebu` | WEB Updated, "LORD", with DC | 39/27/15 |
| `engwebp` | "World English Bible": `engwebu` minus DC ("otherwise identical to the World English Bible Updated") | 39/27/0 |
| `eng-webbe` / `engwebpb` | British Edition with / without DC | 39/27/15 and 39/27/0 |
| `eng-web-c` | Catholic book set | 37/27/9 |
| `engwmb` / `engwmbb` | World Messianic Bible (US / British) | 39/27/0 |

- **HNV = WMB.** The `engwmb` detail page says it "has also been called the
  World English Bible: Messianic Edition and the Hebrew Names Version". One
  candidate, not two.
- **Deuterocanon.** worldenglish.bible says the DC/Apocrypha "is derived from the
  Revised Version Apocrypha and the Brenton translation of the Septuagint".
  That puts it on the same PD footing.

**Legal basis.** Not a term-of-copyright case. It is a public-domain
dedication by the rights holder. From `engwebp` copyright page
(<https://ebible.org/engwebp/copyright.htm>, acc. 2026-12-05): "The World
English Bible is in the Public Domain. That means that it is not
copyrighted." US and life+70 tests don't apply. Both pass trivially because
there is no claimed copyright. CrossWire has no WEB module to cross-check.

**Trademark.** The same page says: "World English Bible" is a Trademark of
eBible.org … if you CHANGE the actual text … you not call the result the
World English Bible any more." worldenglish.bible: permission to use the name
"only to identify faithful copies". **Effect on us:** we may use the name as
long as the imported text is a faithful copy. Dropping USFX footnotes
(`\f … \f*`) and cross-references is a formatting change, not a text
change, but that's my reading, not the publisher's. See Open Questions. WMB carries its own
trademark ("World Messianic Bible" is a Trademark), with the same terms.

**Digital source.** `https://ebible.org/Scriptures/engwebp_usfx.zip`.
A HEAD request returned 200 with 3,316,213 bytes (acc. 2026-12-05). Transcription
is by the publisher itself, so there are no third-party markup restrictions. Also offered:
`_usfm.zip`, `_vpl.zip`, `_readaloud.zip`, SWORD module zip.

**Content fit.** Protestant 66 for `engwebp`/`engwebpb`/`engwmb`. Standard
English (KJV-style) versification. Samples (`https://ebible.org/engwebp/GEN01.htm`,
`PSA023.htm`, `JHN03.htm`, acc. 2026-12-05) map 1:1 onto our book/chapter/verse
keys. Psalm 23's "A Psalm by David." is a heading, not v1. Inline footnotes
carry Hebrew (Gen 1:1 note on "Elohim"), so the importer must strip `\f` notes or
route them to `entry_notes`. Modern spelling works well with full-text search.
Strong's alignment: none, since WEB is not tagged and `strongs_words` is KJV-keyed.

**Import.** Needs a new **shared eBible USFX importer** (unzip + parse
`<book id>`, `<c id>`, `<v id>`, drop `<f>`/`<x>`), plus `ebible.org` in the
Tauri HTTP capability scope. One importer serves every eBible item in this
report: WEB, WEBBE, WMB, OEB, Leeser, Noyes, Tyndale NT, Wycliffe portions,
RV, and Webster.

**Guard.** Fetch `https://ebible.org/Scriptures/translations.csv` at build
time and hard-fail unless the row with `translationId` = `engwebp` has
`title` == `World English Bible`, `Copyright` == `public domain`,
`OTbooks` == `39`, `NTbooks` == `27`, `DCbooks` == `0`. Use the same pattern per id
(table above). Additionally assert the zip's text contains
`World English Bible is in the Public Domain` if the copyright notice ships
inside the USFX, which I did not verify (see Open Questions).

**Verdict.** `engwebp`, `engwebpb`, `engwmb`: **CLEARED**. DC variants:
**CLEARED-WITH-CAVEAT** (DC books need the extra-biblical/apocrypha path, like
`en_kjv_apocrypha`).

### 3.2 Open English Bible (OEB)

- **Dedication:** openenglishbible.org (acc. 2026-12-05) says "The OEB is
  under a Creative Commons Zero licence - that is, it is in the public domain".
  GitHub `openenglishbible/Open-English-Bible` shows a `CC0-1.0 license`
  LICENSE file (acc. 2026-12-05). CrossWire `oeb.conf`/`oebcth.conf` say
  `DistributionLicense=Creative Commons: CC0`. eBible `engoebus` says
  `public domain`. All four agree.
- **Completeness:** current release is **2025.6** ("NT, Psalms and some OT
  books"; Genesis added Dec 2025). eBible row: `OTbooks` 17, `NTbooks` 27,
  `sourceDate` 2026-10-30. The text is still being written, so it will change.
- **Basis:** README says NT is edited from the PD Twentieth Century New
  Testament, and the OT from PD translations by McFadyen, Kent and Moffatt.
  I did not independently verify those base texts' status. CC0 covers the
  OEB editors' own contribution only.
- **Fit:** US and Commonwealth spelling editions. The samples (Gen 1, Ps 23 with a
  section heading, John 3) map cleanly. A partial OT means most OT chapters
  will be absent in the pane.
- **Scrollmapper `OEB.json`:** Genesis 1 verses are empty strings (range
  fetch, acc. 2026-12-05), so that file is an older, pre-Genesis build. Don't use it.
- **Guard:** `translations.csv` row `engoebus`, `Copyright` == `public domain`
  and `OTbooks` >= `17`. Pin and assert the release by the repo `VERSION` file
  if the GitHub route is used instead.
- **Verdict:** **CLEARED-WITH-CAVEAT** (incomplete OT, moving text).

### 3.3 Smith's Literal Translation (Julia E. Smith, 1876)

One work under two names. No evidence of a distinct "Smith's Literal" text.
Julia Evelina Smith (27 May 1792 – 6 March 1886). She published the work as *The Holy Bible …
translated literally from the original tongues*, Hartford: American
Publishing Company, 1876 (<https://en.wikipedia.org/wiki/Julia_E._Smith>, acc.
2026-12-05). US test: pass (1876). Life+70: expired 1956. **The work is PD.**

**Sources:** not on eBible (no row in translations.csv), CrossWire (only
`smith.conf`, which is *Smith's Bible Dictionary*), scrollmapper, thiagobodruk
or Gutenberg ("No records found"). Wikisource search gave no transcription. archive.org
has only scans/OCR (`holybiblecon00smit`, `holybiblecontai00smitgoog`,
`julia-e.-smith-1876-the-holy-bible`, via advancedsearch, acc. 2026-12-05).
Raw OCR is not a trustworthy verse-keyed text. I did not check modern-spelling or
reformatted editions further because no structured base exists.

**Verdict: REJECT** (for now; it would need a verse-keyed PD transcription to appear).

### 3.4 American King James Version (AKJV)

- **Compiler's own statement** (CrossWire `akjv.conf` About field): "I am
  hereby putting the American King James version of the Bible into the public
  domain on November 8, 1999. Michael Peter (Stone) Engelbrite".
- **Same conf file:** `DistributionLicense=Copyrighted; Free non-commercial
  distribution`. `TextSource=https://github.com/BibleCorps/ENG-B-AKJV2018-pd-PSFM`.
- That GitHub URL (acc. 2026-12-05) now shows a repo titled
  `ENG-B-AKJV2023-PD-Engelbrite`, a later 2023 edition with restored pilcrows
  and paragraphs. Its README excerpt fetched did not restate the license.
- **Conflict:** the PD dedication and the CrossWire license field disagree,
  and the edition has moved (1999 → 2018 → 2023). I'm not picking a winner.
- **Worth adding?** It's a word-substitution update of the KJV that keeps the KJV
  grammar. Scrollmapper Gen 1:1 is identical to the KJV. The marginal value next to KJV +
  WEB + Webster is low.
- **Verdict: NEEDS-SIGN-OFF.** Not recommended.

### 3.5 Webster's Bible (1833)

Noah Webster, *The Holy Bible … in the Common Version, with Amendments of the
Language*, New Haven: Durrie & Peck, 1833. Webster died 28 May 1843
(<https://en.wikipedia.org/wiki/Noah_Webster>, acc. 2026-12-05). US: pass.
Life+70: expired 1913.

- CrossWire `webster.conf`: `DistributionLicense=Public Domain`. The About field
  reproduces the 1833 title page and says the e-text was made by Mark Fuller in 1991–92 and marked
  "PUBLIC DOMAIN". No added restriction.
- eBible `engwebster`: `public domain`, 39/27/0. Samples Gen 1, John 3 map
  cleanly (acc. 2026-12-05).
- scrollmapper `Webster.json`: `"translation": "Webster: Webster Bible"`.
  This uses the existing `scrollmapper-json` format, and its host is already allowed.
- **Don't substitute `RWebster.json`** ("Revised Webster Version (1833)",
  built from Wikisource, which marks its own transcription "incomplete"). Its Gen
  1:1 reads `In thebeginning`.
- Fit: KJV versification, KJV-like spelling, so full-text search behaves like the KJV.
- **Verdict: CLEARED.**

### 3.6 English Revised Version (NT 1881, OT 1885, Apocrypha 1894/5)

Wikipedia (<https://en.wikipedia.org/wiki/Revised_Version>, acc. 2026-12-05):
NT 1881, OT 1885, Apocrypha 1894. The infobox gives "Copyright: Public domain". The work is distinct from the
ASV (1901), which differs e.g. in "Jehovah" vs "the LORD".

- eBible `eng-rv` "Revised Version with Apocrypha (1895)", 39/27/14,
  copyright page: "The Revised Version of the Holy Bible is in the Public
  Domain. Copy freely." Samples Gen 1, Ps 23 (title in heading), John 3 map
  cleanly.
- **US test:** pass (pre-1931).
- **Life+70 / UK:** the RV was a committee work owned by the Oxford and
  Cambridge University Presses. I found no fetched source showing it falls under
  the Crown prerogative/letters patent that covers the KJV. I also could not
  establish the death year of the last surviving reviser, which a
  joint-authorship life+70 test would need. **UNVERIFIED**, not guessed. If
  added, its `licenseDetail` should mirror the KJV entry's form and state the
  UK position once it's established.
- No CrossWire/scrollmapper module, so this is eBible-only.
- **Verdict: UNVERIFIED** (life+70/UK basis).

### 3.7 Rotherham's Emphasised Bible

Joseph Bryant Rotherham (1828–1910). NT *Critically Emphasised* 1872, OT 1902;
Wikipedia also lists "(1902) The Emphasized Bible (1906, revised 1922)"
(<https://en.wikipedia.org/wiki/Joseph_Bryant_Rotherham>, acc. 2026-12-05).
Wikisource's copy is a 1916 Standard Publishing reprint bearing "Copyright,
1897, by Joseph Bryant Rotherham"
(<https://en.wikisource.org/wiki/The_Emphasised_Bible>, acc. 2026-12-05).

- **Edition:** CrossWire `rotherham.conf` About: "originally published by
  Samuel Bagster and Sons in **1902**. The electronic text is by Larry Nelson".
  `DistributionLicense=Public Domain`. So the 1902 complete Bible, which incorporates
  the 1897 NT. The 1922 revision is not PD-relevant for us because it's also pre-1931, but it
  is a different text and must not be swapped in silently.
- US: pass. Life+70: expired 1980.
- scrollmapper `Rotherham.json`: `"translation": "Rotherham: The Emphasised
  Bible by J. B. Rotherham"`. Gen 1:1 "In the beginning, God created the
  heavens and the earth." I fetched only the first 500 bytes. Ps 23 and John 3 are not spot-checked.
- Caveat: Rotherham's emphasis signs and typographic marks don't survive plain
  text.
- **Verdict: CLEARED-WITH-CAVEAT.**

### 3.8 Leeser's Jewish Bible (1853)

Isaac Leeser (12 Dec 1806 – 1 Feb 1868)
(<https://en.wikipedia.org/wiki/Isaac_Leeser>, acc. 2026-12-05). US: pass.
Life+70: expired 1938.

- eBible `englee`: "Isaac Leeser Tanakh", `public domain`, 39/0/0, SWORD
  name `englee1853eb`. Samples: Gen 1 maps cleanly. **Ps 23 puts the
  superscription inside v1** ("“A psalm of David.” The Lord is my shepherd"),
  so verse numbering follows English/KJV, not Hebrew, at least for Ps 23. I
  didn't check the other Hebrew/English versification divergences (e.g. Mal 4, Joel 3).
- No CrossWire module. eBible-only.
- **Verdict: CLEARED-WITH-CAVEAT** (OT only; full versification audit
  needed against JPS 1917, which is already in the Library).

### 3.9 Noyes

George Rapall Noyes (1798–1868)
(<https://en.wikipedia.org/wiki/George_Rapall_Noyes>, acc. 2026-12-05).
CrossWire `noyes.conf`: "translation of the Greek New Testament of
Tischendorf … published in 1869 by the American Unitarian Association. The Old
Testament portion is limited to the books of Job through Malachi."
`DistributionLicense=Public Domain`, `TextSource=http://www.zefania.de/`. I didn't
separately confirm the year of the OT portions (published earlier, in parts) beyond
these sources.

- eBible `engnoy` "The Holy Bible, translated into English by George Noyes
  (1869)", `public domain`, 22/27/0. Gen 1 404s (as expected). Ps 23 and John 3
  map cleanly.
- scrollmapper `Noyes.json` has empty strings for Genesis, so it pads
  missing books. Prefer eBible.
- Italics mean emphasis, not supplied words. Brackets hold translator comments (conf About).
- **Verdict: CLEARED-WITH-CAVEAT** (partial OT).

### 3.10 Ferrar Fenton

Ferrar Fenton (1832–1920). Complete Bible 1903, "with revisions published
until 1910" (<https://en.wikipedia.org/wiki/Ferrar_Fenton>, acc. 2026-12-05).
None of my fetched sources mention a **1906** or **1922** edition, so those are
**UNVERIFIED**. archive.org has a 1903 scan (`holybibleinmoder31unse`), a 1938
printing (`holybibleinmoder0000unse`) and LibriVox audio under the PD Mark. Wikipedia says it
"continues to remain in print" (Destiny Publishers). **Any modern reprint's
typesetting or editorial changes are a separate question.** US: pass for the 1903–1910 editions.
Life+70: expired 1990.

No eBible, CrossWire, scrollmapper or Gutenberg text. **Verdict: REJECT** (no
trustworthy structured source).

### 3.11 Pre-KJV lineage

| Work | Completeness | Digital text | Spelling | License of digital text |
|---|---|---|---|---|
| **Wycliffe** | Full (OT+Apocrypha+NT) at Wikisource and CrossWire. eBible has **Pentateuch + Gospels only** (5 OT + 4 NT; Ps 23 404s) | CrossWire `wycliffe.conf` "John Wycliffe Bible (c.1395)", `Versification=Vulg`, `Lang=enm`, rebuilt 2017 from Wikisource with 299 notes added. eBible `engWycliffe` | Original Middle English ("In the bigynnyng God made of nouyt heuene and erthe") | **CrossWire: `Creative Commons: BY-SA 4.0`. eBible: `public domain`. Wikisource marks the work PD but its footer licenses site text CC BY-SA.** Conflict reported, not resolved |
| **Tyndale** | NT complete. OT: only the Pentateuch and Jonah were published (Wikisource / CrossWire About) | eBible `engtnt` "The Tyndale New Testament (**1534**)", 0/27/0. CrossWire `tyndale.conf` "(1525/1530)" = 1525/6 NT + 1530 Pentateuch, from Wikisource | Original spelling ("Ther was a man of the pharises named Nicodemus") | eBible `public domain`. CrossWire `Public Domain`. **Edition conflict:** eBible says 1534 revised NT, CrossWire says 1525/1526 NT |
| **Coverdale** | Full Bible 1535 | Wikisource `Bible_(Coverdale)` only (work tagged PD; site footer CC BY-SA). No eBible/CrossWire/scrollmapper | Original (long-s "Pſal.") | No structured verse source in the priority list |
| **Great Bible** | — | <https://en.wikisource.org/wiki/Bible_(Great)> → 404. Not in eBible/CrossWire/scrollmapper | — | None found |
| **Bishops' Bible** | — | <https://en.wikisource.org/wiki/Bible_(Bishops)> → 404. Not in eBible/CrossWire/scrollmapper | — | None found |

The 1382 (Early) vs 1395 (Later) Wycliffe question: CrossWire and eBible both
say "c.1395" (Later Version). Wikisource titles its page "1380s". I didn't verify which
manuscript tradition the Wikisource transcription follows.

**Search/Strong's behaviour:** original orthography ("heuene", "vnto",
"Iesus", u/v and i/j interchange, long-s) means a modern-spelling query
("heaven", "Jesus") finds nothing, so search is effectively per-text only.
Strong's alignment doesn't apply: `strongs_words` are KJV-keyed, and our model
must not regenerate text from tags anyway. Wycliffe uses Vulgate versification
(Psalm numbering offset, 3/4 Kings, Paralipomenon), so it **does not map
onto our canonical keys** without a versification map. Tyndale (KJV
versification per CrossWire) maps. I found **no modern-spelling edition** with a checked
license for any of these.

Verdicts: Wycliffe full — **NEEDS-SIGN-OFF** (BY-SA). Wycliffe eBible portions —
**CLEARED-WITH-CAVEAT** (9 books, Middle English, Vulgate-origin numbering
needs checking). Tyndale NT (eBible) — **CLEARED-WITH-CAVEAT** (NT only,
original spelling, 1534 vs 1526 identity noted). Coverdale, Great, Bishops' —
**REJECT** (no trustworthy structured source).

### 3.12 Follow-up: are the AKJV and Wycliffe conflicts real? (2026-12-05)

**Maintainer decision, 2026-12-05: both are rejected.** The licence
conflicts turned out not to be real, but the AKJV still has an unexplained
"Copyrighted" label on its only usable source, and the Wycliffe text comes
through a transcription chain with no stated licence. Neither is worth the
risk for the little they'd add. Don't re-propose either without new
evidence. The verdicts below record the reasoning as it stood before the
decision.

All sources fetched 2026-12-05.

#### AKJV: not a real conflict. Every statement from the rights holder says public domain.

| Source | What it says |
|---|---|
| CrossWire `akjv.conf`, `About` field | Engelbrite's own words: "I am hereby putting the American King James version of the Bible into the public domain on November 8, 1999", plus "You may use it in any manner you wish: copy it, sell it, modify it". |
| Same file, `DistributionLicense` | `Copyrighted; Free non-commercial distribution` |
| CrossWire's build script (<https://gitlab.com/crosswire-bible-society/akjv>, `akjv2mod.sh`, commits 2023-10-31 and 2023-12-24) | Hardcodes that same field next to the same PD `About` text. The project README is GitLab's unedited template. No reason for the field is given anywhere. |
| CrossWire tracker (REST search for "AKJV", 5 issues) | MOD-182 is a typo report. MOD-354 says the module was "sent by original Author Michael Peter (Stone) Engelbrite". No issue discusses the licence. |
| Current upstream, BibleCorps GitHub (`ENG-B-AKJV2018-pd-PSFM`, front matter `ENG[B]AKJV2018[PD]00-FRT.p.sfm`, `\rem Version 2023.1223`) | `\id FRT … Public Domain on November 8, 1999`. It repeats the 1999 dedication word for word, adds "You can’t copyright it or prevent others from using it", and lists revisions from 2009 to 2018 by the same author. Every one of the 68 source files is named `…[PD]…`. The repo has no LICENSE file, and the README makes no licence statement. |
| Internet Archive `americankingjamesversion` (creator Engelbrite) | Tagged with the Public Domain Mark 1.0. A third party uploaded it in 2023, so this is weak supporting evidence only. |
| Internet Archive `eng-b-akjv-2020-print-text` | 2020 print edition. No licence field. |
| americankingjamesversion.com, akjv.org | Not reachable (connection failed). |

**Conclusion.** The only "Copyrighted" claim is a distributor metadata field.
Nothing backs it up, and it contradicts the `About` text in the same file.
Everything from the rights holder, up to the 2023 revision, says public
domain, and the dedication includes a permissive fallback ("use it in any
manner you wish"). I could not find out *why* CrossWire set the field. A
plausible but **unverified** guess is that it's a conservative default for a
module sent in by its author.

**Remaining caveats**
- Two named helpers, Tye Rausch and Eve Engelbrite, made no dedication of
  their own. The dedication is made by Michael Peter Engelbrite alone.
- Source: scrollmapper `AKJV.json` is built from the CrossWire module, so it
  carries the contested label. A clean route would read the BibleCorps USFM
  directly, which needs a USFM importer we don't have.
- Value: a word-for-word vocabulary update of the KJV adds little next to
  KJV + WEB + Webster.

**Verdict stays NEEDS-SIGN-OFF**, but now for source and value reasons, not
for the licence.

#### Wycliffe: not a contradiction. The two labels cover different things.

The full chain, from CrossWire's `wycliffe.conf` `About` field and the
Wikisource talk page (<https://en.wikisource.org/wiki/Talk:Bible_(Wycliffe)>):

1. **The Middle English text** (Later Version, c.1395). Public domain by age.
   Wikisource's work page carries the template "is in the public domain
   worldwide" and the category `PD-old`.
2. **Sergej Fedosov's transcription** on his Slavic Bible site (now
   defunct; snapshots from 2001 to 2010). It replaced the letter yogh with
   "y", added verse numbers (medieval manuscripts have none), and included
   299 inline notes for the Pentateuch and Gospels. **I found no licence
   statement for it.**
3. **Wesley Center Online.** The Wycliffe page is gone (my guessed URL
   returned 404). The site only has a general footer, "Copyright ©
   1993-2016 … All Rights Reserved", and I couldn't tell whether it was
   meant to cover the PD texts it hosted.
4. **Wikisource.** Its policy says "Unless otherwise noted, all user
   contributions … are released under … CC BY-SA 4.0", and the Wycliffe
   page *is* otherwise noted, as public domain. The talk page records that
   the 299 notes were copied in from Fedosov in 2017 (by David Haslam), not
   written by Wikisource editors.
5. **CrossWire `Wycliffe` v2.x (2017).** Built from Wikisource. Its `About`
   field says "The text is available under the Creative Commons
   Attribution-ShareAlike License", which is Wikisource's site-wide footer
   wording. Its `DistributionLicense` was set to match.
6. **eBible `engWycliffe`.** Nine books: GEN, EXO, LEV, NUM, DEU, MAT, MRK,
   LUK, JHN (confirmed in the zip, 2026-12-05). `copr.htm` says "Public
   Domain". The book set matches CrossWire's v1.0 (2002), which came
   straight from Fedosov, not through Wikisource.

**Conclusion.** CrossWire's CC BY-SA applies Wikisource's site-wide default
to a page that Wikisource itself marks as public domain. eBible's "public
domain" describes the same medieval text. The two labels don't actually
disagree about the text. The real open point sits earlier in the chain:
Fedosov's transcription and the Wesley Center copy have no stated licence.
In the US, a faithful transcription of a public-domain text generally gets
no new copyright, but that is a legal judgement for you to make, and other
countries may treat it differently. Fedosov's verse numbering and the
inline notes are the parts with any claim to new authorship.

**Verdict.** Full Wycliffe stays **NEEDS-SIGN-OFF**, now because of the
transcription chain, not the BY-SA label. The eBible portions have the same
Fedosov origin, so they carry the same residual question. Their PD label is
only cleaner in that it doesn't pass through Wikisource. The value problems
are unchanged: 9 books, Middle English spelling, and Vulgate-origin
versification.

## 4. Recommended order (CLEARED / CLEARED-WITH-CAVEAT)

1. **Webster 1833.** Uses the existing `scrollmapper-json` path, no new host. Easiest.
2. **Rotherham 1902.** Same path. Spot-check Ps 23 and John 3 first.
3. **Build the shared eBible USFX importer** (unzip + USFX, `ebible.org` added to
   the HTTP scope). Then the **eBible group** all reuse it:
   1. World English Bible (`engwebp`)
   2. WEB British Edition (`engwebpb`)
   3. World Messianic Bible / HNV (`engwmb`)
   4. Leeser Tanakh (`englee`), after a versification check against JPS 1917
   5. Noyes (`engnoy`), partial OT
   6. Open English Bible (`engoebus`), partial OT, moving text
   7. Tyndale NT (`engtnt`)
4. WEB with Deuterocanon. DC books would go through the extra-biblical path, like
   the KJV Apocrypha.

## Implementation note (2026-12-05)

Webster, WEB (`engwebp`), WEBBE (`engwebpb`) and WMB (`engwmb`) are now in
`src/library.ts`, via the new `ebible-usfx` format (`src/ebibleUsfx.ts`).
Findings from the real downloads:

- **The guard lives in the zip.** Each `_usfx.zip` ships `copr.htm`, so
  the install-time check asserts a phrase from it (`expectCopyright`). That
  answers open question 3.
- **The "66-book" zips aren't 66 books.** `engwebp` and `engwebpb` also
  contain the deuterocanon (TOB…4MA, DAG), front matter (FRT) and a
  glossary (GLO), although `translations.csv` says `DCbooks` 0. The
  importer keeps only the 66 canonical USFM codes and fails if any is
  missing.
- **Verse counts.** Each edition parses to 31,098 verses. Verses the WEB
  keeps only as footnotes (e.g. Luke 17:36, Acts 8:37, Acts 15:34) are
  empty and skipped, and Romans 16:25–27 sits at 14:24–26.

### Second batch (2026-12-05)

Added: Leeser (`englee`), Noyes (`engnoy`), Open English Bible (`engoebus`)
and Rotherham (scrollmapper). The eBible importer now takes a
`requireBooks` list for partial texts. The copyright guard matches against
`copr.htm` with tags stripped, because these three pages only print
"Public Domain" under the edition title. Each guard pins the two together,
e.g. `The Isaac Leeser Tanakh (Jewish Bible) Public Domain`.

- **Leeser versification:** compared with the KJV verse keys, only four
  differ. Joshua 21:36–37 are absent from the Masoretic text, and 1 Sam
  20:43 and 1 Kgs 22:54 are quirks of the bundled KJV seed. eBible numbers
  the verses the English way and keeps Leeser's Hebrew number inline in
  parentheses, e.g. "(51:4)", so notes and highlights land on the right
  verses.
- **Noyes, OEB, Rotherham:** their verse keys match the KJV apart from
  verses the critical Greek text omits (Acts 8:37, 1 John 5:7…). Rotherham
  parses to 66 books and 31,086 verses. Ps 23 and John 3 read correctly,
  and his comma-pauses survive.
- **On hold:** Tyndale NT and the WEB deuterocanon. The Wycliffe portions
  and the AKJV were rejected (see §3.12).

## 5. Proposed manifest entries (text only, NOT applied)

CLEARED items only. Field shapes follow `LibraryEntry` in `src/library.ts`.
`format: 'ebible-usfx'` does not exist yet. It's the proposed new importer.

```ts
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
  id: 'en_web',
  title: 'World English Bible',
  language: 'en',
  type: 'bible',
  category: 'bible',
  license: 'public domain',
  licenseDetail: 'Dedicated to the public domain by eBible.org. “World English Bible” is a trademark of eBible.org, used here for an unaltered copy of the text.',
  format: 'ebible-usfx', // proposed
  url: 'https://ebible.org/Scriptures/engwebp_usfx.zip',
},
{
  id: 'en_webbe',
  title: 'World English Bible (British Edition)',
  language: 'en',
  type: 'bible',
  category: 'bible',
  license: 'public domain',
  licenseDetail: 'Dedicated to the public domain by eBible.org. “World English Bible” is a trademark of eBible.org, used here for an unaltered copy of the text.',
  format: 'ebible-usfx', // proposed
  url: 'https://ebible.org/Scriptures/engwebpb_usfx.zip',
},
{
  id: 'en_wmb',
  title: 'World Messianic Bible (Hebrew Names Version)',
  language: 'en',
  type: 'bible',
  category: 'bible',
  license: 'public domain',
  licenseDetail: 'Dedicated to the public domain by eBible.org. “World Messianic Bible” is a trademark, used here for an unaltered copy of the text.',
  format: 'ebible-usfx', // proposed
  url: 'https://ebible.org/Scriptures/engwmb_usfx.zip',
},
```

## 6. Open questions for the maintainer

1. **WEB trademark and footnote stripping.** Does importing without footnotes,
   cross-references and section headings count as "changing the text"? My reading
   is no, but it's a judgment call. Alternatively, keep footnotes as
   `entry_notes`.
2. **WEB variant choice.** Use `engwebp` ("LORD", 66 books) or `eng-web` Classic
   ("Yahweh", stable 2020 text, DC included)? The Classic text is the one
   eBible calls frozen. `engwebp` derives from WEB Updated, which is "still
   open to … language updates". The guard would catch the title/counts, not
   wording changes.
3. **eBible guard location.** I verified the `translations.csv` fields. I did
   not unzip a USFX archive, so I don't know whether the copyright text ships
   inside it. Decide whether the build script asserts against the CSV, the
   zip, or both.
4. **English Revised Version, UK/life+70.** Who owns the RV in the UK
   (University Presses vs Crown), and the last reviser's death year. Needs a
   documented source before it can clear.
5. **Decided 2026-12-05: reject Wycliffe (full and portions).** Wycliffe BY-SA vs PD. Followed up in §3.12. The two labels have
   different scopes, so they don't contradict each other. What's left is a
   transcription chain with no stated licence (Fedosov → Wesley Center).
   Are you comfortable treating a faithful transcription of a medieval text
   as public domain?
6. **Decided 2026-12-05: reject the AKJV.** Followed up in §3.12. The rights holder says public domain
   everywhere, and CrossWire's "Copyrighted" field has nothing behind it.
   Still suggest dropping it for low value, unless you want a USFM importer
   for the BibleCorps source.
7. **OEB base texts.** CC0 covers OEB's work. Should we independently confirm
   the underlying McFadyen/Kent/Moffatt texts before adding?
8. **Partial texts.** Is a translation with 9–22 books acceptable in the Bible
   pane (empty chapters), or should partial texts wait for a "portions" UI?

## 7. Reached / not reached

**Reached:** eBible.org (catalogue CSV, detail pages, copyright pages, chapter
HTML, zip HEAD), worldenglish.bible, CrossWire raw `mods.d.tar.gz`,
scrollmapper (GitHub API + raw range reads), thiagobodruk (GitHub API),
openenglishbible.org, GitHub (OEB, BibleCorps AKJV), Wikipedia (author and
edition pages), Wikisource (Coverdale, Tyndale, Wycliffe, Webster's Revision,
Emphasised Bible), Project Gutenberg search, archive.org advancedsearch.

**Not reached:** `https://www.americankingjamesversion.com/` and
`https://www.akjv.org/` (connection failed, HTTP 000). AKJV claims rest on the
CrossWire conf and GitHub only. Wikisource `Bible_(Great)`, `Bible_(Bishops)`
and `The_Holy_Bible_(Julia_E._Smith)` returned 404 at those titles. I didn't
try other title guesses. The Unbound Bible and the Online Parallel Bible Project were not
consulted, so any text they host is unassessed.
