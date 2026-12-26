import { useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn, FadeInDown, ReduceMotion } from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import type { Reglages } from '@/data/reglages';
import { useSession } from '@/features/session/session';
import { DUREE_CYCLE_INITIALE, DUREE_REGLES_INITIALE, LONGUEUR_PSEUDO, nettoyerPseudo } from '@/features/session/demarrage';
import { Apparition, Bandeau, CarteReglage, Champ, ChoixLangue, ChoixSegmente, Compteur, Ecran, iconesInterface, iconesMetier, Puce, Texte, type OptionSegment, useEntree } from '@/ui';

const echelles = [1, 1.15, 1.3] as const;
type Echelle = (typeof echelles)[number];
const variantesExemple = { 1: 'corps', 1.15: 'titre-3', 1.3: 'titre-2' } as const;
const clesTailles = { 1: 'normale', 1.15: 'grande', 1.3: 'tresGrande' } as const;

interface PropsDuree {
  testID: string;
  libelle: string;
  valeur: number | null;
  min: number;
  max: number;
  initiale: number;
  onChange: (valeur: number | null) => void;
}

/**
 * Une durée de référence : le compteur arrive en glissant quand la durée est
 * connue ; « Je ne sais pas » le remplace par le seul libellé.
 */
function Duree({ testID, libelle, valeur, min, max, initiale, onChange }: PropsDuree) {
  const siMouvement = useEntree();
  const { t } = useTranslation();
  return (
    <View className="gap-3">
      {valeur === null ? (
        <Animated.View key="inconnue" entering={siMouvement(FadeIn.duration(220).reduceMotion(ReduceMotion.System))}>
          <Texte variante="corps-fort">{libelle}</Texte>
        </Animated.View>
      ) : (
        <Animated.View key="connue" entering={siMouvement(FadeInDown.duration(300).reduceMotion(ReduceMotion.System))}>
          <Compteur
            testID={testID}
            libelle={libelle}
            valeur={valeur}
            min={min}
            max={max}
            format={(v) => t('commun.jours', { count: v })}
            onChange={onChange}
          />
        </Animated.View>
      )}
      <View className="flex-row">
        <Puce
          testID={`${testID}-nsp`}
          libelle={t('commun.nsp')}
          selectionnee={valeur === null}
          onPress={() => onChange(valeur === null ? initiale : null)}
        />
      </View>
    </View>
  );
}

