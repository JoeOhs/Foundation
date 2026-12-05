// Installs the bundled Hitchcock's Bible Names Dictionary (built by
// tools/hitchcock-dictionary/build.mjs from the public-domain CrossWire
// "Hitchcock" module — see that script for provenance). The install itself is
// shared: dictionaryImport.ts.

import { installDictionary } from './dictionaryImport';

export const HITCHCOCK_TITLE = "Hitchcock's Bible Names Dictionary (1869)";

export function installHitchcock(onProgress: (msg: string) => void): Promise<number> {
  return installDictionary(
    { title: HITCHCOCK_TITLE, author: 'Roswell D. Hitchcock', bundleUrl: '/library/reference/hitchcock.json' },
    onProgress,
  );
}
