import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import type { Reglages } from '@/data/reglages';
import { useSession } from '@/features/session/session';
import { DUREE_CYCLE_INITIALE, DUREE_REGLES_INITIALE } from '@/features/session/demarrage';
import { Bandeau, Compteur, Ecran, Puce, Texte } from '@/ui';

const echelles = [1, 1.15, 1.3] as const;
const themesProfil = [
  ['system', 'systeme'],
  ['light', 'clair'],
  ['dark', 'sombre'],
] as const;

function Groupe({ titre, aide, children }: { titre: string; aide?: string; children: React.ReactNode }) {
  return (
    <View className="gap-3 px-ecran">
      <View className="gap-1">
        <Texte variante="titre-3">{titre}</Texte>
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

export default function EcranProfil() {
  const { t } = useTranslation();
  const router = useRouter();
  const reglages = useSession((s) => s.reglages);
  const modifierReglages = useSession((s) => s.modifierReglages);
  const [erreur, setErreur] = useState(false);

  const modifier = (modifs: Partial<Reglages>) => {
    setErreur(false);
    void modifierReglages(modifs).catch(() => setErreur(true));
  };

  return (
    <Ecran testID="ecran-profil" onRetour={() => router.back()} titre={t('profil.titre')}>
      <View className="gap-8 pt-4">
        <Groupe titre={t('profil.durees')} aide={t('profil.dureesAide')}>
          {reglages.dureeCycle === null ? <Texte variante="corps-fort">{t('demarrage.durees.cycle')}</Texte> : null}
          {reglages.dureeCycle !== null ? (
            <Compteur
              testID="profil-cycle"
              libelle={t('demarrage.durees.cycle')}
              valeur={reglages.dureeCycle}
              min={15}
              max={90}
              format={(v) => t('commun.jours', { count: v })}
              onChange={(v) => modifier({ dureeCycle: v })}
            />
          ) : null}
          <Puce
            testID="profil-cycle-nsp"
            libelle={t('commun.nsp')}
            selectionnee={reglages.dureeCycle === null}
            onPress={() => modifier({ dureeCycle: reglages.dureeCycle === null ? DUREE_CYCLE_INITIALE : null })}
          />
          {reglages.dureeRegles === null ? <Texte variante="corps-fort">{t('demarrage.durees.regles')}</Texte> : null}
          {reglages.dureeRegles !== null ? (
            <Compteur
              testID="profil-regles"
              libelle={t('demarrage.durees.regles')}
              valeur={reglages.dureeRegles}
              min={1}
              max={15}
              format={(v) => t('commun.jours', { count: v })}
              onChange={(v) => modifier({ dureeRegles: v })}
            />
          ) : null}
          <Puce
            testID="profil-regles-nsp"
            libelle={t('commun.nsp')}
            selectionnee={reglages.dureeRegles === null}
            onPress={() => modifier({ dureeRegles: reglages.dureeRegles === null ? DUREE_REGLES_INITIALE : null })}
          />
        </Groupe>

        <Groupe titre={t('langue.libelle')}>
          <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-2">
            {(['fr', 'ln'] as const).map((l) => (
              <Puce
                key={l}
                testID={`profil-langue-${l}`}
                mode="radio"
                libelle={t(`langue.${l}`)}
                selectionnee={(reglages.langue ?? 'fr') === l}
                onPress={() => modifier({ langue: l })}
              />
            ))}
          </View>
        </Groupe>

        <Groupe titre={t('theme.libelle')}>
          <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-2">
            {themesProfil.map(([valeur, cle]) => (
              <Puce
                key={valeur}
                testID={`profil-theme-${valeur}`}
                mode="radio"
                libelle={t(`theme.${cle}`)}
                selectionnee={reglages.theme === valeur}
                onPress={() => modifier({ theme: valeur })}
              />
            ))}
          </View>
        </Groupe>

        <Groupe titre={t('profil.taille')} aide={t('profil.tailleAide')}>
          <View accessibilityRole="radiogroup" className="gap-2">
            {echelles.map((e) => (
              <Puce
                key={e}
                testID={`profil-taille-${e}`}
                mode="radio"
                libelle={t(`profil.tailles.${e === 1 ? 'normale' : e === 1.15 ? 'grande' : 'tresGrande'}`)}
                selectionnee={reglages.echelleTexte === e}
                onPress={() => modifier({ echelleTexte: e })}
              />
            ))}
          </View>
          <Texte variante="corps" testID="profil-apercu">
            {t('profil.apercu')}
          </Texte>
        </Groupe>

        {erreur ? <Bandeau marge ton="attention" message={t('commun.erreur')} /> : null}
      </View>
    </Ecran>
  );
}
