// Incluo scan service: which addresses the scanning browser may reach. Copyright (c) 2026 Marcelo Paiva. SPDX-License-Identifier: MIT
// A scan from the website runs a browser for someone we don't know, so it must never be pointed at a private network,
// a cloud metadata address or this service's own neighbours. Every host the browser contacts is checked, not only the one typed.

// IPv4 ranges that are not the public internet (RFC 6890 and friends).
const V4 = [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12],
  ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24],
  ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4],
].map(([a, n]) => [v4num(a), n]);

function v4num(ip) {
  const p = ip.split('.');
  if (p.length !== 4 || p.some((x) => !/^\d{1,3}$/.test(x) || +x > 255)) return null;
  return p.reduce((a, x) => a * 256 + +x, 0);
}

function v6words(ip) {
  let s = ip.toLowerCase();
  const tail = /(\d+\.\d+\.\d+\.\d+)$/.exec(s);
  if (tail) {
    const n = v4num(tail[1]);
    if (n == null) return null;
    s = s.slice(0, -tail[1].length) + (n >>> 16).toString(16) + ':' + (n & 0xffff).toString(16);
  }
  const halves = s.split('::');
  if (halves.length > 2) return null;
  const part = (h) => (h ? h.split(':') : []);
  const head = part(halves[0]), rest = halves.length === 2 ? part(halves[1]) : [];
  const fill = halves.length === 2 ? 8 - head.length - rest.length : 0;
  const words = [...head, ...Array(Math.max(0, fill)).fill('0'), ...rest];
  if (words.length !== 8 || words.some((w) => !/^[0-9a-f]{1,4}$/.test(w))) return null;
  return words.map((w) => parseInt(w, 16));
}

// True when an IP address (v4 or v6, without brackets) is on the public internet.
export function publicIp(ip) {
  const n = v4num(ip);
  if (n != null) return !V4.some(([base, bits]) => Math.floor(n / 2 ** (32 - bits)) === Math.floor(base / 2 ** (32 - bits)));
  const w = v6words(ip);
  if (!w) return false;
  // IPv4 inside IPv6: mapped (::ffff:a.b.c.d), compatible (::a.b.c.d) and NAT64 (64:ff9b::a.b.c.d) are judged as IPv4.
  const v4in = (w.slice(0, 5).every((x) => x === 0) && (w[5] === 0xffff || w[5] === 0)) || (w[0] === 0x64 && w[1] === 0xff9b && w.slice(2, 6).every((x) => x === 0));
  if (v4in) return publicIp([w[6] >> 8, w[6] & 255, w[7] >> 8, w[7] & 255].join('.'));
  if ((w[0] & 0xe000) !== 0x2000) return false; // only 2000::/3 is global unicast
  if (w[0] === 0x2001 && w[1] === 0x0db8) return false; // documentation
  if (w[0] === 0x2002) return publicIp([w[1] >> 8, w[1] & 255, w[2] >> 8, w[2] & 255].join('.')); // 6to4
  return true;
}

const LOCAL_NAMES = /(^|\.)(localhost|local|internal|intranet|lan|home|corp|private|localdomain|home\.arpa|in-addr\.arpa|ip6\.arpa|onion|test|invalid|example)$/i;

// Quick check without DNS: http or https on the usual ports, a public-looking name or a public IP, no login details.
export function plainCheck(href) {
  let u;
  try { u = new URL(href); } catch { return false; }
  if (!/^https?:$/.test(u.protocol) || u.username || u.password) return false;
  if (u.port && u.port !== '80' && u.port !== '443') return false;
  const host = u.hostname.replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (/^[\d.]+$/.test(host) || host.includes(':')) return publicIp(host);
  return host.includes('.') && !LOCAL_NAMES.test(host);
}

// Looks a name up over DNS over HTTPS. Returns its A and AAAA addresses, following CNAMEs (the resolver does that).
async function lookup(host, fetchImpl, doh) {
  const ask = async (type) => {
    const res = await fetchImpl(`${doh}?name=${encodeURIComponent(host)}&type=${type}`, { headers: { accept: 'application/dns-json' } });
    if (!res.ok) throw new Error('DNS lookup failed');
    const j = await res.json();
    return (j.Answer || []).filter((a) => a.type === (type === 'A' ? 1 : 28)).map((a) => a.data);
  };
  const [a, aaaa] = await Promise.all([ask('A'), ask('AAAA')]);
  return [...a, ...aaaa];
}

// Makes the check the browser runs on every request: plainCheck, then every address the name resolves to must be public.
// Answers are remembered for the scan, so each host is looked up once.
export function makeGuard(fetchImpl = fetch, doh = 'https://cloudflare-dns.com/dns-query') {
  const hosts = new Map();
  const host = async (name) => {
    if (!hosts.has(name)) hosts.set(name, lookup(name, fetchImpl, doh).then((ips) => ips.length > 0 && ips.every(publicIp)).catch(() => false));
    return hosts.get(name);
  };
  return async (href) => {
    if (/^(data|blob|about):/i.test(href)) return true;
    if (!plainCheck(href)) return false;
    const name = new URL(href).hostname.replace(/^\[|\]$/g, '').replace(/\.$/, '');
    if (/^[\d.]+$/.test(name) || name.includes(':')) return true; // a public IP, plainCheck said so
    return host(name.toLowerCase());
  };
}
