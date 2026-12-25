import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { getRandomBytes } from 'expo-crypto';
import { useTranslation } from 'react-i18next';

import { delaisVerrouillage } from '@/domain/verrou';
import { authentifier, biometrieDisponible } from '@/features/confidentialite/biometrie';
import { definirPin, supprimerPin, verifierPin } from '@/features/confidentialite/pin';
import { libelleAttente } from '@/features/confidentialite/Verrou';
import { useSession } from '@/features/session/session';
import { Bandeau, ClavierPin, Ecran, iconesMetier, Interrupteur, LigneListe, Puce, Texte } from '@/ui';

/** Parcours du code : vérifier l'actuel, puis saisir et confirmer le nouveau. */
type Parcours = 'creer' | 'changer' | 'supprimer';
type Etape = 'actuel' | 'nouveau' | 'confirmation';

function premiereEtape(p: Parcours): Etape {
  return p === 'creer' ? 'nouveau' : 'actuel';
}

export default function EcranSecurite() {
  const { t } = useTranslation();
  const router = useRouter();
  const base = useSession((s) => s.base);
  const pinActif = useSession((s) => s.pinActif);
  const reglages = useSession((s) => s.reglages);
  const modifierReglages = useSession((s) => s.modifierReglages);
  const actualiserPin = useSession((s) => s.actualiserPin);
  const [parcours, setParcours] = useState<Parcours | null>(null);
  const [etape, setEtape] = useState<Etape>('nouveau');
  const [nouveau, setNouveau] = useState('');
  const [erreurPin, setErreurPin] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [erreur, setErreur] = useState(false);
  const [bioDispo, setBioDispo] = useState(false);

  useEffect(() => {
    let actif = true;
    void biometrieDisponible().then((d) => {
      if (actif) setBioDispo(d);
    });
    return () => {
      actif = false;
    };
  }, []);

  const commencer = (p: Parcours) => {
    setParcours(p);
    setEtape(premiereEtape(p));
    setNouveau('');
    setErreurPin(null);
    setMessage(null);
  };

  const terminer = (texte: string) => {
    setParcours(null);
    setMessage(texte);
  };

  const saisir = async (pin: string) => {
    if (!base || !parcours) return;
    setErreurPin(null);
    try {
      if (etape === 'actuel') {
        const r = await verifierPin(base.coffre, pin, Date.now());
        if (!r.ok) {
          setErreurPin(
            r.raison === 'attente' || (r.raison === 'incorrect' && r.attenteMs > 0)
              ? t('verrou.attente', { duree: libelleAttente(r.attenteMs, t) })
              : t('securite.codeIncorrect'),
          );
          return;
        }
        if (parcours === 'supprimer') {
          await supprimerPin(base.coffre);
          await modifierReglages({ biometrie: false });
          await actualiserPin();
          terminer(t('securite.codeSupprime'));
          return;
        }
        setEtape('nouveau');
        return;
      }
      if (etape === 'nouveau') {
        setNouveau(pin);
        setEtape('confirmation');
        return;
      }
      if (pin !== nouveau) {
        setErreurPin(t('demarrage.protection.different'));
        setEtape('nouveau');
        return;
      }
      await definirPin(base.coffre, pin, getRandomBytes);
      await actualiserPin();
      terminer(t(parcours === 'creer' ? 'securite.codeCree' : 'securite.codeChange'));
    } catch {
      setErreurPin(t('commun.erreur'));
    }
  };

  const modifier = (modifs: Parameters<typeof modifierReglages>[0]) => {
    setErreur(false);
    void modifierReglages(modifs).catch(() => setErreur(true));
  };

  const basculerBiometrie = async (valeur: boolean) => {
    if (valeur && !(await authentifier(t('securite.biometriePrompt'), t('commun.annuler')))) return;
    modifier({ biometrie: valeur });
  };

  if (parcours) {
    const titres: Record<Etape, string> = {
      actuel: t('securite.saisirActuel'),
      nouveau: t('demarrage.protection.saisir'),
      confirmation: t('demarrage.protection.confirmer'),
    };
    return (
      <Ecran testID={`ecran-code-${etape}`} onRetour={() => setParcours(null)} titre={t(`securite.parcours.${parcours}`)}>
        <View className="pt-6">
          <ClavierPin titre={titres[etape]} erreur={erreurPin} onComplet={(pin) => void saisir(pin)} />
        </View>
      </Ecran>
    );
  }

  return (
    <Ecran testID="ecran-securite" onRetour={() => router.back()} titre={t('securite.titre')}>
      <View className="gap-8 pt-4">
        {message ? <Bandeau ton="succes" testID="securite-message" message={message} /> : null}

        <View className="gap-2">
          <View className="px-ecran">
            <Texte variante="titre-3">{t('securite.code')}</Texte>
          </View>
          <View className="border-t border-encre-douce/30">
            {pinActif ? (
              <>
                <LigneListe
                  testID="changer-code"
                  icone={iconesMetier.verrou}
                  titre={t('securite.changerCode')}
                  onPress={() => commencer('changer')}
                />
                <LigneListe
                  testID="supprimer-code"
                  icone={iconesMetier.suppression}
                  titre={t('securite.supprimerCode')}
                  sousTitre={t('securite.supprimerCodeAide')}
                  onPress={() => commencer('supprimer')}
                />
              </>
            ) : (
              <LigneListe
                testID="creer-code"
                icone={iconesMetier.verrou}
                titre={t('securite.creerCode')}
                sousTitre={t('securite.creerCodeAide')}
                onPress={() => commencer('creer')}
              />
            )}
            {pinActif && bioDispo ? (
              <Interrupteur
                testID="securite-biometrie"
                libelle={t('securite.biometrie')}
                aide={t('securite.biometrieAide')}
                valeur={reglages.biometrie}
                onChange={(v) => void basculerBiometrie(v)}
              />
            ) : null}
          </View>
          {pinActif ? (
            <View className="px-ecran">
              <Texte variante="petit" ton="encre-douce">
                {t('securite.oubliAvertissement')}
              </Texte>
            </View>
          ) : null}
        </View>

        {pinActif ? (
          <View className="gap-3 px-ecran">
            <Texte variante="titre-3">{t('securite.delai')}</Texte>
            <View accessibilityRole="radiogroup" className="gap-2">
              {delaisVerrouillage.map((d) => (
                <Puce
                  key={d}
                  testID={`delai-${d}`}
                  mode="radio"
                  libelle={t(`securite.delais.d${d}`)}
                  selectionnee={reglages.delaiVerrouillage === d}
                  onPress={() => modifier({ delaiVerrouillage: d })}
                />
              ))}
            </View>
          </View>
        ) : null}

        <View className="border-t border-encre-douce/30">
          <Interrupteur
            testID="securite-captures"
            libelle={t('securite.captures')}
            aide={t('securite.capturesAide')}
            valeur={reglages.bloquerCaptures}
            onChange={(v) => modifier({ bloquerCaptures: v })}
          />
        </View>

        {erreur ? <Bandeau ton="attention" message={t('commun.erreur')} /> : null}
      </View>
    </Ecran>
  );
}
