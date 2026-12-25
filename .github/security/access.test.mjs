import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

// Load the real routes, configuration and auth guard. Capture the middleware
// chain instead of starting Express or loading the image processing runtime.
const substitutes = new Map([
  ['dotenv', 'export default { config() {} };'],
  ['express', 'export const Router = () => ({ routes: new Map(), post(path, ...handlers) { this.routes.set(path, handlers); } });'],
  ['multer', 'export default function multer() { return { single: () => () => {} }; } multer.memoryStorage = () => ({});'],
  ['../image-fetcher.js', 'export const maxImageBytes = () => 1024, fetchImageBuffer = null, assertImageSize = null;'],
  ['../background-remover.js', 'export const contentTypeForFormat = null, normalizeTransparentImage = null, removeImageBackground = null;'],
]);
const secret = randomUUID();
process.env.API_SECRET = secret;
const hooks = registerHooks({
  resolve(name, context, next) {
    if (!substitutes.has(name)) return next(name, context);
    return { url: 'data:text/javascript,' + encodeURIComponent(substitutes.get(name)), shortCircuit: true };
  },
});
const { default: router } = await import('../../src/routes/remove-background.js');
const { requireBearerSecret } = await import('../../src/auth.js');
hooks.deregister();

for (const path of ['/api/remove-background', '/api/remove-background/upload']) {
  test(path + ' checks authorization before processing data', async () => {
    const [guard] = router.routes.get(path);
    assert.equal(guard, requireBearerSecret);
    for (const header of [undefined, 'Bearer', 'Basic ' + secret, 'Bearer ' + randomUUID(), 'Bearer ' + secret]) {
      const req = { method: 'POST', path, get: key => key === 'authorization' ? header : undefined };
      const res = {
        set() { return this; },
        status(value) { this.code = value; return this; },
        json(value) { this.body = value; },
      };
      let nextCalls = 0;
      await guard(req, res, () => { nextCalls++; });
      if (header === 'Bearer ' + secret) {
        assert.equal(nextCalls, 1);
        assert.equal(res.code, undefined);
      } else {
        assert.equal(nextCalls, 0);
        assert.equal(res.code, 401);
        assert.equal(res.body.success, false);
      }
    }
  });
}
