import { Platform, Switch, View } from 'react-native';

import { Texte } from './Texte';
import { useCouleurs } from './theme';

export interface PropsInterrupteur {
  libelle: string;
  aide?: string;
  valeur: boolean;
  onChange: (valeur: boolean) => void;
  desactive?: boolean;
  testID?: string;
}

/** Ligne pleine largeur avec interrupteur ; toute la ligne est la cible (>= 48 dp). */
export function Interrupteur({ libelle, aide, valeur, onChange, desactive, testID }: PropsInterrupteur) {
  const c = useCouleurs();
  return (
    <View className="min-h-14 flex-row items-center gap-4 px-5 py-3">
      <View className="flex-1 gap-1">
        <Texte variante="corps">{libelle}</Texte>
        {aide ? (
          <Texte variante="petit" ton="encre-douce">
            {aide}
          </Texte>
        ) : null}
      </View>
      <Switch
        testID={testID}
        accessibilityLabel={libelle}
        accessibilityHint={aide}
        value={valeur}
        disabled={desactive}
        onValueChange={onChange}
        trackColor={{ false: c['encre-douce'], true: c.indigo }}
        thumbColor={c.fond}
        // react-native-web ignore thumbColor quand l'interrupteur est activé.
        {...(Platform.OS === 'web' ? { activeThumbColor: c.fond } : null)}
      />
    </View>
  );
}
