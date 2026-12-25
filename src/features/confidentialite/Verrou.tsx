import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { useSession } from '@/features/session/session';
import { Bouton, ClavierPin, Icone, iconesMetier, Texte } from '@/ui';

import { authentifier } from './biometrie';
import { FeuilleEffacement } from './FeuilleEffacement';
import { attenteRestante, verifierPin } from './pin';

export function libelleAttente(ms: number, t: (cle: 'duree.secondes' | 'duree.minutes', o: { n: number }) => string) {
  const secondes = Math.ceil(ms / 1000);
  return secondes < 60 ? t('duree.secondes', { n: secondes }) : t('duree.minutes', { n: Math.ceil(secondes / 60) });
}

/** Écran de verrouillage posé au-dessus de l'application (l'état de navigation est conservé). */
export function Verrou() {
  const { t } = useTranslation();
  const coffre = useSession((s) => s.base?.coffre ?? null);
  const biometrie = useSession((s) => s.reglages.biometrie);
  const deverrouiller = useSession((s) => s.deverrouiller);
  const [erreur, setErreur] = useState<string | null>(null);
  const [attente, setAttente] = useState(0);
  const [occupe, setOccupe] = useState(false);
  const [oubli, setOubli] = useState(false);
  const biometrieTentee = useRef(false);

  const lancerBiometrie = useCallback(async () => {
    if (await authentifier(t('verrou.biometriePrompt'), t('commun.annuler'))) deverrouiller();
  }, [deverrouiller, t]);

  useEffect(() => {
    if (!coffre) return;
    void attenteRestante(coffre, Date.now()).then(setAttente);
  }, [coffre]);

  useEffect(() => {
    if (attente <= 0 || !coffre) return;
    const minuteur = setInterval(() => {
      void attenteRestante(coffre, Date.now()).then((restant) => {
        setAttente(restant);
        if (restant <= 0) setErreur(null);
      });
    }, 1000);
    return () => clearInterval(minuteur);
  }, [attente, coffre]);

  useEffect(() => {
    if (biometrie && !biometrieTentee.current) {
      biometrieTentee.current = true;
      void lancerBiometrie();
    }
  }, [biometrie, lancerBiometrie]);

  const essayer = async (pin: string) => {
    if (!coffre) return;
    setOccupe(true);
    await new Promise((r) => setTimeout(r, 16));
    const r = await verifierPin(coffre, pin, Date.now());
    setOccupe(false);
    if (r.ok) {
      setErreur(null);
      deverrouiller();
    } else if (r.raison === 'absent') {
      deverrouiller();
    } else if (r.attenteMs > 0) {
      setAttente(r.attenteMs);
      setErreur(t('verrou.attente', { duree: libelleAttente(r.attenteMs, t) }));
    } else {
      setErreur(t('verrou.incorrect'));
    }
  };

  const message =
    attente > 0 ? t('verrou.attente', { duree: libelleAttente(attente, t) }) : erreur;

  return (
    <View style={StyleSheet.absoluteFill} className="bg-fond" testID="verrou" accessibilityViewIsModal>
      <SafeAreaView edges={['top', 'bottom']} className="flex-1 justify-center gap-6 px-ecran">
        <View className="items-center gap-2">
          <Icone icone={iconesMetier.verrou} taille={24} ton="indigo" />
          <Texte variante="titre-3">{t('app.nom')}</Texte>
        </View>
        <ClavierPin
          titre={t('verrou.titre')}
          erreur={message}
          desactive={occupe || attente > 0}
          onBiometrie={biometrie ? () => void lancerBiometrie() : undefined}
          onComplet={(pin) => void essayer(pin)}
        />
        <Bouton testID="code-oublie" variante="discret" libelle={t('verrou.oublie')} onPress={() => setOubli(true)} />
      </SafeAreaView>
      <FeuilleEffacement
        visible={oubli}
        onFermer={() => setOubli(false)}
        titre={t('verrou.oublieTitre')}
        explication={t('verrou.oublieTexte')}
      />
    </View>
  );
}
