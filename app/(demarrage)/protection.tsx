import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { getRandomBytes, randomUUID } from 'expo-crypto';
import { useTranslation } from 'react-i18next';

import { authentifier, biometrieDisponible } from '@/features/confidentialite/biometrie';
import { definirPin } from '@/features/confidentialite/pin';
import { NB_ETAPES_DEMARRAGE, terminerDemarrage, useBrouillonDemarrage } from '@/features/session/demarrage';
import { useSession } from '@/features/session/session';
import { Bandeau, Bouton, ClavierPin, Ecran, Texte } from '@/ui';

type Etape = 'choix' | 'saisie' | 'confirmation' | 'biometrie';

export default function Protection() {
  const { t } = useTranslation();
  const router = useRouter();
  const [etape, setEtape] = useState<Etape>('choix');
  const [premier, setPremier] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [occupe, setOccupe] = useState(false);

  const terminer = async (biometrie: boolean) => {
    setOccupe(true);
    try {
      const s = useSession.getState();
      if (!s.base) throw new Error('Base fermée');
      await terminerDemarrage(s.base.depot, useBrouillonDemarrage.getState(), s.jour, {
        biometrie,
        nouvelId: randomUUID,
      });
      await s.actualiserPin();
      await s.recharger();
      useBrouillonDemarrage.getState().reinitialiser();
      router.replace('/');
    } catch {
      setErreur(t('commun.erreur'));
      setOccupe(false);
    }
  };

  const confirmer = async (pin: string) => {
    if (pin !== premier) {
      setPremier('');
      setErreur(t('demarrage.protection.different'));
      setEtape('saisie');
      return;
    }
    setOccupe(true);
    const base = useSession.getState().base;
    if (!base) {
      setErreur(t('commun.erreur'));
      setOccupe(false);
      return;
    }
    // Laisse l'indicateur s'afficher avant le calcul de l'empreinte.
    await new Promise((r) => setTimeout(r, 16));
    await definirPin(base.coffre, pin, getRandomBytes);
    setOccupe(false);
    if (await biometrieDisponible()) setEtape('biometrie');
    else await terminer(false);
  };

  const retour = () => {
    setErreur(null);
    if (etape === 'choix') router.back();
    else if (etape === 'confirmation') setEtape('saisie');
    else if (etape === 'saisie') setEtape('choix');
  };

  const surtitre = t('commun.etape', { n: 7, total: NB_ETAPES_DEMARRAGE });

  if (etape === 'saisie' || etape === 'confirmation') {
    return (
      <Ecran testID={`ecran-pin-${etape}`} onRetour={retour} surtitre={surtitre}>
        <View className="gap-6 px-ecran pt-6">
          <ClavierPin
            titre={etape === 'saisie' ? t('demarrage.protection.saisir') : t('demarrage.protection.confirmer')}
            erreur={erreur}
            desactive={occupe}
            onComplet={(pin) => {
              setErreur(null);
              if (etape === 'saisie') {
                setPremier(pin);
                setEtape('confirmation');
              } else {
                void confirmer(pin);
              }
            }}
          />
          <Bandeau ton="attention" message={t('demarrage.protection.avertissement')} />
        </View>
      </Ecran>
    );
  }

  if (etape === 'biometrie') {
    return (
      <Ecran
        testID="ecran-biometrie"
        surtitre={surtitre}
        titre={t('demarrage.protection.biometrieTitre')}
        intro={t('demarrage.protection.biometrieAide')}
        pied={
          <>
            <Bouton
              libelle={t('demarrage.protection.activer')}
              chargement={occupe}
              onPress={async () => {
                const ok = await authentifier(t('verrou.biometriePrompt'), t('commun.annuler'));
                await terminer(ok);
              }}
            />
            <Bouton variante="discret" libelle={t('demarrage.protection.plusTard')} onPress={() => void terminer(false)} />
          </>
        }
      >
        <View className="px-ecran pt-4">
          <Bandeau ton="succes" message={t('demarrage.protection.pret')} />
        </View>
      </Ecran>
    );
  }

  return (
    <Ecran
      testID="ecran-protection"
      onRetour={retour}
      surtitre={surtitre}
      titre={t('demarrage.protection.titre')}
      intro={t('demarrage.protection.aide')}
      pied={
        <>
          <Bouton testID="creer-code" libelle={t('demarrage.protection.creer')} onPress={() => setEtape('saisie')} />
          <Bouton
            testID="sans-code"
            variante="discret"
            chargement={occupe}
            libelle={t('demarrage.protection.sansCode')}
            onPress={() => void terminer(false)}
          />
        </>
      }
    >
      <View className="gap-4 px-ecran pt-4">
        <Bandeau ton="attention" message={t('demarrage.protection.avertissement')} />
        <Texte variante="corps" ton="encre-douce">
          {t('demarrage.protection.sansCodeExplication')}
        </Texte>
        {erreur ? <Bandeau ton="attention" message={erreur} /> : null}
      </View>
    </Ecran>
  );
}
