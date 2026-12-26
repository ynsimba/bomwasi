import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { useBrouillonDemarrage } from '@/features/session/demarrage';
import { useSession } from '@/features/session/session';
import {
  Bandeau,
  Bouton,
  ChoixLangue,
  Degrade,
  Ecran,
  Icone,
  iconesInterface,
  iconesMetier,
  Logo,
  ombres,
  Texte,
  usePreferences,
  type ArretDegrade,
  type LucideIcon,
} from '@/ui';

const NB_DIAPOS = 4;
/** Largeur d'un emplacement de la pagination et écart entre deux emplacements. */
const PAS_POINT = 24;
const ECART_POINT = 8;

type TonPastille = 'terre' | 'indigo' | 'encre';

/** Pastille ronde qui flotte doucement (immobile en mouvement réduit). */
function Pastille({ icone, ton, decalage, position }: { icone: LucideIcon; ton: TonPastille; decalage: number; position: object }) {
  const reduit = useReducedMotion();
  const y = useSharedValue(0);
  useEffect(() => {
    if (reduit) return;
    y.set(withDelay(decalage, withRepeat(withSequence(withTiming(-6, { duration: 1400 }), withTiming(0, { duration: 1400 })), -1)));
  }, [reduit, decalage, y]);
  const anime = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));
  return (
    <Animated.View style={[{ position: 'absolute' }, position, anime]}>
      <View className="h-14 w-14 items-center justify-center rounded-full bg-fond" style={{ boxShadow: ombres.pastille }}>
        <Icone icone={icone} taille={24} ton={ton} />
      </View>
    </Animated.View>
  );
}

/** Fourchette dessinée : une piste, la zone estimée, le point le plus probable. */
function Fourchette() {
  return (
    <View className="h-4 w-44 justify-center rounded-full bg-fond/70">
      <View className="absolute bottom-1 left-14 top-1 w-20 rounded-full bg-rose" />
      <View className="absolute left-[84px] h-4 w-4 rounded-full border-2 border-fond bg-terre" />
    </View>
  );
}

function Medaillon({ icone }: { icone: LucideIcon }) {
  return (
    <View className="h-20 w-20 items-center justify-center rounded-full bg-fond" style={{ boxShadow: ombres.pastille }}>
      <Icone icone={icone} taille={24} ton="indigo" />
    </View>
  );
}

interface PropsIllustration {
  arrets: readonly ArretDegrade[];
  pastilles: readonly { icone: LucideIcon; ton: TonPastille; position: object }[];
  centre: ReactNode;
}

/** Visuel décoratif d'une diapositive : formes en dégradé et pastilles d'icônes. */
function Illustration({ arrets, pastilles, centre }: PropsIllustration) {
  return (
    <View
      className="h-60 w-60 items-center justify-center self-center"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View className="absolute h-52 w-52 overflow-hidden rounded-full">
        <Degrade arrets={arrets} />
      </View>
      <View className="absolute h-32 w-32 rounded-full bg-fond/40" />
      {centre}
      {pastilles.map((p, i) => (
        <Pastille key={i} icone={p.icone} ton={p.ton} decalage={i * 450} position={p.position} />
      ))}
    </View>
  );
}

interface PropsDiapo {
  index: number;
  defilement: SharedValue<number>;
  largeur: number;
  active: boolean;
  visuel: ReactNode;
  /** Absent quand le visuel sert de titre (le logo de la première diapositive). */
  titre?: string;
  texte: string;
  children?: ReactNode;
}

/**
 * Une diapositive : le visuel glisse plus vite que le texte (parallaxe) et
 * s'estompe en sortant. Défile verticalement quand la police est grande.
 */
