import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { getRandomBytes } from 'expo-crypto';
import { useTranslation } from 'react-i18next';

import { authentifier, biometrieDisponible } from '@/features/confidentialite/biometrie';
import { definirPin } from '@/features/confidentialite/pin';
import { LONGUEUR_PSEUDO, nettoyerPseudo, useBrouillonDemarrage } from '@/features/session/demarrage';
import { useSession } from '@/features/session/session';
import { Bandeau, Bouton, Champ, ClavierPin, Ecran } from '@/ui';

type Etape = 'pseudo' | 'saisie' | 'confirmation' | 'biometrie';

/**
 * Création du compte local (D74) : prénom ou surnom, code à 6 chiffres,
 * biométrie facultative. Rien ne quitte le téléphone.
 */
export default function CreerCompte() {
  const { t } = useTranslation();
  const router = useRouter();
  const [etape, setEtape] = useState<Etape>('pseudo');
  const [saisiePseudo, setSaisiePseudo] = useState('');
  const [tente, setTente] = useState(false);
  const [premier, setPremier] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [occupe, setOccupe] = useState(false);

  const pseudo = nettoyerPseudo(saisiePseudo);
  const surtitre = t('demarrage.compte.creer');

  const validerPseudo = () => {
    setTente(true);
    if (pseudo) setEtape('saisie');
  };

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
      if (!base || !pseudo) throw new Error('Compte incomplet');
      // Laisse l'indicateur s'afficher avant le calcul de l'empreinte.
      await new Promise((r) => setTimeout(r, 16));
      await definirPin(base.coffre, pin, getRandomBytes);
      await base.depot.modifierReglages({ pseudo, langue: useBrouillonDemarrage.getState().langue });
      setOccupe(false);
      if (await biometrieDisponible()) setEtape('biometrie');
      else await entrer(false);
    } catch {
      setErreur(t('commun.erreur'));
      setOccupe(false);
    }
  };

  const retour = () => {
    setErreur(null);
    if (etape === 'pseudo') router.back();
    else if (etape === 'saisie') setEtape('pseudo');
    else if (etape === 'confirmation') setEtape('saisie');
  };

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
          <Bandeau ton="succes" message={`${t('demarrage.creer.bienvenue', { pseudo: pseudo ?? '' })} ${t('demarrage.protection.pret')}`} />
          {erreur ? <Bandeau ton="attention" message={erreur} /> : null}
        </View>
      </Ecran>
    );
  }

  return (
    <Ecran
      testID="ecran-creer-compte"
      onRetour={retour}
      surtitre={surtitre}
      titre={t('demarrage.creer.titre')}
      intro={t('demarrage.creer.aide')}
      pied={<Bouton testID="pseudo-continuer" libelle={t('commun.continuer')} onPress={validerPseudo} />}
    >
      <View className="px-ecran pt-4">
        <Champ
          testID="champ-pseudo"
          libelle={t('demarrage.creer.champ')}
          aide={t('demarrage.creer.champAide')}
          value={saisiePseudo}
          onChangeText={setSaisiePseudo}
          maxLength={LONGUEUR_PSEUDO}
          autoCapitalize="words"
          autoCorrect={false}
          autoComplete="off"
          textContentType="nickname"
          erreur={tente && !pseudo ? t('demarrage.creer.erreur') : null}
          onSubmitEditing={validerPseudo}
          returnKeyType="next"
        />
      </View>
    </Ecran>
  );
}
