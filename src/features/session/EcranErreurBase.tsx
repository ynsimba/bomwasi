import { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { FeuilleEffacement } from '@/features/confidentialite/FeuilleEffacement';
import { Bandeau, Bouton, Ecran } from '@/ui';

import { useSession } from './session';

export function EcranErreurBase() {
  const { t } = useTranslation();
  const erreur = useSession((s) => s.erreur) ?? 'inconnue';
  const demarrer = useSession((s) => s.demarrer);
  const [feuille, setFeuille] = useState(false);

  return (
    <Ecran
      testID="ecran-erreur-base"
      titre={t('erreurBase.titre')}
      pied={
        <>
          <Bouton libelle={t('commun.reessayer')} onPress={() => void demarrer()} />
          {erreur === 'version' ? null : (
            <Bouton variante="discret" libelle={t('erreurBase.effacer')} onPress={() => setFeuille(true)} />
          )}
        </>
      }
    >
      <View className="px-ecran pt-4">
        <Bandeau ton="attention" message={t(`erreurBase.${erreur}`)} />
      </View>
      <FeuilleEffacement visible={feuille} onFermer={() => setFeuille(false)} />
    </Ecran>
  );
}
