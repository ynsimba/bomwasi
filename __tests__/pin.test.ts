import { randomBytes } from 'node:crypto';

import { clesCoffre, creerCoffreMemoire } from '@/data/coffre-type';
import {
  attenteRestante,
  definirPin,
  pinDefini,
  supprimerPin,
  verifierPin,
} from '@/features/confidentialite/pin';

const aleatoire = (n: number) => new Uint8Array(randomBytes(n));

describe('PIN', () => {
  it('ne stocke jamais le PIN en clair', async () => {
    const coffre = creerCoffreMemoire();
    await definirPin(coffre, '482913', aleatoire);
    const brut = (await coffre.lire(clesCoffre.pin)) ?? '';
    expect(brut).not.toContain('482913');
    expect(JSON.parse(brut)).toMatchObject({ v: 1, iterations: 15000 });
    expect(await pinDefini(coffre)).toBe(true);
  });

  it('refuse un PIN mal formé', async () => {
    await expect(definirPin(creerCoffreMemoire(), '12345', aleatoire)).rejects.toThrow(RangeError);
  });

  it('vérifie, compte les erreurs et impose un délai après 5 erreurs', async () => {
    const coffre = creerCoffreMemoire();
    await definirPin(coffre, '482913', aleatoire);
    let t = 1_000_000;
    for (let i = 1; i <= 4; i += 1) {
      expect(await verifierPin(coffre, '000000', t)).toEqual({ ok: false, raison: 'incorrect', erreurs: i, attenteMs: 0 });
    }
    expect(await verifierPin(coffre, '000000', t)).toEqual({
      ok: false,
      raison: 'incorrect',
      erreurs: 5,
      attenteMs: 30_000,
    });
    // Pendant l'attente, même le bon PIN est refusé sans être vérifié.
    expect(await verifierPin(coffre, '482913', t + 10_000)).toEqual({ ok: false, raison: 'attente', attenteMs: 20_000 });
    expect(await attenteRestante(coffre, t + 10_000)).toBe(20_000);
    t += 30_000;
    expect(await verifierPin(coffre, '482913', t)).toEqual({ ok: true });
    expect(await attenteRestante(coffre, t)).toBe(0);
  });

  it('une entrée non numérique échoue', async () => {
    const coffre = creerCoffreMemoire();
    await definirPin(coffre, '482913', aleatoire);
    expect((await verifierPin(coffre, 'abcdef', 0)).ok).toBe(false);
  });

  it('PIN absent, données corrompues et suppression', async () => {
    const coffre = creerCoffreMemoire();
    expect(await verifierPin(coffre, '123456', 0)).toEqual({ ok: false, raison: 'absent' });
    await coffre.ecrire(clesCoffre.pin, '{pas du json');
    expect(await pinDefini(coffre)).toBe(false);
    await definirPin(coffre, '123456', aleatoire);
    await supprimerPin(coffre);
    expect(await pinDefini(coffre)).toBe(false);
  });
});
