// Installs the bundled Easton's Bible Dictionary (built by
// tools/easton-dictionary/build.mjs from the public-domain CrossWire
// "Easton" module — see that script for provenance). The install itself is
// shared: dictionaryImport.ts.

import { installDictionary } from './dictionaryImport';

export const EASTON_TITLE = "Easton's Bible Dictionary (1897)";

export function installEaston(onProgress: (msg: string) => void): Promise<number> {
  return installDictionary(
    { title: EASTON_TITLE, author: 'M. G. Easton', bundleUrl: '/library/reference/easton.json' },
    onProgress,
  );
}
