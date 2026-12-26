import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { typesStructure } from '@/domain/contenus';
import { structuresAnnuaire } from '@/features/contraception/contenus';
import { Bandeau, CarteReglage, Ecran, Icone, iconesInterface, iconesMetier, LigneListe, Texte, type NomJeton } from '@/ui';

type TypeStructure = (typeof typesStructure)[number];

/** Pastille de chaque groupe : la pharmacie a le comprimé, les autres le soin ; fonds alternés comme sur les autres écrans. */
const pastilles: Record<TypeStructure, { icone: typeof iconesMetier.soin; fond: string; ton: NomJeton }> = {
  centre_sante: { icone: iconesMetier.soin, fond: 'bg-lilas', ton: 'indigo' },
  pharmacie: { icone: iconesMetier.contraception, fond: 'bg-peche', ton: 'terre' },
  hopital: { icone: iconesMetier.soin, fond: 'bg-rose-pale', ton: 'indigo' },
  soutien: { icone: iconesMetier.soin, fond: 'bg-lilas', ton: 'indigo' },
};

/**
 * Annuaire local chargé depuis content/annuaire. Aucune adresse ni aucun numéro
 * n'est inventé : tant qu'il est vide, l'écran le dit et oriente vers le plus proche.
 */
export default function EcranAide() {
  const { t } = useTranslation();
  const router = useRouter();
  const structures = structuresAnnuaire;
  const brouillon = structures.some((s) => s.statut === 'brouillon');
  const groupes = typesStructure
    .map((type) => ({ type, membres: structures.filter((s) => s.type === type) }))
    .filter((g) => g.membres.length > 0);

  return (
    <Ecran testID="ecran-aide" onRetour={() => router.back()} titre={t('aide.titre')}>
      <View className="h-2" />
      {structures.length === 0 ? (
        <CarteReglage
          icone={iconesMetier.soin}
          fond="bg-lilas"
          ton="indigo"
          titre={t('aide.videTitre')}
          aide={t('aide.vide')}
          testID="aide-vide"
        >
          <View className="flex-row items-start gap-3 rounded-3xl bg-peche/60 px-4 py-4">
            <Icone icone={iconesInterface.info} taille={22} ton="terre" />
            <View className="flex-1">
              <Texte variante="corps">{t('aide.urgence')}</Texte>
            </View>
          </View>
        </CarteReglage>
      ) : (
        <>
          {brouillon ? (
            <View className="mb-4">
              <Bandeau marge ton="non-valide" testID="bandeau-non-valide" message={t('contenu.nonValideDetail')} />
            </View>
          ) : null}
          {groupes.map(({ type, membres }) => (
            <CarteReglage
              key={type}
              {...pastilles[type]}
              titre={t(`aide.types.${type}`)}
              testID={`aide-groupe-${type}`}
              lignes={membres.map((s) => (
                <LigneListe
                  key={s.id}
                  testID={`aide-${s.id}`}
                  titre={s.nom}
                  sousTitre={[[s.adresse, s.commune, s.ville].filter(Boolean).join(', '), s.telephone, s.horaires]
                    .filter(Boolean)
                    .join(' · ')}
                />
              ))}
            />
          ))}
        </>
      )}
    </Ecran>
  );
}
