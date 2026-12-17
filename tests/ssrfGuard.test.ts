import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveAndValidate, safeFetch } from '../src/lib/security/ssrfGuard.ts';

test('rejects malformed URLs', async () => {
  const result = await resolveAndValidate('not a URL');
  assert.equal('safe' in result, true);
  assert.equal(result.safe, false);
});

test('rejects unsupported protocols', async () => {
  const result = await resolveAndValidate('file:///etc/passwd');
  assert.equal('safe' in result, true);
  assert.equal(result.safe, false);
});

test('rejects URLs containing embedded credentials', async () => {
  const result = await resolveAndValidate('https://user:password@example.com/');
  assert.equal('safe' in result, true);
  assert.equal(result.safe, false);
});

test('blocks loopback and private IPv4 literals', async () => {
  for (const value of ['127.0.0.1', '10.0.0.1', '172.16.0.1', '192.168.1.1', '169.254.169.254']) {
    const result = await resolveAndValidate(`http://${value}/`);
    assert.equal('safe' in result, true, value);
    assert.equal(result.safe, false, value);
  }
});

test('blocks IPv6 loopback and unique-local addresses', async () => {
  for (const value of ['[::1]', '[fd00::1]', '[fe80::1]']) {
    const result = await resolveAndValidate(`http://${value}/`);
    assert.equal('safe' in result, true, value);
    assert.equal(result.safe, false, value);
  }
});

test('safeFetch rejects loopback before opening a socket', async () => {
  await assert.rejects(() => safeFetch('http://127.0.0.1:9/', { timeoutMs: 100 }));
});

test('returns a validated address set for a public DNS name', async () => {
  const result = await resolveAndValidate('https://example.com/');
  assert.equal('safe' in result, false);
  assert.ok(result.addresses.length > 0);
  assert.ok(result.addresses.every((item) => item.family === 4 || item.family === 6));
});
