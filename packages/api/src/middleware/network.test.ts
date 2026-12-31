import { describe, expect, it } from 'vitest';
import { networkOf } from './network.ts';

describe('networkOf', () => {
  it.each(['203.0.113.7', '::ffff:203.0.113.7', '::ffff:cb00:7107', '::FFFF:203.0.113.7'])(
    'una IPv4 es ella misma, se escriba como se escriba: %s',
    (address) => {
      expect(networkOf(address)).toBe('203.0.113.7');
    },
  );

  // Un proveedor le da a cada casa una red /64 entera: contar por dirección no frena a nadie.
  it.each([
    '2001:db8:1:2::9',
    '2001:db8:1:2:3:4:5:6',
    '2001:DB8:1:2::',
    '2001:0db8:0001:0002::9',
    '2001:db8:1:2::203.0.113.7',
  ])('una IPv6 es su red /64: %s', (address) => {
    expect(networkOf(address)).toBe('2001:db8:1:2::/64');
  });

  it.each([
    ['2001:db8:1:3::9', '2001:db8:1:3::/64'],
    ['2001:db8::9', '2001:db8:0:0::/64'],
    ['2001:db8::2:3:4:5:6', '2001:db8:0:2::/64'],
    ['::1', '0:0:0:0::/64'],
    ['::', '0:0:0:0::/64'],
    ['::ffff:10.0.0.7', '10.0.0.7'],
    // Empieza como una IPv4 escrita en IPv6, pero no lo es.
    ['::fffe:cb00:7107', '0:0:0:0::/64'],
    ['1::ffff:cb00:7107', '1:0:0:0::/64'],
  ])('%s → %s', (address, network) => {
    expect(networkOf(address)).toBe(network);
  });

  it.each([
    '',
    'cualquiera',
    '203.0.113.7, 203.0.113.8',
    '203.0.113.7:443',
    '203.0.113',
    '0xcb.0.113.7',
    '[2001:db8::1]',
    '2001:db8::1::2',
    'fe80::1%eth0',
  ])('no es una dirección: %j', (address) => {
    expect(networkOf(address)).toBeNull();
  });
});
