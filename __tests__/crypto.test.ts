import { createHash, createHmac, pbkdf2Sync, randomBytes } from 'node:crypto';

import {
  depuisHex,
  egalTempsConstant,
  hmacSha256,
  pbkdf2Sha256,
  sha256,
  utf8,
  versHex,
} from '@/features/confidentialite/sha256';

const hex = (o: Uint8Array) => versHex(o);

describe('SHA-256 (FIPS 180-2)', () => {
  it.each([
    ['', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'],
    ['abc', 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'],
    [
      'abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq',
      '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1',
    ],
  ])('« %s »', (entree, attendu) => {
    expect(hex(sha256(utf8(entree)))).toBe(attendu);
  });

  it('concorde avec node:crypto sur des longueurs autour des limites de bloc', () => {
    for (const n of [55, 56, 63, 64, 65, 119, 120, 1000]) {
      const d = randomBytes(n);
      expect(hex(sha256(d))).toBe(createHash('sha256').update(d).digest('hex'));
    }
  });
});

describe('HMAC-SHA256 (RFC 4231)', () => {
  it('cas 1', () => {
    expect(hex(hmacSha256(new Uint8Array(20).fill(0x0b), utf8('Hi There')))).toBe(
      'b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7',
    );
  });

  it('cas 6 : clé plus longue qu’un bloc', () => {
    const cle = new Uint8Array(131).fill(0xaa);
    const msg = utf8('Test Using Larger Than Block-Size Key - Hash Key First');
    expect(hex(hmacSha256(cle, msg))).toBe('60e431591ee0b67f0d8a26aacbf5b77f8e0bc6213728c5140546040f0ee37f54');
  });

  it('concorde avec node:crypto', () => {
    const cle = randomBytes(40);
    const msg = randomBytes(300);
    expect(hex(hmacSha256(cle, msg))).toBe(createHmac('sha256', cle).update(msg).digest('hex'));
  });
});

describe('PBKDF2-HMAC-SHA256', () => {
  it('RFC 7914 §11 : passwd / salt, 1 itération, 64 octets', () => {
    expect(hex(pbkdf2Sha256(utf8('passwd'), utf8('salt'), 1, 64))).toBe(
      '55ac046e56e3089fec1691c22544b605f94185216dde0465e68b9d57c20dacbc' +
        '49ca9cccf179b645991664b39d77ef317c71b845b1e30bd509112041d3a19783',
    );
  });

  it('password / salt, 4096 itérations', () => {
    expect(hex(pbkdf2Sha256(utf8('password'), utf8('salt'), 4096, 32))).toBe(
      'c5e478d59288c841aa530db6845c4c8d962893a001ce4e11a4963873aa98134a',
    );
  });

  it('concorde avec node:crypto pour un PIN à 15 000 itérations', () => {
    const sel = randomBytes(16);
    expect(hex(pbkdf2Sha256(utf8('048213'), sel, 15000, 32))).toBe(
      pbkdf2Sync('048213', sel, 15000, 32, 'sha256').toString('hex'),
    );
  });

  it('paramètres invalides', () => {
    expect(() => pbkdf2Sha256(utf8('a'), utf8('b'), 0, 32)).toThrow(RangeError);
    expect(() => pbkdf2Sha256(utf8('a'), utf8('b'), 1, 0)).toThrow(RangeError);
  });
});

describe('outils', () => {
  it('UTF-8 identique à Buffer', () => {
    const texte = 'aé€𝄞 mokɔlɔ';
    expect(hex(utf8(texte))).toBe(Buffer.from(texte, 'utf8').toString('hex'));
  });

  it('hexadécimal aller-retour et refus des entrées invalides', () => {
    expect(hex(depuisHex('00ff10'))).toBe('00ff10');
    expect(() => depuisHex('abc')).toThrow(RangeError);
    expect(() => depuisHex('zz')).toThrow(RangeError);
  });

  it('comparaison en temps constant', () => {
    expect(egalTempsConstant(depuisHex('0102'), depuisHex('0102'))).toBe(true);
    expect(egalTempsConstant(depuisHex('0102'), depuisHex('0103'))).toBe(false);
    expect(egalTempsConstant(depuisHex('01'), depuisHex('0102'))).toBe(false);
  });
});