export default function EcranProfil() {
  const { t } = useTranslation();
  const router = useRouter();
  const reglages = useSession((s) => s.reglages);
  const modifierReglages = useSession((s) => s.modifierReglages);
  const [erreur, setErreur] = useState(false);
  const [saisiePseudo, setSaisiePseudo] = useState(reglages.pseudo);
  const pseudoValide = nettoyerPseudo(saisiePseudo);

  const modifier = (modifs: Partial<Reglages>) => {
    setErreur(false);
    void modifierReglages(modifs).catch(() => setErreur(true));
  };

  const enregistrerPseudo = () => {
    if (pseudoValide && pseudoValide !== reglages.pseudo) modifier({ pseudo: pseudoValide });
  };

  const themes: OptionSegment<Reglages['theme']>[] = [
    { valeur: 'system', libelle: t('theme.systeme'), icone: iconesInterface.themeTelephone, testID: 'profil-theme-system' },
    { valeur: 'light', libelle: t('theme.clair'), icone: iconesInterface.themeClair, testID: 'profil-theme-light' },
    { valeur: 'dark', libelle: t('theme.sombre'), icone: iconesInterface.themeSombre, testID: 'profil-theme-dark' },
  ];
  const tailles: OptionSegment<Echelle>[] = echelles.map((e) => ({
    valeur: e,
    libelle: t(`profil.tailles.${clesTailles[e]}`),
    // « Aa » à la taille de l'option : l'écart se voit avant de choisir.
    visuel: (choisi: boolean) => (
      <Texte variante={variantesExemple[e]} ton={choisi ? 'sur-indigo' : 'encre'} maxFontSizeMultiplier={1.6}>
        {t('profil.exempleTaille')}
      </Texte>
    ),
    testID: `profil-taille-${e}`,
  }));
  const echelle: Echelle = echelles.find((e) => e === reglages.echelleTexte) ?? 1;

  return (
    <Ecran testID="ecran-profil" onRetour={() => router.back()} titre={t('profil.titre')}>
      <View className="h-2" />

      <CarteReglage
        icone={iconesMetier.moi}
        fond="bg-peche"
        ton="terre"
        titre={t('profil.pseudo')}
        aide={t('profil.pseudoAide')}
        testID="profil-section-pseudo"
      >
        <Champ
          testID="profil-pseudo"
          libelle={t('profil.pseudo')}
          afficherLibelle={false}
          value={saisiePseudo}
          onChangeText={setSaisiePseudo}
          onBlur={enregistrerPseudo}
          onSubmitEditing={enregistrerPseudo}
          maxLength={LONGUEUR_PSEUDO}
          autoCapitalize="words"
          autoCorrect={false}
          autoComplete="off"
          textContentType="nickname"
          returnKeyType="done"
          erreur={pseudoValide || saisiePseudo === reglages.pseudo ? null : t('demarrage.creer.erreur')}
        />
      </CarteReglage>

      <CarteReglage
        icone={iconesMetier.calendrier}
        fond="bg-rose-pale"
        ton="terre"
        titre={t('profil.durees')}
        aide={t('profil.dureesAide')}
        testID="profil-section-durees"
      >
        <Duree
          testID="profil-cycle"
          libelle={t('demarrage.durees.cycle')}
          valeur={reglages.dureeCycle}
          min={15}
          max={90}
          initiale={DUREE_CYCLE_INITIALE}
          onChange={(v) => modifier({ dureeCycle: v })}
        />
        <View className="h-px bg-encre/10" />
        <Duree
          testID="profil-regles"
          libelle={t('demarrage.durees.regles')}
          valeur={reglages.dureeRegles}
          min={1}
          max={15}
          initiale={DUREE_REGLES_INITIALE}
          onChange={(v) => modifier({ dureeRegles: v })}
        />
      </CarteReglage>

      <CarteReglage icone={iconesInterface.langue} fond="bg-lilas" ton="indigo" titre={t('langue.libelle')} testID="profil-section-langue">
        <ChoixLangue prefixe="profil-langue" dansCarte valeur={reglages.langue ?? 'fr'} onChoisir={(l) => modifier({ langue: l })} />
      </CarteReglage>

      <CarteReglage icone={iconesInterface.theme} fond="bg-peche" ton="terre" titre={t('theme.libelle')} testID="profil-section-theme">
        <ChoixSegmente
          testID="profil-theme"
          libelle={t('theme.libelle')}
          options={themes}
          valeur={reglages.theme}
          onChoisir={(v) => modifier({ theme: v })}
        />
      </CarteReglage>

      <CarteReglage
        icone={iconesInterface.tailleTexte}
        fond="bg-lilas"
        ton="indigo"
        titre={t('profil.taille')}
        aide={t('profil.tailleAide')}
        testID="profil-section-taille"
      >
        <ChoixSegmente
          testID="profil-taille"
          libelle={t('profil.taille')}
          options={tailles}
          valeur={echelle}
          onChoisir={(e) => modifier({ echelleTexte: e })}
        />
        <View className="overflow-hidden rounded-3xl bg-fond px-4 py-4">
          <Apparition key={echelle} depuis={{ y: 8 }} duree={320}>
            <Texte variante="corps" testID="profil-apercu">
              {t('profil.apercu')}
            </Texte>
          </Apparition>
        </View>
      </CarteReglage>

      {erreur ? <Bandeau marge ton="attention" message={t('commun.erreur')} /> : null}
    </Ecran>
  );
}
