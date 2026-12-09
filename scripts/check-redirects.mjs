// Self-check for safeRedirectPath: node --experimental-strip-types scripts/check-redirects.mjs
import assert from 'node:assert/strict';
import { safeRedirectPath } from '../src/lib/auth/utils.ts';

assert.equal(safeRedirectPath('/home'), '/home');
assert.equal(safeRedirectPath('/billing?plan=pro#top'), '/billing?plan=pro#top');
for (const bad of [null, '', 'home', '//evil.com', '/\\evil.com', '/\t/evil.com', '/\n/evil.com', 'https://evil.com', 'javascript:alert(1)']) {
  assert.equal(safeRedirectPath(bad), null, JSON.stringify(bad));
}
console.log('safeRedirectPath: ok');
