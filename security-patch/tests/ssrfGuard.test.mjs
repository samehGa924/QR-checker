import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveSafeAddress } from '../src/lib/security/ssrfGuard.ts';

test('rejects loopback and private IPv4 literals', async () => {
  for (const url of ['http://127.0.0.1', 'http://10.0.0.1', 'http://172.16.0.1', 'http://192.168.1.1', 'http://169.254.169.254']) {
    assert.equal((await resolveSafeAddress(url)).safe, false, url);
  }
});
test('accepts public IPv4 and returns the exact address to pin', async () => {
  const result = await resolveSafeAddress('https://8.8.8.8/dns-query');
  assert.equal(result.safe, true);
  assert.deepEqual(result.address, { address: '8.8.8.8', family: 4 });
});
test('fails closed for IPv6 until complete classification is implemented', async () => {
  assert.equal((await resolveSafeAddress('https://2606:4700:4700::1111/')).safe, false);
});
test('rejects unsupported schemes, embedded credentials, and malformed URLs', async () => {
  assert.equal((await resolveSafeAddress('file:///etc/passwd')).safe, false);
  assert.equal((await resolveSafeAddress('https://user:pass@example.com')).safe, false);
  assert.equal((await resolveSafeAddress('not a URL')).safe, false);
});
