import { useState } from 'react';
import { View } from 'react-native';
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
import { Bandeau, Bouton, Compteur, Ecran, Puce, SelecteurDate, Texte } from '@/ui';

/** Injection : durée en mois ; implant et DIU : en années (stockée en mois). */
function uniteDuree(type: TypeMethode): 'mois' | 'annees' {
  return type === 'injection' ? 'mois' : 'annees';
}

function Groupe({ titre, aide, children }: { titre: string; aide?: string; children: React.ReactNode }) {
  return (
    <View className="gap-3 px-ecran">
      <View className="gap-1">
        <Texte variante="corps-fort">{titre}</Texte>
        {aide ? (
          <Texte variante="petit" ton="encre-douce">
            {aide}
          </Texte>
        ) : null}
      </View>
      {children}
    </View>
  );
}

export default function EcranMethode() {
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
      <View className="gap-8 pt-4">
        <Groupe titre={t('methode.type')}>
          <View accessibilityRole="radiogroup" className="gap-2">
            {typesMethode.map((m) => (
              <Puce
                key={m}
                testID={`choix-${m}`}
                mode="radio"
                libelle={t(`methodes.${m}`)}
                selectionnee={type === m}
                onPress={() => choisirType(m)}
              />
            ))}
          </View>
        </Groupe>

        {type === 'pilule_progestative' ? (
          <Groupe titre={t('methode.sousType')} aide={t('methode.sousTypeAide')}>
            <View accessibilityRole="radiogroup" className="gap-2">
              {(['classique', 'desogestrel'] as const).map((s) => (
                <Puce
                  key={s}
                  testID={`sous-type-${s}`}
                  mode="radio"
                  libelle={t(`contraception.sousTypes.${s}`)}
                  selectionnee={sousType === s}
                  onPress={() => setSousType(s)}
                />
              ))}
              <Puce
                testID="sous-type-nsp"
                mode="radio"
                libelle={t('commun.nsp')}
                selectionnee={sousType === null}
                onPress={() => setSousType(null)}
              />
            </View>
          </Groupe>
        ) : null}

        {type !== 'aucune' ? (
          <Groupe titre={t(aEcheance ? 'methode.datePose' : 'methode.dateDebut')}>
            <SelecteurDate testID="methode-debut" valeur={debut} onChange={setDebut} min={min} max={jour} aujourdhui={jour} />
          </Groupe>
        ) : null}

        {aEcheance ? (
          <Groupe titre={t('methode.duree')} aide={t('methode.dureeAide')}>
            {dureeMois !== null ? (
              <Compteur
                testID="methode-duree"
                libelle={t('methode.duree')}
                valeur={Math.max(1, Math.round(dureeMois / pas))}
                min={1}
                max={12}
                format={(v) => t(unite === 'mois' ? 'duree.mois' : 'duree.annees', { count: v })}
                onChange={(v) => setDureeMois(v * pas)}
              />
            ) : null}
            <Puce
              testID="duree-inconnue"
              mode="case"
              libelle={t('methode.dureeInconnue')}
              selectionnee={dureeMois === null}
              onPress={() => setDureeMois(dureeMois === null ? pas : null)}
            />
          </Groupe>
        ) : null}

        {erreur ? <Bandeau marge ton="attention" message={t('commun.erreur')} /> : null}
      </View>
    </Ecran>
  );
}
