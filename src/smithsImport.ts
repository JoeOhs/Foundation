// Installs the bundled Smith's Bible Dictionary (built by
// tools/smiths-dictionary/build.mjs from the public-domain CrossWire "Smith"
// module — see that script for provenance and why the archive.org OCR
// scans were rejected). The install itself is shared: dictionaryImport.ts.

import { installDictionary } from './dictionaryImport';

export const SMITHS_TITLE = "Smith's Bible Dictionary (1884)";

export function installSmiths(onProgress: (msg: string) => void): Promise<number> {
  return installDictionary(
    { title: SMITHS_TITLE, author: 'Dr. William Smith', bundleUrl: '/library/reference/smiths.json' },
    onProgress,
  );
}
