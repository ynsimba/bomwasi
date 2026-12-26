import { useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeInDown, ReduceMotion } from 'react-native-reanimated';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { randomUUID } from 'expo-crypto';
import { useTranslation } from 'react-i18next';

import { ajouterJours, type DateCivile } from '@/domain/dates';
import {
  methodesAEcheance,
  typesMethode,
  type Methode,
  type SousTypeProgestative,
  type TypeMethode,
} from '@/domain/types';
import { methodeCourante } from '@/features/session/selecteurs';
import { useSession } from '@/features/session/session';
import { Bandeau, Bouton, CarteReglage, ChoixSegmente, Compteur, Ecran, iconesInterface, iconesMetier, Puce, SelecteurDate, useEntree } from '@/ui';

/** Injection : durée en mois ; implant et DIU : en années (stockée en mois). */
function uniteDuree(type: TypeMethode): 'mois' | 'annees' {
  return type === 'injection' ? 'mois' : 'annees';
}

export default function EcranMethode() {
  const siMouvement = useEntree();
  const { t } = useTranslation();
  const router = useRouter();
  const { modifier } = useLocalSearchParams<{ modifier?: string }>();
  const jour = useSession((s) => s.jour);
  const methodes = useSession((s) => s.methodes);
  const ecrire = useSession((s) => s.ecrire);
  const courante = methodeCourante(methodes, jour);
  const enModification = modifier === '1' && courante !== null;

  const [type, setType] = useState<TypeMethode>(enModification ? courante.type : 'aucune');
  const [sousType, setSousType] = useState<SousTypeProgestative | null>(enModification ? courante.sousType : null);
  const [debut, setDebut] = useState<DateCivile>(enModification ? courante.debut : jour);
  const [dureeMois, setDureeMois] = useState<number | null>(enModification ? courante.dureeMois : null);
  const [erreur, setErreur] = useState(false);

  const aEcheance = methodesAEcheance.has(type);
  const unite = uniteDuree(type);
  const pas = unite === 'mois' ? 1 : 12;
  // Une nouvelle méthode ne peut pas commencer avant la méthode qu'elle remplace.
  const min = !enModification && courante ? courante.debut : ajouterJours(jour, -3650);

  const choisirType = (nouveau: TypeMethode) => {
    setType(nouveau);
    if (nouveau !== 'pilule_progestative') setSousType(null);
    if (uniteDuree(nouveau) !== unite) setDureeMois(null);
  };

  const enregistrer = async () => {
    setErreur(false);
    const nouvelle: Methode = {
      id: enModification ? courante.id : randomUUID(),
      type,
      sousType: type === 'pilule_progestative' ? sousType : null,
      debut,
      fin: enModification ? courante.fin : null,
      dureeMois: aEcheance ? dureeMois : null,
    };
    try {
      await ecrire(async (d) => {
        if (!enModification && courante) {
          await d.enregistrerMethode({ ...courante, fin: ajouterJours(debut, -1) });
        }
        await d.enregistrerMethode(nouvelle);
      });
      router.back();
    } catch {
      setErreur(true);
    }
  };

  return (
    <Ecran
      testID="ecran-methode"
      onRetour={() => router.back()}
      titre={t(enModification ? 'methode.titreModifier' : 'methode.titre')}
      intro={enModification ? undefined : t('methode.intro')}
      pied={<Bouton testID="methode-enregistrer" libelle={t('commun.enregistrer')} onPress={() => void enregistrer()} />}
    >
      <View className="h-2" />

      <CarteReglage icone={iconesMetier.contraception} fond="bg-lilas" ton="indigo" titre={t('methode.type')} testID="methode-section-type">
        <ChoixSegmente
          testID="methode-type"
          sens="colonne"
          libelle={t('methode.type')}
          options={typesMethode.map((m) => ({ valeur: m, libelle: t(`methodes.${m}`), testID: `choix-${m}` }))}
          valeur={type}
          onChoisir={choisirType}
        />
      </CarteReglage>

      {type === 'pilule_progestative' ? (
        <Animated.View key="sous-type" entering={siMouvement(FadeInDown.duration(320).reduceMotion(ReduceMotion.System))}>
          <CarteReglage
            icone={iconesMetier.contraception}
            fond="bg-rose-pale"
            ton="terre"
            titre={t('methode.sousType')}
            aide={t('methode.sousTypeAide')}
            testID="methode-section-sous-type"
          >
            <ChoixSegmente<SousTypeProgestative | 'nsp'>
              testID="methode-sous-type"
              sens="colonne"
              libelle={t('methode.sousType')}
              options={[
                ...(['classique', 'desogestrel'] as const).map((st) => ({
                  valeur: st,
                  libelle: t(`contraception.sousTypes.${st}`),
                  testID: `sous-type-${st}`,
                })),
                { valeur: 'nsp' as const, libelle: t('commun.nsp'), testID: 'sous-type-nsp' },
              ]}
              valeur={sousType ?? 'nsp'}
              onChoisir={(v) => setSousType(v === 'nsp' ? null : v)}
            />
          </CarteReglage>
        </Animated.View>
      ) : null}

      {type !== 'aucune' ? (
        <Animated.View key="date" entering={siMouvement(FadeInDown.duration(320).reduceMotion(ReduceMotion.System))}>
          <CarteReglage
            icone={iconesMetier.calendrier}
            fond="bg-peche"
            ton="terre"
            titre={t(aEcheance ? 'methode.datePose' : 'methode.dateDebut')}
            testID="methode-section-date"
          >
            <SelecteurDate testID="methode-debut" valeur={debut} onChange={setDebut} min={min} max={jour} aujourdhui={jour} />
          </CarteReglage>
        </Animated.View>
      ) : null}

      {aEcheance ? (
        <Animated.View key="duree" entering={siMouvement(FadeInDown.duration(320).reduceMotion(ReduceMotion.System))}>
          <CarteReglage
            icone={iconesInterface.heure}
            fond="bg-rose-pale"
            ton="terre"
            titre={t('methode.duree')}
            aide={t('methode.dureeAide')}
            testID="methode-section-duree"
          >
            {dureeMois !== null ? (
              <Animated.View entering={siMouvement(FadeInDown.duration(300).reduceMotion(ReduceMotion.System))}>
                <Compteur
                  testID="methode-duree"
                  libelle={t('methode.duree')}
                  valeur={Math.max(1, Math.round(dureeMois / pas))}
                  min={1}
                  max={12}
                  format={(v) => t(unite === 'mois' ? 'duree.mois' : 'duree.annees', { count: v })}
                  onChange={(v) => setDureeMois(v * pas)}
                />
              </Animated.View>
            ) : null}
            <View className="flex-row">
              <Puce
                testID="duree-inconnue"
                mode="case"
                libelle={t('methode.dureeInconnue')}
                selectionnee={dureeMois === null}
                onPress={() => setDureeMois(dureeMois === null ? pas : null)}
              />
            </View>
          </CarteReglage>
        </Animated.View>
      ) : null}

      {erreur ? <Bandeau marge ton="attention" message={t('commun.erreur')} /> : null}
    </Ecran>
  );
}