function Diapo({ index, defilement, largeur, active, visuel, titre, texte, children }: PropsDiapo) {
  const reduit = useReducedMotion();
  const styleVisuel = useAnimatedStyle(() => {
    if (reduit) return {};
    const x = defilement.get();
    const bornes = [(index - 1) * largeur, index * largeur, (index + 1) * largeur];
    return {
      opacity: interpolate(x, bornes, [0, 1, 0], Extrapolation.CLAMP),
      transform: [
        { translateX: interpolate(x, bornes, [largeur * 0.45, 0, -largeur * 0.45], Extrapolation.CLAMP) },
        { scale: interpolate(x, bornes, [0.8, 1, 0.8], Extrapolation.CLAMP) },
      ],
    };
  });
  const styleTexte = useAnimatedStyle(() => {
    if (reduit) return {};
    const x = defilement.get();
    const bornes = [(index - 1) * largeur, index * largeur, (index + 1) * largeur];
    return {
      opacity: interpolate(x, bornes, [0, 1, 0], Extrapolation.CLAMP),
      transform: [{ translateX: interpolate(x, bornes, [largeur * 0.15, 0, -largeur * 0.15], Extrapolation.CLAMP) }],
    };
  });
  return (
    <View
      style={{ width: largeur }}
      testID={`diapo-${index + 1}`}
      // Seule la diapositive visible est lue par le lecteur d'écran.
      accessibilityElementsHidden={!active}
      importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}
    >
      <ScrollView contentContainerClassName="gap-6 px-ecran pb-6 pt-6" showsVerticalScrollIndicator={false}>
        <Animated.View style={styleVisuel}>{visuel}</Animated.View>
        <Animated.View style={styleTexte}>
          <View className="gap-3">
            {titre ? (
              <Texte variante="titre-1" accessibilityRole="header">
                {titre}
              </Texte>
            ) : null}
            <Texte variante="corps" ton="encre-douce">
              {texte}
            </Texte>
            {children}
          </View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

function Point({ icone, texte }: { icone: LucideIcon; texte: string }) {
  return (
    <View className="flex-row items-center gap-3 rounded-carte bg-surface p-4">
      <View className="h-10 w-10 items-center justify-center rounded-full bg-lilas">
        <Icone icone={icone} taille={22} ton="encre" />
      </View>
      <View className="flex-1">
        <Texte variante="petit">{texte}</Texte>
      </View>
    </View>
  );
}

/** Pagination : un trait indigo glisse d'un point à l'autre en suivant le doigt. */
function Pagination({ defilement, largeur, page }: { defilement: SharedValue<number>; largeur: number; page: number }) {
  const { t } = useTranslation();
  const reduit = useReducedMotion();
  const style = useAnimatedStyle(() => {
    const progression = largeur > 0 ? defilement.get() / largeur : 0;
    const position = reduit ? Math.round(progression) : progression;
    return { transform: [{ translateX: position * (PAS_POINT + ECART_POINT) }] };
  });
  return (
    <View
      className="flex-row items-center self-center"
      style={{ gap: ECART_POINT }}
      accessible
      accessibilityLabel={t('demarrage.presentation.pagination', { n: page + 1, total: NB_DIAPOS })}
      testID="pagination"
    >
      {Array.from({ length: NB_DIAPOS }, (_, i) => (
        <View key={i} className="h-2 items-center justify-center" style={{ width: PAS_POINT }}>
          <View className="h-2 w-2 rounded-full bg-encre-douce/40" />
        </View>
      ))}
      <Animated.View style={[{ position: 'absolute', left: 0, width: PAS_POINT }, style]}>
        <View className="h-2 rounded-full bg-indigo" />
      </Animated.View>
    </View>
  );
}

/** Présentation en quatre diapositives, avant le compte (D74). */
export default function Presentation() {
  const { t } = useTranslation();
  const router = useRouter();
  const reduit = useReducedMotion();
  const { width: largeur } = useWindowDimensions();
  const langue = useBrouillonDemarrage((s) => s.langue);
  const modifier = useBrouillonDemarrage((s) => s.modifier);
  const choisirLangue = usePreferences((s) => s.choisirLangue);
  const persistante = useSession((s) => s.base?.persistante ?? true);
  const defilement = useSharedValue(0);
  const liste = useRef<Animated.ScrollView>(null);
  const [page, setPage] = useState(0);

  const surDefilement = useAnimatedScrollHandler({
    onScroll: (e) => {
      defilement.set(e.contentOffset.x);
    },
  });
  useAnimatedReaction(
    () => (largeur > 0 ? Math.min(Math.max(Math.round(defilement.get() / largeur), 0), NB_DIAPOS - 1) : 0),
    (actuelle, avant) => {
      if (avant !== null && actuelle !== avant) scheduleOnRN(setPage, actuelle);
    },
  );

  const derniere = page === NB_DIAPOS - 1;
  const allerA = (i: number) => {
    liste.current?.scrollTo({ x: i * largeur, animated: !reduit });
    setPage(i);
  };
  const versCompte = () => router.push('/compte');

  const diapos = [
    {
      visuel: (
        <View className="items-center py-10">
          <Logo largeur={240} titre />
        </View>
      ),
      texte: t('demarrage.presentation.promesse'),
      contenu: (
        <View className="-mx-ecran gap-3 pt-2">
          <View className="px-ecran">
            <Texte variante="titre-3">{t('demarrage.presentation.langue')}</Texte>
          </View>
          <ChoixLangue
            valeur={langue}
            onChoisir={(l) => {
              modifier({ langue: l });
              choisirLangue(l);
            }}
          />
        </View>
      ),
    },
    {
      visuel: (
        <Illustration
          arrets={[{ couleur: 'rose', opacite: 0.75 }, { couleur: 'peche' }]}
          centre={<Fourchette />}
          pastilles={[
            { icone: iconesMetier.calendrier, ton: 'terre', position: { top: 6, left: 18 } },
            { icone: iconesMetier.flux, ton: 'terre', position: { bottom: 14, right: 8 } },
            { icone: iconesInterface.tendances, ton: 'indigo', position: { top: 20, right: 0 } },
          ]}
        />
      ),
      titre: t('demarrage.presentation.cycleTitre'),
      texte: t('demarrage.presentation.cycleTexte'),
      contenu: <Point icone={iconesInterface.tendances} texte={t('demarrage.presentation.cyclePoint')} />,
    },
    {
      visuel: (
        <Illustration
          arrets={[{ couleur: 'lilas' }, { couleur: 'bleu', opacite: 0.6 }]}
          centre={<Medaillon icone={iconesMetier.contraception} />}
          pastilles={[
            { icone: iconesMetier.rappel, ton: 'indigo', position: { top: 8, right: 16 } },
            { icone: iconesInterface.heure, ton: 'encre', position: { bottom: 10, left: 12 } },
            { icone: iconesInterface.valide, ton: 'indigo', position: { bottom: 34, right: 0 } },
          ]}
        />
      ),
      titre: t('demarrage.presentation.contraceptionTitre'),
      texte: t('demarrage.presentation.contraceptionTexte'),
      contenu: <Point icone={iconesMetier.masquer} texte={t('demarrage.presentation.contraceptionPoint')} />,
    },
    {
      visuel: (
        <Illustration
          arrets={[{ couleur: 'peche' }, { couleur: 'lilas' }]}
          centre={<Medaillon icone={iconesMetier.verrou} />}
          pastilles={[
            { icone: iconesInterface.protege, ton: 'indigo', position: { top: 10, left: 14 } },
            { icone: iconesMetier.masquer, ton: 'terre', position: { top: 30, right: 2 } },
            { icone: iconesInterface.themeTelephone, ton: 'encre', position: { bottom: 8, left: 40 } },
          ]}
        />
      ),
      titre: t('demarrage.confidentialite.titre'),
      texte: t('demarrage.confidentialite.stocke'),
      contenu: (
        <View className="gap-3">
          <Point icone={iconesMetier.verrou} texte={t('demarrage.confidentialite.ou')} />
          <Point icone={iconesMetier.masquer} texte={t('demarrage.confidentialite.jamais')} />
          <Point icone={iconesMetier.suppression} texte={t('demarrage.confidentialite.controle')} />
          {persistante ? null : <Bandeau ton="info" message={t('demarrage.confidentialite.apercuWeb')} />}
        </View>
      ),
    },
  ];

  return (
    <Ecran
      testID="ecran-presentation"
      fixe
      pied={
        <>
          <Pagination defilement={defilement} largeur={largeur} page={page} />
          <View className="flex-row items-center gap-3">
            {derniere ? null : (
              <View className="flex-1">
                <Bouton testID="presentation-passer" variante="discret" libelle={t('demarrage.presentation.passer')} onPress={versCompte} />
              </View>
            )}
            <View className="flex-1">
              <Bouton
                testID={derniere ? 'presentation-commencer' : 'presentation-suivant'}
                libelle={t(derniere ? 'demarrage.presentation.commencer' : 'demarrage.presentation.suivant')}
                onPress={() => (derniere ? versCompte() : allerA(page + 1))}
              />
            </View>
          </View>
        </>
      }
    >
      <Animated.ScrollView
        ref={liste}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={surDefilement}
        scrollEventThrottle={16}
        testID="presentation-diapos"
        style={{ flex: 1 }}
      >
        {diapos.map((d, i) => (
          <Diapo key={i} index={i} defilement={defilement} largeur={largeur} active={i === page} visuel={d.visuel} titre={d.titre} texte={d.texte}>
            {d.contenu}
          </Diapo>
        ))}
      </Animated.ScrollView>
    </Ecran>
  );
}
