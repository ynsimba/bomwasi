import { Pressable, View } from 'react-native';
import Animated, { ReduceMotion, ZoomIn } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';

import { langues, type Langue } from '@/i18n';

import { useEntree } from './Apparition';
import { aria, CoucheEtats, useEtats } from './Etats';
import { Icone } from './Icone';
import { iconesInterface } from './icons';
import { Texte, type TonTexte } from './Texte';

/** Pastille de chaque langue : fond et teinte de la palette, jamais seuls porteurs du sens (le nom est écrit). */
const pastilles: Record<Langue, { fond: string; ton: TonTexte }> = {
  fr: { fond: 'bg-rose-pale', ton: 'terre' },
  ln: { fond: 'bg-peche', ton: 'terre' },
  en: { fond: 'bg-lilas', ton: 'indigo' },
};

interface PropsOption {
  langue: Langue;
  choisie: boolean;
  dansCarte: boolean;
  onPress: () => void;
  testID: string;
}

function OptionLangue({ langue, choisie, dansCarte, onPress, testID }: PropsOption) {
  const { t } = useTranslation();
  const siMouvement = useEntree();
  const etats = useEtats({ echelle: 0.98, montee: 1 });
  const nom = t(`langue.${langue}`);
  const fond = dansCarte ? 'bg-fond' : 'bg-surface';
  return (
    <Animated.View style={etats.style}>
      <Pressable
        testID={testID}
        {...etats.gestes}
        accessibilityRole="radio"
        accessibilityLabel={nom}
        accessibilityState={{ checked: choisie }}
        {...aria({ checked: choisie })}
        onPress={onPress}
        className={`min-h-16 flex-row items-center gap-4 rounded-carte border-2 px-4 py-3 ${fond} ${
          choisie ? 'border-indigo' : 'border-transparent'
        }`}
      >
        <CoucheEtats etats={etats} rayon={28} />
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className={`h-12 w-12 items-center justify-center rounded-full ${pastilles[langue].fond}`}
        >
          <Texte variante="etiquette" ton={pastilles[langue].ton} maxFontSizeMultiplier={1.25}>
            {t(`langue.codes.${langue}`)}
          </Texte>
        </View>
        <View className="flex-1 gap-0.5">
          {/* Chaque nom dans sa propre langue et sa propre police (Noto pour le lingala). */}
          <Texte variante="corps-fort" langue={langue}>
            {nom}
          </Texte>
          <Texte variante="petit" ton="encre-douce" langue={langue}>
            {t(`langue.salutations.${langue}`)}
          </Texte>
        </View>
        <View
          className={`h-8 w-8 items-center justify-center rounded-full border-2 ${
            choisie ? 'border-indigo bg-indigo' : 'border-encre/30'
          }`}
        >
          {choisie ? (
            <Animated.View entering={siMouvement(ZoomIn.springify().damping(12).reduceMotion(ReduceMotion.System))}>
              <Icone icone={iconesInterface.valide} taille={22} ton="sur-indigo" />
            </Animated.View>
          ) : null}
        </View>
      </Pressable>
    </Animated.View>
  );
}

export interface PropsChoixLangue {
  valeur: Langue;
  onChoisir: (langue: Langue) => void;
  /** Préfixe des identifiants de test : `${prefixe}-fr`, `${prefixe}-ln`, `${prefixe}-en`. */
  prefixe?: string;
  /** Dans une carte (`CarteReglage`) : options sur le fond de l'écran, sans marges latérales. */
  dansCarte?: boolean;
}

/**
 * Choix de la langue : une option par langue, son nom écrit dans cette langue,
 * une salutation pour la reconnaître et un rond coché pour la langue choisie.
 */
export function ChoixLangue({ valeur, onChoisir, prefixe = 'langue', dansCarte = false }: PropsChoixLangue) {
  const { t } = useTranslation();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={t('langue.libelle')} className={`gap-3 ${dansCarte ? '' : 'px-ecran'}`}>
      {langues.map((l) => (
        <OptionLangue
          key={l}
          langue={l}
          choisie={valeur === l}
          dansCarte={dansCarte}
          onPress={() => onChoisir(l)}
          testID={`${prefixe}-${l}`}
        />
      ))}
    </View>
  );
}
