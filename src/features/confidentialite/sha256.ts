/**
 * SHA-256, HMAC-SHA256 et PBKDF2-HMAC-SHA256 en TypeScript pur.
 * Aucune dépendance native : fonctionne sur Hermes, sur le web et dans Jest.
 * Vérifié contre FIPS 180-2, RFC 4231 et RFC 7914 (voir __tests__/crypto.test.ts).
 */

const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

const H0 = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];

const BLOC = 64;

/** Applique la fonction de compression à `etat` pour les 16 premiers mots de `w` (64 cases). */
function compresser(etat: Uint32Array, w: Uint32Array): void {
  for (let i = 16; i < 64; i += 1) {
    const a = w[i - 15] as number;
    const b = w[i - 2] as number;
    const s0 = ((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3);
    const s1 = ((b >>> 17) | (b << 15)) ^ ((b >>> 19) | (b << 13)) ^ (b >>> 10);
    w[i] = ((w[i - 16] as number) + s0 + (w[i - 7] as number) + s1) | 0;
  }
  let a = etat[0] as number;
  let b = etat[1] as number;
  let c = etat[2] as number;
  let d = etat[3] as number;
  let e = etat[4] as number;
  let f = etat[5] as number;
  let g = etat[6] as number;
  let h = etat[7] as number;
  for (let i = 0; i < 64; i += 1) {
    const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
    const ch = (e & f) ^ (~e & g);
    const t1 = (h + S1 + ch + (K[i] as number) + (w[i] as number)) | 0;
    const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
    const maj = (a & b) ^ (a & c) ^ (b & c);
    const t2 = (S0 + maj) | 0;
    h = g;
    g = f;
    f = e;
    e = (d + t1) | 0;
    d = c;
    c = b;
    b = a;
    a = (t1 + t2) | 0;
  }
  etat[0] = ((etat[0] as number) + a) | 0;
  etat[1] = ((etat[1] as number) + b) | 0;
  etat[2] = ((etat[2] as number) + c) | 0;
  etat[3] = ((etat[3] as number) + d) | 0;
  etat[4] = ((etat[4] as number) + e) | 0;
  etat[5] = ((etat[5] as number) + f) | 0;
  etat[6] = ((etat[6] as number) + g) | 0;
  etat[7] = ((etat[7] as number) + h) | 0;
}

function chargerBloc(w: Uint32Array, octets: Uint8Array, debut: number): void {
  for (let i = 0; i < 16; i += 1) {
    const j = debut + i * 4;
    w[i] =
      ((octets[j] as number) << 24) |
      ((octets[j + 1] as number) << 16) |
      ((octets[j + 2] as number) << 8) |
      (octets[j + 3] as number);
  }
}

/** Hache `donnees` en partant de `etat`, déjà nourri de `dejaTraites` octets. */
function finir(etat: Uint32Array, donnees: Uint8Array, dejaTraites: number): Uint8Array {
  const w = new Uint32Array(64);
  const longueur = donnees.length;
  const total = Math.ceil((longueur + 9) / BLOC) * BLOC;
  const tampon = new Uint8Array(total);
  tampon.set(donnees);
  tampon[longueur] = 0x80;
  const bits = (dejaTraites + longueur) * 8;
  const vue = new DataView(tampon.buffer);
  vue.setUint32(total - 8, Math.floor(bits / 0x100000000));
  vue.setUint32(total - 4, bits >>> 0);
  for (let i = 0; i < total; i += BLOC) {
    chargerBloc(w, tampon, i);
    compresser(etat, w);
  }
  const sortie = new Uint8Array(32);
  const vs = new DataView(sortie.buffer);
  for (let i = 0; i < 8; i += 1) vs.setUint32(i * 4, etat[i] as number);
  return sortie;
}

export function sha256(donnees: Uint8Array): Uint8Array {
  return finir(Uint32Array.from(H0), donnees, 0);
}

interface EtatsHmac {
  interne: Uint32Array;
  externe: Uint32Array;
}

/** États SHA-256 après le bloc clé ⊕ ipad / opad : calculés une seule fois. */
function etatsHmac(cle: Uint8Array): EtatsHmac {
  const k = new Uint8Array(BLOC);
  k.set(cle.length > BLOC ? sha256(cle) : cle);
  const w = new Uint32Array(64);
  const pad = new Uint8Array(BLOC);
  const interne = Uint32Array.from(H0);
  for (let i = 0; i < BLOC; i += 1) pad[i] = (k[i] as number) ^ 0x36;
  chargerBloc(w, pad, 0);
  compresser(interne, w);
  const externe = Uint32Array.from(H0);
  for (let i = 0; i < BLOC; i += 1) pad[i] = (k[i] as number) ^ 0x5c;
  chargerBloc(w, pad, 0);
  compresser(externe, w);
  return { interne, externe };
}

function hmacAvecEtats(etats: EtatsHmac, donnees: Uint8Array): Uint8Array {
  const interieur = finir(Uint32Array.from(etats.interne), donnees, BLOC);
  return finir(Uint32Array.from(etats.externe), interieur, BLOC);
}

export function hmacSha256(cle: Uint8Array, donnees: Uint8Array): Uint8Array {
  return hmacAvecEtats(etatsHmac(cle), donnees);
}

export function pbkdf2Sha256(
  motDePasse: Uint8Array,
  sel: Uint8Array,
  iterations: number,
  longueur: number,
): Uint8Array {
  if (!Number.isInteger(iterations) || iterations < 1) throw new RangeError('Itérations invalides');
  if (!Number.isInteger(longueur) || longueur < 1) throw new RangeError('Longueur invalide');
  const etats = etatsHmac(motDePasse);
  const sortie = new Uint8Array(longueur);
  const blocs = Math.ceil(longueur / 32);
  const entree = new Uint8Array(sel.length + 4);
  entree.set(sel);
  for (let i = 1; i <= blocs; i += 1) {
    new DataView(entree.buffer).setUint32(sel.length, i);
    let u = hmacAvecEtats(etats, entree);
    const t = Uint8Array.from(u);
    for (let n = 1; n < iterations; n += 1) {
      u = hmacAvecEtats(etats, u);
      for (let j = 0; j < 32; j += 1) t[j] = (t[j] as number) ^ (u[j] as number);
    }
    sortie.set(t.subarray(0, Math.min(32, longueur - (i - 1) * 32)), (i - 1) * 32);
  }
  return sortie;
}

/** Encodage UTF-8 sans dépendre de TextEncoder. */
export function utf8(texte: string): Uint8Array {
  const octets: number[] = [];
  for (const caractere of texte) {
    const c = caractere.codePointAt(0) as number;
    if (c < 0x80) octets.push(c);
    else if (c < 0x800) octets.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
    else if (c < 0x10000) octets.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    else octets.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 0x3f), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
  }
  return Uint8Array.from(octets);
}

export function versHex(octets: Uint8Array): string {
  let s = '';
  for (const o of octets) s += o.toString(16).padStart(2, '0');
  return s;
}

export function depuisHex(hex: string): Uint8Array {
  if (hex.length % 2 !== 0 || !/^[0-9a-f]*$/i.test(hex)) throw new RangeError('Hexadécimal invalide');
  const octets = new Uint8Array(hex.length / 2);
  for (let i = 0; i < octets.length; i += 1) octets[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return octets;
}

/** Comparaison en temps constant (les longueurs sont publiques). */
export function egalTempsConstant(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= (a[i] as number) ^ (b[i] as number);
  return diff === 0;
}
