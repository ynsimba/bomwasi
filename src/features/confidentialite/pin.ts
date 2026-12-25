import { clesCoffre, type Coffre } from '@/data/coffre-type';
import { delaiAttenteSecondes, estPinValide } from '@/domain/verrou';

import { depuisHex, egalTempsConstant, pbkdf2Sha256, utf8, versHex } from './sha256';

export const ITERATIONS_PIN = 15_000;
const OCTETS_SEL = 16;
const OCTETS_EMPREINTE = 32;

interface EnregistrementPin {
  v: 1;
  sel: string;
  empreinte: string;
  iterations: number;
}

interface Tentatives {
  erreurs: number;
  /** Horodatage de la dernière erreur (ms). */
  derniere: number;
}

export type ResultatPin =
  | { ok: true }
  | { ok: false; raison: 'attente'; attenteMs: number }
  | { ok: false; raison: 'incorrect'; erreurs: number; attenteMs: number }
  | { ok: false; raison: 'absent' };

function deriver(pin: string, sel: Uint8Array, iterations: number): Uint8Array {
  return pbkdf2Sha256(utf8(pin), sel, iterations, OCTETS_EMPREINTE);
}

async function lireJson<T>(coffre: Coffre, cle: string): Promise<T | null> {
  const brut = await coffre.lire(cle);
  if (brut === null) return null;
  try {
    return JSON.parse(brut) as T;
  } catch {
    return null;
  }
}

/** Ne stocke que le sel et l'empreinte dérivée, jamais le PIN. */
export async function definirPin(coffre: Coffre, pin: string, aleatoire: (n: number) => Uint8Array): Promise<void> {
  if (!estPinValide(pin)) throw new RangeError('PIN invalide');
  const sel = aleatoire(OCTETS_SEL);
  const enregistrement: EnregistrementPin = {
    v: 1,
    sel: versHex(sel),
    empreinte: versHex(deriver(pin, sel, ITERATIONS_PIN)),
    iterations: ITERATIONS_PIN,
  };
  await coffre.ecrire(clesCoffre.pin, JSON.stringify(enregistrement));
  await coffre.effacer(clesCoffre.tentatives);
}

export async function pinDefini(coffre: Coffre): Promise<boolean> {
  return (await lireJson<EnregistrementPin>(coffre, clesCoffre.pin)) !== null;
}

export async function supprimerPin(coffre: Coffre): Promise<void> {
  await coffre.effacer(clesCoffre.pin);
  await coffre.effacer(clesCoffre.tentatives);
}

/** Attente restante avant un nouvel essai (0 si aucun délai). */
export async function attenteRestante(coffre: Coffre, maintenant: number): Promise<number> {
  const t = await lireJson<Tentatives>(coffre, clesCoffre.tentatives);
  if (!t) return 0;
  const fin = t.derniere + delaiAttenteSecondes(t.erreurs) * 1000;
  return Math.max(0, fin - maintenant);
}

export async function verifierPin(coffre: Coffre, pin: string, maintenant: number): Promise<ResultatPin> {
  const enregistrement = await lireJson<EnregistrementPin>(coffre, clesCoffre.pin);
  if (!enregistrement) return { ok: false, raison: 'absent' };
  const attente = await attenteRestante(coffre, maintenant);
  if (attente > 0) return { ok: false, raison: 'attente', attenteMs: attente };

  const attendu = depuisHex(enregistrement.empreinte);
  const calcule = deriver(pin, depuisHex(enregistrement.sel), enregistrement.iterations);
  if (estPinValide(pin) && egalTempsConstant(attendu, calcule)) {
    await coffre.effacer(clesCoffre.tentatives);
    return { ok: true };
  }
  const precedentes = await lireJson<Tentatives>(coffre, clesCoffre.tentatives);
  const erreurs = (precedentes?.erreurs ?? 0) + 1;
  await coffre.ecrire(clesCoffre.tentatives, JSON.stringify({ erreurs, derniere: maintenant } satisfies Tentatives));
  return { ok: false, raison: 'incorrect', erreurs, attenteMs: delaiAttenteSecondes(erreurs) * 1000 };
}
