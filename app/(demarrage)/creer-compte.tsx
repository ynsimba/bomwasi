import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { getRandomBytes } from 'expo-crypto';
import { useTranslation } from 'react-i18next';

import { authentifier, typeBiometrie, type TypeBiometrie } from '@/features/confidentialite/biometrie';
import { definirPin } from '@/features/confidentialite/pin';
import { useBrouillonDemarrage } from '@/features/session/demarrage';
import { useSession } from '@/features/session/session';
import { Bandeau, Bouton, ClavierPin, Ecran } from '@/ui';

type Etape = 'saisie' | 'confirmation' | 'biometrie';

/**
 * Création du compte local (D74, D75) : un code à 6 chiffres saisi deux fois,
 * biométrie facultative. Le prénom, facultatif, est demandé dans « Mon cycle ».
 * Rien ne quitte le téléphone.
 */
export default function CreerCompte() {
  const { t } = useTranslation();
  const router = useRouter();
  const [etape, setEtape] = useState<Etape>('saisie');
  const [premier, setPremier] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [occupe, setOccupe] = useState(false);
  const [typeBio, setTypeBio] = useState<TypeBiometrie>('autre');

  const surtitre = t('demarrage.compte.creer');

  /** Le compte existe : l'aiguillage mène aux questions de démarrage. */
  const entrer = async (biometrie: boolean) => {
    setOccupe(true);
    try {
      const s = useSession.getState();
      if (!s.base) throw new Error('Base fermée');
      if (biometrie) await s.base.depot.modifierReglages({ biometrie: true });
      await s.actualiserPin();
      await s.recharger();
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
    try {
      const base = useSession.getState().base;
      if (!base) throw new Error('Base fermée');
      // Laisse l'indicateur s'afficher avant le calcul de l'empreinte.
      await new Promise((r) => setTimeout(r, 16));
      await definirPin(base.coffre, pin, getRandomBytes);
      await base.depot.modifierReglages({ langue: useBrouillonDemarrage.getState().langue });
      setOccupe(false);
      const type = await typeBiometrie();
      if (type) {
        setTypeBio(type);
        setEtape('biometrie');
      } else await entrer(false);
    } catch {
      setErreur(t('commun.erreur'));
      setOccupe(false);
    }
  };

  const retour = () => {
    setErreur(null);
    if (etape === 'saisie') router.back();
    else if (etape === 'confirmation') setEtape('saisie');
  };

  if (etape !== 'biometrie') {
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

  return (
    <Ecran
      testID="ecran-biometrie"
      surtitre={surtitre}
      titre={t('demarrage.protection.biometrieTitre', { nom: t(`biometrie.${typeBio}`) })}
      intro={t('demarrage.protection.biometrieAide')}
      pied={
        <>
          <Bouton
            testID="biometrie-activer"
            libelle={t('demarrage.protection.activer')}
            chargement={occupe}
            onPress={async () => {
              const ok = await authentifier(t('verrou.biometriePrompt'), t('commun.annuler'));
              await entrer(ok);
            }}
          />
          <Bouton testID="biometrie-plus-tard" variante="discret" libelle={t('demarrage.protection.plusTard')} onPress={() => void entrer(false)} />
        </>
      }
    >
      <View className="gap-3 px-ecran pt-4">
        <Bandeau ton="succes" message={t('demarrage.protection.pret')} />
        {erreur ? <Bandeau ton="attention" message={erreur} /> : null}
      </View>
    </Ecran>
  );
}
