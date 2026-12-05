// Installs the bundled International Standard Bible Encyclopedia (built by
// tools/isbe-encyclopedia/build.mjs from the public-domain CrossWire "ISBE"
// module — see that script for provenance). The install itself is shared:
// dictionaryImport.ts.

import { installDictionary } from './dictionaryImport';

export const ISBE_TITLE = 'International Standard Bible Encyclopedia (1915)';

export function installIsbe(onProgress: (msg: string) => void): Promise<number> {
  return installDictionary(
    { title: ISBE_TITLE, author: 'James Orr (general editor)', bundleUrl: '/library/reference/isbe.json' },
    onProgress,
  );
}
