// node --test test/  (no network needed)
import test from 'node:test';
import assert from 'node:assert/strict';
import { publicIp, plainCheck, makeGuard } from '../src/guard.mjs';

test('private and special addresses are refused', () => {
  for (const ip of ['127.0.0.1', '10.1.2.3', '172.16.0.1', '172.31.255.255', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '224.0.0.1', '255.255.255.255',
    '::1', '::', 'fe80::1', 'fd00::1', 'fc00::1', '::ffff:127.0.0.1', '::ffff:7f00:1', '64:ff9b::a00:1', '2001:db8::1', '2002:a00:1::1', 'ff02::1', 'nonsense'])
    assert.equal(publicIp(ip), false, ip);
  for (const ip of ['1.1.1.1', '151.101.0.223', '172.32.0.1', '2606:4700::1111', '::ffff:1.1.1.1'])
    assert.equal(publicIp(ip), true, ip);
});

test('addresses a scan may start from', () => {
  for (const u of ['http://localhost/', 'http://127.0.0.1/', 'http://2130706433/', 'http://0x7f.1/', 'http://[::1]/', 'http://169.254.169.254/latest/meta-data/',
    'https://example.com:22/', 'https://example.com:8080/', 'ftp://example.com/', 'file:///etc/passwd', 'https://user:pw@example.com/', 'http://intranet/',
    'http://printer.local/', 'http://db.internal/', 'http://router.home.arpa/'])
    assert.equal(plainCheck(u), false, u);
  for (const u of ['https://example.com/', 'http://www.example.org:80/a', 'https://incluo.org:443/', 'https://1.1.1.1/'])
    assert.equal(plainCheck(u), true, u);
});

test('names are resolved and every address must be public', async () => {
  const dns = { 'ok.example.com': ['93.184.215.14'], 'rebind.example.com': ['93.184.215.14', '10.0.0.5'], 'meta.example.com': ['169.254.169.254'], 'v6.example.com': ['fd00::5'] };
  let calls = 0;
  const fake = async (url) => {
    calls++;
    const q = new URL(url).searchParams, ips = dns[q.get('name')] || [];
    const type = q.get('type') === 'A' ? 1 : 28;
    return new Response(JSON.stringify({ Answer: ips.filter((ip) => ip.includes(':') === (type === 28)).map((data) => ({ type, data })) }));
  };
  const guard = makeGuard(fake, 'https://dns.test/dns-query');
  assert.equal(await guard('https://ok.example.com/'), true);
  assert.equal(await guard('https://ok.example.com/other'), true);
  assert.equal(calls, 2, 'a host is looked up once per scan (A and AAAA)');
  for (const h of ['rebind', 'meta', 'v6', 'missing']) assert.equal(await guard(`https://${h}.example.com/`), false, h);
  assert.equal(await guard('data:image/png;base64,AAAA'), true);
  assert.equal(await guard('http://10.0.0.1/'), false);
});
