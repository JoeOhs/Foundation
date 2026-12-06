# Septuagint audit — Brenton, Thomson, Swete (and why not Rahlfs)

Research only. Nothing in `src/library.ts`, any importer, the seed or the
manifest was changed. All URLs below were fetched on **2026-12-05**; samples
were pulled into a scratch directory outside the repo and inspected as data
(no code from them was run).

Standing rules applied: each edition checked on its own; anything not clearly
PD or CC0 is NEEDS-SIGN-OFF; the Talmud's CC BY-NC exception (and the
Yerushalmi's CC BY) is not precedent.

## 1. Summary

| Candidate | Verdict | Best source | Format | Guard string |
|---|---|---|---|---|
| **Brenton, English** (Bagster; eBible text from the 1870 diglot) | **CLEARED-WITH-CAVEAT** | eBible `eng-Brenton` — <https://ebible.org/Scriptures/eng-Brenton_usfx.zip> | eBible USFX (zip) | `copr.htm` contains `Translation of the Greek Septuagint into English by Sir Lancelot Charles Lee Brenton` **and** `Published in 1851, and now in the Public Domain.` |
| **Brenton, Greek** (the Greek printed in Brenton's diglot) | **CLEARED-WITH-CAVEAT** (pairing) | eBible `grcbrent` — <https://ebible.org/Scriptures/grcbrent_usfx.zip> | eBible USFX (zip) | `copr.htm` contains `The Greek Septuagint with Apocrypha, compiled by Sir Lancelot C. L. Brenton` |
| **Thomson** (1808, Jane Aitken, Philadelphia) | **REJECT** (for now) | none complete; best partial is GitHub `jackvandrunen/thomson-septuagint` (PDM, about 10 of ~39 books) | USFM / OSIS | n/a |
| **Swete, Greek** (Cambridge UP, 1887–94 and later editions) | **NEEDS-SIGN-OFF** | no PD/CC0 transcription found; nearest are CC BY-SA 4.0 (`nathans/lxx-swete`, `Sollupulo/Swete-1909-LXX`) and GPL-3.0 (`eliranwong/LXX-Swete-1930`) | plain text / CSV | n/a (would be `Swete` + edition line, see §4.6) |
| **Rahlfs / Rahlfs-Hanhart / CCAT** | **REJECT** (recorded exclusion) | — | — | — |

The goal (a PD English LXX paired with a PD Greek text) is met by **Brenton
English + Brenton Greek from eBible**, not by Swete. The two files share a book
list, chapter counts and (to within 21 verses out of about 28,600) a verse grid.

## 2. Per-candidate evidence

### 2.1 Brenton's English Septuagint

**Edition identity.**
- Sir Lancelot Charles Lee Brenton, 16 Feb 1807 – 13 Jun 1862
  ([Wikipedia API extract](https://en.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&format=json&titles=Lancelot_Charles_Lee_Brenton)).
  Wikipedia says the English was first released in 1844.
- Internet Archive holds the editions in the publisher's own run
  ([search](https://archive.org/advancedsearch.php?q=creator%3A%28Brenton%29+AND+septuagint&fl%5B%5D=identifier&fl%5B%5D=title&fl%5B%5D=date&fl%5B%5D=publisher&rows=30&output=json)):
  1844 *The Septuagint version of the Old Testament*, London, S. Bagster and
  Sons (`septuagintversi01brengoog`). 1879 Bagster, "Greek and English in
  parallel columns" (`septuagintversio1879bren`). c.1900 Bagster *…Old
  Testament and Apocrypha: with an English translation…* (`septuagintversio1900bren`).
  Zondervan reprints 1970, 1971 and 1980.
- **The digital text's base.** eBible's own errata book (`XXC` inside the zip)
  says the text "corrects a number of errors found in the 1870 printed diglot
  edition of Brenton's English text", checked against the 1844 text for the OT
  and against the Authorized Version for the Apocrypha, "which Brenton adapted".
  The 1844 preface inside the zip says the translation was made "from the
  Vatican text (Valpy's edition)".
- **Date conflict, reported and not resolved.** eBible `copr.htm` and
  `metadata.xml` say 1851. The eBible errata says the base is the 1870 diglot.
  CCEL's work page (<https://www.ccel.org/ccel/brenton/lxx.html>) says
  "published in 1870". Wikisource labels its copy 1879. Wikipedia says 1844.
  Every one of these dates is pre-1931 and before Brenton's death, so the
  conflict doesn't affect the licence. It does matter for the label we show.
- **Never substitute:**
  - *The Apostles' Bible* (Paul W. Esposito, 2002–2004), a revision of Brenton.
    CrossWire `ab.conf`: `DistributionLicense=Copyrighted; Permission to
    distribute granted to CrossWire`.
  - eBible `eng-lxx2012` and `eng-uk-lxx2012`. Both are marked PD, but they are
    modernised ("with some language updates"), and eBible's description dates
    their base "1885". That is a different text.
  - eBible `englxxup`, the Updated Brenton. Its spelling and names are
    modernised by Adam Boyd under "CC0 Public Domain dedication on language
    updates … in 2020", for example ESG 1:1 "Mordecai the son of Jair" where
    Brenton has "Mardochæus the son of Jairus". It is cleared as CC0, but it is
    not Brenton's text. Possible alternative, see Open Questions.
  - `curran-gehring/modern-brenton-septuagint` (GitHub, CC0) is a "de-thee" of
    englxxup. Not checked further.

**Legal basis.**
- (a) US: published 1844, 1851 and 1870, all before 1931, so PD in the US.
- (b) Life+70: Brenton died 1862, so his rights expired in 1932.
- The Apocrypha's English is described by eBible as Brenton's adaptation of the
  AV. The AV carries crown copyright in the UK only, the same position as our
  `en_kjv_apocrypha` entry.
- **Digital-edition rights:** eBible `copr.htm` says "Published in 1851, and now
  in the Public Domain." and translations.csv says `Redistributable=True,
  Copyright=public domain`. eBible's errata corrections are documented and add
  no restriction.
- **One caution.** The zip's `OTH` book, "The Books of the Apocrypha", is an
  unsigned preface. It refers to the Latin 2 Esdras having been "amplified by the
  discovery of a lost portion" "in recent years", so it is later than the 1844
  and 1851 text, and its author and date are unknown. It is excluded anyway:
  front matter is not installed. But it should be named in the build's exclusion
  list, the same way as the Calvin/Murray introduction.
- **Verdict on rights: PD by both tests.** No disagreement between the tests.

**Digital sources.**

| Source | URL | Format | Stated licence | Notes |
|---|---|---|---|---|
| **eBible `eng-Brenton`** | <https://ebible.org/Scriptures/eng-Brenton_usfx.zip> (1,528,778 bytes); listed in <https://ebible.org/Scriptures/translations.csv> | USFX | "public domain" | 36 OT + 16 DC books, 22,582 + 6,034 verses (per CSV). Front matter (FRT, INT 1870 introduction, XXB 1844 preface), XXA Jeremiah table, XXC errata, OTH Apocrypha preface, BAK appendix. About 2,600 `<f>` footnotes and 166 `<d>` Psalm titles, which the importer already strips. Sampled Gen 1:1, Ps 9:21–22, 22:1, 23:1, 151:1, 3 Macc 1:1, 1 Esd 1:1, Esdras B 11:1 and 21:1, Man 1:1, Dan(Gk) 3:24, Esth(Gk) 1:1: all clean. No U+FFFD. Æ ligatures kept ("Mardochæus"). |
| eBible `englxxup` / `eng-lxx2012` | same pattern | USFX | CC0 / PD | modernised derivatives, see above |
| CrossWire | <https://www.crosswire.org/ftpmirror/pub/sword/raw/mods.d.tar.gz> (431 confs) | — | — | **No Brenton module.** Only `ab` (the Apostles' Bible, copyrighted). |
| Wikisource | <https://en.wikisource.org/wiki/Septuagint_(Brenton_1879)> | wiki | `{{PD-US}}` | `{{TextQuality\|25%}}` and `{{incomplete}}`. The Psalms page renumbers to Hebrew ("(23) A Psalm of David" as 23:1) and interleaves Strong's-linked Greek. **Not usable.** |
| CCEL | <https://www.ccel.org/ccel/brenton/lxx.html> | HTML/ThML | no rights statement found on the work page | Not pursued, because eBible is structured and explicit. |
| Project Gutenberg | searches for "septuagint" and "brenton" | — | — | No Brenton LXX (only Latin Vulgate Esther and unrelated Brentons). |
| scrollmapper | `bible_databases` and `bible_databases_deuterocanonical` trees (GitHub API) | — | — | No Brenton. Only French LXX texts and a Rahlfs extraction-error folder. |
| Internet Archive | `OCLXXTranslation…1851ebible.org` | — | — | a re-upload of the eBible text, not an independent transcription |
| Unbound Bible | <https://unbound.biola.edu/index.cfm?lang=English&method=showBibles> | — | — | The fetched page listed no Septuagint and no Greek LXX, and the list may be script-rendered. **UNVERIFIED** whether Unbound carries Brenton. |

**Canon (eBible `eng-Brenton` book IDs, checked in the file).**
- Gen–Mal in LXX form: 1–4 Kingdoms as 1SA/2SA/1KI/2KI, and Esdras B as `EZR`
  with 23 chapters. EZR 11:1 is "The words of Neemias", so Ezra 1–10 is chapters
  1–10 and Nehemiah 1–13 is chapters 11–23.
- Also present: TOB, JDT, **ESG** (Esther with the additions inline, 10
  chapters, the additions in [brackets]), WIS, SIR, BAR, **LJE** (Letter of
  Jeremiah, 1 chapter), SUS, BEL, 1MA, 2MA, **1ES** (Esdras A = KJV "I Esdras", 9
  chapters), **MAN** (Prayer of Manasseh), **3MA** (7 chapters), **4MA** (18
  chapters), **DAG** (Daniel, Greek, 12 chapters). The Prayer of Azariah and
  Song of the Three are inside chapter 3, which has 95 verses. Susanna and Bel
  are separate books.
- **Psalm 151** is present as PSA 151 (7 verses).
- **Absent:** the Odes (not in Brenton) and 2 Esdras / 4 Ezra (the OTH preface:
  "not included in this volume", no Greek extant). There is no Hebrew-form
  Esther (EST) and no Hebrew-form Daniel (DAN): Brenton has only the Greek forms.
- **Parallel texts:** this digital copy carries **one** text per book. The Greek
  Daniel 1:1 in `grcbrent` reads "ἘΝ ἔτει τρίτῳ τῆς βασιλείας Ἰωακεὶμ…", which
  is the **Theodotion** opening. There are no Judges A/B, Joshua or Tobit
  doublets. I did not check the printed 1851 or 1870 volumes page by page for
  whether Brenton printed any alternative text that eBible dropped. The 1844
  preface says the Alexandrine readings went into **notes**, and those notes are
  among the footnotes we strip.

### 2.2 Brenton's Greek (eBible `grcbrent`), for the pairing

- `copr.htm` says: "The Greek Septuagint with Apocrypha, compiled by Sir
  Lancelot C. L. Brenton", "Public Domain". The CSV says `Redistributable=True,
  Copyright=public domain`. `metadata.xml` dateCompleted is 1851.
- The text is the Greek of Brenton's own diglot (Vatican text, per the 1844
  preface), so the same tests apply: pre-1931, and the editor died 1862. **PD by
  both tests.** The digital transcriber is not named on eBible.
- Same 52 books as the English, with identical chapter counts in every book
  (checked). 22,561 OT + 6,036 DC verses, against the English's 22,582 + 6,034.
- The text is polytonic, already Unicode **NFC**, with 1 stray combining mark and
  U+02BC for elision (`ἐπʼ`). There are typos: Esdras B 11:1 "ἤμηνν". So it
  needs a proofreading caveat, like the OCR'd Zwingli and Bullinger.
- **Not to confuse with** eBible `grclxx`. That text says "Public Domain ℗
  Orthodox Media Network" and asks re-publishers to carry that organisation's
  mission text. Its base edition is not stated, and its book set differs (NEH
  separate, S3Y, 2ES, no 4MA). **UNVERIFIED base, so not considered.**

### 2.3 Charles Thomson (1808)

**Edition identity.**
- Charles Thomson, 29 Nov 1729 – 16 Aug 1824
  ([Wikipedia API extract](https://en.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&format=json&titles=Charles_Thomson)).
  Wikipedia: published 1808, the first English LXX, printed by Jane Aitken,
  Philadelphia.
- Internet Archive `holybiblecontain01thom` to `…04thom`: *The Holy Bible:
  containing the Old and New Covenant…*, 1808, "Printed by J. Aitken". The
  metadata reads "v. 1-3. Old Covenant. -- v. 4. New Covenant", with
  possible-copyright-status `NOT_IN_COPYRIGHT`.
- **1904 reprint:** `oldcovenantcommo01thom`, *The Old Covenant, commonly
  called the Old Testament*, London, Skeffington, 1904, ed. S. F. (Samuel
  Frederick) Pells. The description calls it "a facsimile reprint". The GitHub
  transcription is based on this 1904 facsimile.
- **Never substitute:** the 1954 revision by C. A. Muses. It is named in the
  `jackvandrunen/thomson-septuagint` README, is post-1930 and is presumptively
  copyrighted.

**Legal basis.**
- (a) US: 1808 and 1904, both pre-1931, so PD.
- (b) Life+70: Thomson died 1824, so PD. Pells' death date was **not found**,
  so life+70 for Pells' editor's preface is **UNVERIFIED**. A facsimile adds no
  authorship to Thomson's text; Pells' preface would be excluded anyway.

**Digital sources.**

| Source | Status |
|---|---|
| GitHub [`jackvandrunen/thomson-septuagint`](https://github.com/jackvandrunen/thomson-septuagint) | `LICENSE` is the CC Public Domain Mark 1.0, with no CC0 dedication of the transcriber's own work. Created 2016, last push 2023-08-07. `usfm/` holds **GEN, LEV, RUT, EST, ECC, SNG, LAM, DAN, NAM, HAB and PS2 (Ps 151)**. EXO and PRO are `in_progress`. The rest exists only as raw OCR. The README says the versification "should ultimately correspond with … the King James Version", so it has been re-versed to KJV and does not follow Thomson's own numbering. Gen 1:1 sample is clean. |
| Wikisource [`Bible_(Thomson)`](https://en.wikisource.org/wiki/Bible_(Thomson)) | `{{PD-old}}` but `{{incomplete}}`. The table of contents covers Vol. I only (Genesis–1 Samuel). |
| CrossWire, eBible, scrollmapper, Gutenberg | No Thomson module or text found (mods.d, translations.csv, both scrollmapper trees, the Gutenberg search). |
| studybible.info, thetencommandmentsministry.us | Named in the GitHub README as "incomplete or rough". **Not fetched**: they are not on the source list, and the README itself says they are poor. |

**Canon.** v.1–3 are the Old Covenant and v.4 the New. In the OCR of v.3
(`holybiblecontain03thom_djvu.txt`, 20,008 lines) "Tobit", "Judith",
"Maccabees" and "Ecclesiasticus" each occur **0 times**. That supports the view
that the 1808 edition carries **no Apocrypha / deuterocanon**. It is not proven
from v.1–2. Psalm 151 is present: the GitHub `PS2` reproduces Thomson's note
"There is in the Septuagint another Psalm…".

**Verdict: REJECT, for now.** The work is PD, but there is no complete,
trustworthy PD transcription. It also lacks the Orthodox-specific books that
motivated this audit. Revisit if the GitHub project completes, and then decide
whether its KJV re-versification is acceptable.

### 2.4 Swete, *The Old Testament in Greek according to the Septuagint*

**Edition identity**, from Internet Archive metadata
([search](https://archive.org/advancedsearch.php?q=creator%3A%28Swete%29+AND+title%3A%28old+testament+in+greek%29&fl%5B%5D=identifier&fl%5B%5D=title&fl%5B%5D=date&fl%5B%5D=publisher&fl%5B%5D=volume&rows=50&output=json)
and per-item `/metadata/` calls). All are Cambridge University Press.
- **1st edition:** Vol. I 1887 (`oldtestamenting01swet`), Vol. II 1891
  (`oldtestamentingr02swet`), Vol. III 1894 (Wikipedia: "completing the series
  in 1894").
- 1895–96 printings exist (`cu31924012092437`, Vol. II, 1895;
  `oldtestamentingr0{1,2,3}swetuoft`, 1896). I did not read the title pages, so
  whether these are the "2nd edition" is **UNVERIFIED** from metadata alone.
- Later: Vol. I 1901, Vol. II 1907, Vol. III 1905 (`oldtestamentingr000{1,2,3}henr`).
  Vol. III 1912 (`bwb_S0-CRV-919_3`), Vol. II 1925 (`oldtestamenting00dgoog`),
  Vol. III 1930 (`oldtestamenting00presgoog`).
- **What the digital copies reproduce.** Both `Sollupulo/Swete-1909-LXX` and
  `eliranwong/LXX-Swete-1930` transcribe the title pages as:
  - Vol. I, *Fourth Edition, 1909, Reprinted 1925*
  - Vol. II, *Third Edition, 1907*
  - Vol. III, *Fourth Edition, 1912, Reprinted 1930*

  So the "1909 Swete" of the digital world is a mixed set, and its Vol. III scan
  is a 1930 printing.

**Legal basis.**
- (a) US: the latest printing involved (1930) is pre-1931, so PD in the US as
  of 1 Jan 2026.
- (b) Life+70: Swete died 10 May 1917
  ([Wikipedia](https://en.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&format=json&titles=Henry_Barclay_Swete)),
  so PD since 1988. No later editor is named on the text volumes. (The
  *Introduction* was revised by R. R. Ottley in 1914; that is a different book.)
- **Work: PD by both tests.**

**Digital sources. The blocker is here.**

| Source | Licence | Coverage / quality |
|---|---|---|
| [`nathans/lxx-swete`](https://github.com/nathans/lxx-swete) | text **CC BY-SA 4.0** (code MIT). Derived from OpenGreekAndLatin First1KGreek `tlg0527`. | Full LXX, including the Odes, Psalms of Solomon, and Susanna, Daniel and Bel each in **both** OG and Theodotion. |
| [`Sollupulo/Swete-1909-LXX`](https://github.com/Sollupulo/Swete-1909-LXX) | `LICENSE.txt` = **CC BY-SA 4.0** (repo metadata: NOASSERTION) | Gen–3 Kingdoms only (11 books), hand-proofed, apparatus not reproduced. Created 2025-11. |
| [`eliranwong/LXX-Swete-1930`](https://github.com/eliranwong/LXX-Swete-1930) | **GPL-3.0** | Text "supplied by Pasquale Amicarelli … as a bibleworks module", so its **provenance is unclear**. Word-level CSV. Books include Tob/Tbs, Dan/Dat, Sus/Sut, Bel/Bet, Pss, Ode and 1En. |
| [`OpenGreekAndLatin/septuagint-dev`](https://github.com/OpenGreekAndLatin/septuagint-dev) | **no licence** | "Machine-corrected" OCR, 2015, abandoned. |
| CrossWire, eBible | — | No Swete module. CrossWire `lxx` is Rahlfs/CCAT. |

No PD or CC0 transcription of Swete was found. A PD work in a CC BY-SA
transcription is **not cleared** under the standing rule.

**Verdict: NEEDS-SIGN-OFF.** Clearing it would mean one of these:
- accepting CC BY-SA 4.0 for a Library text, a new class beyond the Talmud's
  CC BY-NC and the Yerushalmi's CC BY, with attribution and ShareAlike
  obligations; or
- self-OCR from the PD scans, which is a large job. For example, in the style of
  the Zwingli and Bullinger OCR builds.

**Fit, if ever pursued.**
- Swete prints Daniel, Susanna and Bel in OG and Theodotion, and Tobit in two
  forms. Brenton has Theodotion only and one Tobit. So Swete would **not** pair
  1:1 with Brenton in those books.
- Swete has the Odes and Psalms of Solomon, which Brenton does not.
- The apparatus and marginal notes must be stripped. The Sollupulo transcription
  already omits them.

### 2.5 Rahlfs: recorded exclusion

- **Rahlfs 1935:** "Septuaginta, ed. A. Rahlfs (Stuttgart: Württembergische
  Bibelanstalt, 1935…)"
  ([CCAT 0-readme.txt](http://ccat.sas.upenn.edu/gopher/text/religion/biblical/lxxmorph/0-readme.txt)).
  Rahlfs died 8 Apr 1935
  ([Wikipedia](https://en.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&format=json&titles=Alfred_Rahlfs)).
  - Life+70 expired at the end of 2005.
  - US: a 1935 foreign publication isn't covered by the pre-1931 rule. Its US
    status depends on URAA restoration (a 95-year term would run to the end of
    2030), and I did not check that. **The two tests disagree, so it is not
    cleared.**
- **Rahlfs-Hanhart (2006 revision):** Robert Hanhart, 1925 – 11 Jul 2025
  ([Wikipedia](https://en.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&format=json&titles=Robert_Hanhart)),
  so it is copyrighted on any test.
- **The publisher's terms page could not be read:**
  <https://www.academic-bible.com/en/bible-society/terms-of-use/> and the
  `/en/home/` page both returned **HTTP 403**. The publisher's own terms are
  therefore **UNVERIFIED**.
- **CCAT digital text:**
  [0-user-declaration.txt](http://ccat.sas.upenn.edu/gopher/text/religion/biblical/lxxmorph/0-user-declaration.txt)
  requires a signed user agreement and says "Not to use or make available these
  materials for commercial purposes without first obtaining the written
  consent". CrossWire `lxx.conf` says `DistributionLicense=Copyrighted; Free
  non-commercial distribution`. Open Scriptures `GreekResources` says it
  declines to ship the text "Due to the restrictive nature of the CCAT license".
- **Verdict: REJECT.** It also adds morphology, which would create rights of its
  own even over a PD base.

## 3. Canon and versification against our key model

Our keys are `CANONICAL_BOOKS` (66 Protestant names) plus free book names for
extra books (`bibleJsonFormat.ts` keeps explicit non-canonical names, which is
how DRC's Tobit etc. are stored). The table below compares Brenton
(`eng-Brenton`) with the existing entries, checked in
`scrollmapper/…/formats/json/DRC.json` and `KJVA.json` on 2026-12-05.

| Issue | Brenton (eBible) | Library DRC (`en_drc`, `bible`) | Library KJV Apocrypha (`en_kjv_apocrypha`, `extrabiblical`) |
|---|---|---|---|
| Psalm numbering | **LXX**: 9 = H 9+10 (9:22 = "Why standest thou afar off"), 22 = shepherd psalm | **Already LXX/Vulgate**: DRC Ps 22:1 "The Lord ruleth me", Ps 9 has 39 verses. Stored as-is under canonical `Psalms`. | n/a (KJV Psalms are Hebrew numbered: 23:1 "The Lord is my shepherd") |
| Psalm titles | in `<d>`, stripped by the importer | inline in verse 1 | — |
| Psalm 151 | `PSA` chapter 151 | separate book "Additional Psalm" | absent |
| Jeremiah | **LXX order** under Hebrew-looking chapter numbers: 52 chapters, but 25:14 is "The Prophecies … against … Ælam". Brenton's own Hebrew↔LXX table is shipped as `XXA`. | Hebrew order (52 ch., 19/37/25/31… verses, identical to KJV) | — |
| Esther | Greek only, 10 chapters, additions inline in [brackets] | 16 chapters (Vulgate appendix 10:4–16:24) | separate book "Additions to Esther" |
| Daniel | Greek (Theodotion) 12 ch. with the Prayer of Azariah inside ch. 3; Susanna and Bel separate books | 14 chapters (ch. 3 has 100 verses; 13 = Susanna, 14 = Bel) | separate "Prayer of Azariah", "Susanna", "Bel and the Dragon" |
| Ezra / Nehemiah | one book, Esdras B (`EZR`), 23 chapters | Ezra (10) and Nehemiah (13) | — |
| 1 / 2 Esdras naming | `1ES` = Esdras A = KJV "I Esdras". No 4 Ezra. | appended "I Esdras" / "II Esdras" (Clementine appendix; content not inspected) | "I Esdras" (= Esdras A) and "II Esdras" (= 4 Ezra) |
| 3 and 4 Maccabees | present | absent | absent |
| Prayer of Manasseh | `MAN` | "Prayer of Manasses" | "Prayer of Manasses" |
| Odes | absent | absent | absent |

**Can LXX Psalms sit in a parallel pane against a Hebrew-numbered text without a
mapping table?** **No.** Ps 22 (LXX) would align with Ps 22 (KJV, "My God, my
God"). That misalignment **already exists today with the DRC** in parallel with
the KJV.

The minimal map is chapter level, LXX → Hebrew:

| LXX | Hebrew |
|---|---|
| 1–8 | 1–8 |
| 9:1–21 | 9 |
| 9:22–39 | 10 |
| 10–112 | 11–113 (+1) |
| 113:1–8 | 114 |
| 113:9–26 | 115 |
| 114 + 115 | 116 |
| 116–145 | 117–146 (+1) |
| 146 + 147 | 147 |
| 148–150 | 148–150 |
| 151 | — |

Within a psalm, Brenton (like the DRC and KJV) keeps the title in or before
verse 1 rather than numbering it as a verse, so no verse offset is needed beyond
the split and merged psalms. I checked this at Ps 22/23 only, not across all
150, so it is not proven. The same map would fix DRC↔KJV.

Jeremiah 25–51 needs its own map. Brenton's `XXA` table is the source for it.

**What the existing approach implies.** The DRC entry stores non-Hebrew
numbering and the Vulgate Esther and Daniel under canonical names with no
mapping. Following that precedent, Brenton could install as a `bible` with:
- `EZR` split into `Ezra` (1–10) and `Nehemiah` (11–23 → 1–13);
- `ESG` → `Esther` and `DAG` → `Daniel`, as the DRC does;
- the remaining DC books under their own names.

Cross-pane alignment in Psalms, Jeremiah 25–51, Esther and Daniel would then be
off, exactly as it already is for the DRC.

## 4. Fit, Greek pairing, import, guard

1. **Greek pairing.** `grcbrent` pairs 1:1 with `eng-Brenton`: same 52 books and
   the same chapter count per book. The 21-verse difference is located in
   item 6 below. Swete would not pair cleanly (§2.4).
2. **Encoding.** NFC polytonic, so no normalisation step is needed beyond a
   build-time `is NFC` assertion. The reader font is `--font-reader: Georgia,
   'Times New Roman', serif` (`src/styles.css:6`, switchable in `src/fonts.ts`).
   Georgia's coverage of Greek Extended (U+1F00–1FFF) was **not verified by
   rendering**. Check before shipping: the Windows fallback may handle it, or a
   Greek-capable reader font may be needed.
3. **Import feasibility.** The format is `ebible-usfx`. The host
   (`https://ebible.org/*`) is already in `src-tauri/capabilities/default.json`,
   so **no new hosts are needed**. But `src/ebibleUsfx.ts` **as it stands would
   install Brenton wrongly**, because it installs only the 66 `USFM_CODES`:
   - `EZR` (Esdras B, 23 chapters) would land as "Ezra" with Nehemiah inside it;
   - `ESG` and `DAG` would be dropped, leaving no Esther or Daniel;
   - every DC book would be ignored.

   It needs a per-entry option (for example a `bookMap` for EZR→Ezra/Nehemiah,
   ESG→Esther, DAG→Daniel and the DC codes) plus `requireBooks` set to Brenton's
   list. That is an importer change, so it is out of scope here.
4. **Category.** **`bible`.** Brenton is a complete OT translation that Orthodox
   readers use as their Old Testament, like the DRC with its deuterocanon. It is
   not an extra-canonical work like Enoch or Jubilees. The Greek `grcbrent`
   would be `bible`, language `grc`. `language.ts` currently maps `el` (Greek);
   whether to use `grc` or `el` for Ancient Greek is a maintainer call.
5. **Hard-fail guards** (the `expectCopyright` field already exists):
   - `en_brenton` must find **both**
     `Translation of the Greek Septuagint into English by Sir Lancelot Charles Lee Brenton`
     and `Published in 1851, and now in the Public Domain.` in `copr.htm`. It
     must also **fail if the text** `Contributor: Adam Boyd` **or** `language updates`
     **appears**, which catches a swap to englxxup or lxx2012.
   - `grc_brenton` must find
     `The Greek Septuagint with Apocrypha, compiled by Sir Lancelot C. L. Brenton`.
   - Both: `metadata.xml` `<dateCompleted>1851</dateCompleted>`.
   One `copr.htm` string covers both checks for the English: after tags are
   stripped and whitespace is collapsed, the two sentences are adjacent
   (`…Lee Brenton Published in 1851, and now in the Public Domain.`). The
   englxxup page lacks the "Published in 1851" sentence, so a swap to it
   already fails this guard.
6. **Pairing: verse by verse yes, word by word no** (checked 2026-12-05 by
   comparing every `bcv` reference in the two zips):
   - 28,487 English verses, 28,466 Greek. Every Greek verse has an English
     counterpart. The English-only verses are **1 Samuel 17:12–31** (20
     verses, missing from the Vatican Greek Brenton printed) and Proverbs
     30:1. **Correction:** Prov 30:1 is not a real gap. In the English it holds
     only a footnote ("See chapter 24 for the content of chapter 30"), because
     the LXX places Prov 30 and 31:1–9 inside chapter 24, so it installs empty
     in both. The one real gap is 1 Sam 17:12–31. Everywhere else, including the Psalms, Jeremiah and the Greek
     Esther and Daniel, the two follow the same LXX grid, so two parallel
     panes line up with no mapping.
   - There is **no word-level alignment**. Brenton is an idiomatic
     translation, not an interlinear, and neither file links Greek words to
     English ones. `strongs_words` is KJV-keyed and must not be used to
     rebuild text. `mattsbennett/lamp-septuagint-strongs` (machine-tagged
     Strong's for Brenton's Greek, "not checked by hand", licence
     NOASSERTION) is **not audited** and would give Greek→lexicon links only.
7. **Two entries, not a combined source.** Ship English and Greek as separate
   `bible` entries, filed under their own language groups, and read them side
   by side in parallel panes. This fits `sources → books → entries` with no
   new storage path. It keeps each zip's licence guard independent, lets
   either be installed or paired with other Bibles alone, and loses nothing,
   because word-over-word display isn't possible from these files anyway. The
   Greek entry's `licenseDetail` should mention the 1 Sam 17:12–31 gap so an empty pane there doesn't read as a bug.
8. **Repeated verse numbers.** Both files repeat about 90 references
   (e.g. Gen 31:50, Exo 25:5, Josh 24:31), where the LXX has extra "a"
   verses that eBible numbers the same as the verse before. They install as
   two entries under one reference. The reading pane keys rows by entry id
   and shows both, but verse-anchored highlights and notes cover both.
9. **Swete guard (if ever cleared):** the transcription header line
   `THE OLD TESTAMENT IN GREEK ACCORDING TO THE SEPTUAGINT edited by HENRY BARCLAY SWETE`,
   plus an edition line dated 1930 or earlier for each volume.

## 5. Recommendation

1. **Add Brenton English first** (`eng-Brenton`). It is PD by both tests, has an
   explicit PD source, and covers every Orthodox book asked about except the
   Odes. Do it after extending `ebibleUsfx.ts` with a book map (§4.3), and label
   the edition per the maintainer's answer to the date conflict.
2. **Then Brenton Greek** (`grcbrent`) as the parallel Greek. It costs almost
   nothing once the importer handles Brenton's book set, and it pairs verse for
   verse. A Swete-based Greek pairing is **not worth building now**: there is no
   PD/CC0 transcription, it pairs worse with Brenton, and Brenton's own Greek
   already fills the role.
3. **Psalm/Jeremiah mapping table:** optional and separate. It would benefit the
   DRC too. Recommend it as its own ROADMAP item rather than part of the
   Brenton install.
4. **Thomson:** don't add now. **Swete:** sign-off decision (§6).

## 6. Draft LibraryEntry blocks

**Since applied (2026-12-05)** as `en_brenton` and `el_brenton` in `src/library.ts`, with `bookMap` implemented in `src/ebibleUsfx.ts`. The guard is a single adjacent `copr.htm` string, Greek uses `el` (ISO 639-1) rather than `grc`, and Greek Esther and Daniel install under the canonical names (DRC precedent). The drafts below are kept as the audit originally wrote them. Both items are CLEARED-WITH-CAVEAT rather than CLEARED;
the drafts are provided so the caveats are concrete. They depend on the importer
change in §4.3, and the field `bookMap` doesn't exist yet.

```ts
{
  id: 'en_brenton',
  title: 'Brenton Septuagint (with Apocrypha)',
  language: 'en',
  type: 'bible',
  category: 'bible',
  license: 'public domain',
  licenseDetail: 'Sir Lancelot C. L. Brenton’s English Septuagint (Bagster; first published 1844, with Apocrypha 1851; eBible’s text follows the 1870 diglot with documented corrections). Brenton died 1862. LXX Psalm numbering and LXX order in Jeremiah 25–51 are kept as printed; Esdras B is split into Ezra and Nehemiah; Esther and Daniel are the Greek forms. Footnotes, Psalm titles and front matter (including the unsigned Apocrypha preface) are excluded.',
  format: 'ebible-usfx',
  url: 'https://ebible.org/Scriptures/eng-Brenton_usfx.zip',
  expectCopyright: 'Translation of the Greek Septuagint into English by Sir Lancelot Charles Lee Brenton',
  // + importer must also assert 'Published in 1851, and now in the Public Domain.'
  // + bookMap: EZR 1–10 → Ezra, EZR 11–23 → Nehemiah 1–13, ESG → Esther, DAG → Daniel, DC codes → names
},
{
  id: 'grc_brenton',
  title: 'Septuagint, Greek (Brenton)',
  language: 'grc', // or 'el' — see Open Questions
  type: 'bible',
  category: 'bible',
  license: 'public domain',
  licenseDetail: 'The Greek text printed in Brenton’s Septuagint diglot (Vatican text, Valpy’s edition; Bagster 1851). Same book and verse structure as Brenton’s English. Transcription has occasional typos.',
  format: 'ebible-usfx',
  url: 'https://ebible.org/Scriptures/grcbrent_usfx.zip',
  expectCopyright: 'The Greek Septuagint with Apocrypha, compiled by Sir Lancelot C. L. Brenton',
},
```

## 7. Open questions for the maintainer

1. **Edition label.** eBible says 1851, its own errata says the 1870 diglot, CCEL
   says 1870, Wikisource says 1879. Which goes in `licenseDetail`?
2. **Original or modernised.** Ship Brenton's original spelling ("Mardochæus",
   "Esaias"), or englxxup (CC0, modernised names)? The original is recommended
   for consistency with Darby and YLT, and is guarded against swaps.
3. **Importer change.** Extend `ebibleUsfx.ts` with a per-entry book map, or give
   Brenton a dedicated importer? The map is smaller and serves future
   Catholic/Orthodox eBible texts.
4. **Esther and Daniel keys.** Store `ESG`/`DAG` under canonical `Esther`/`Daniel`
   (DRC precedent), or under distinct names such as "Esther (Greek)"? The latter
   avoids pretending to align with KJV Esther.
5. **Mapping table.** Is a Psalm/Jeremiah LXX↔Hebrew mapping wanted now, given
   the DRC already lives without one?
6. **Swete.** Accept CC BY-SA 4.0 (a new licence class) or keep NEEDS-SIGN-OFF
   until a PD/CC0 or self-OCR transcription exists?
7. **Greek language code.** Use `grc` (Ancient Greek, not ISO 639-1) or `el`?
   `sources.language` is documented as ISO 639-1.
8. **Font.** Verify polytonic rendering in the reader before shipping the Greek.

## Sources reached / not reached

**Reached (HTTP 200):**
- eBible translations.csv, and the four USFX zips (`eng-Brenton`, `grcbrent`,
  `grclxx`, `englxxup`)
- the CrossWire `mods.d.tar.gz`
- GitHub API and raw files: scrollmapper both repos, the openscriptures org,
  `GreekResources`, the Thomson and Swete repos listed above, and GitHub
  repository search
- Wikipedia API: Brenton, Thomson, Swete, Rahlfs, Hanhart
- Wikisource API: search, `Septuagint (Brenton 1879)`, its Psalms page,
  `Bible (Thomson)`
- CCEL Brenton work page and search
- Project Gutenberg search (3 queries)
- Internet Archive advancedsearch, item metadata, and v.3 djvu.txt
- the CCAT directory, readme and user declaration
- the Unbound Bible showBibles page (no LXX found; possibly script-rendered)

**Not reached:**
- academic-bible.com (German Bible Society) terms and home pages, **HTTP 403**.
  The publisher's Rahlfs terms are UNVERIFIED.
- Wikisource `Brenton's_Septuagint` (404, wrong title; the real page was then
  found via search).
- studybible.info and thetencommandmentsministry.us were deliberately not
  fetched (§2.3).
- The Pells death date was not found.
