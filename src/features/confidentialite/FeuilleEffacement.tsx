import { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Bandeau, Bouton, Feuille, Texte } from '@/ui';

import { effacerToutesLesDonnees } from './effacement';

export interface PropsFeuilleEffacement {
  visible: boolean;
  onFermer: () => void;
  /** Première étape facultative (ex. code oublié) avant la confirmation. */
  titre?: string;
  explication?: string;
}

/** Effacement total en deux étapes, avec confirmation explicite et définitive. */
export function FeuilleEffacement({ visible, onFermer, titre, explication }: PropsFeuilleEffacement) {
  const { t } = useTranslation();
  const [confirmation, setConfirmation] = useState(!explication);
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState(false);

  const fermer = () => {
    setConfirmation(!explication);
    setErreur(false);
    onFermer();
  };

  return (
    <Feuille
      testID="feuille-effacement"
      visible={visible}
      titre={confirmation ? t('verrou.confirmerTitre') : (titre ?? t('verrou.confirmerTitre'))}
      onFermer={fermer}
    >
      <View className="gap-4">
        <Texte variante="corps">{confirmation ? t('verrou.confirmerTexte') : explication}</Texte>
        {erreur ? <Bandeau ton="attention" message={t('commun.erreur')} /> : null}
        {confirmation ? (
          <Bouton
            testID="effacement-confirmer"
            libelle={t('verrou.confirmer')}
            chargement={occupe}
            onPress={async () => {
              setOccupe(true);
              try {
                await effacerToutesLesDonnees();
                fermer();
              } catch {
                setErreur(true);
              } finally {
                setOccupe(false);
              }
            }}
          />
        ) : (
          <Bouton testID="effacement-etape1" variante="secondaire" libelle={t('verrou.effacer')} onPress={() => setConfirmation(true)} />
        )}
        <Bouton variante="discret" libelle={t('commun.annuler')} onPress={fermer} />
      </View>
    </Feuille>
  );
}
