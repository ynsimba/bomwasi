import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { structuresAnnuaire } from '@/features/contraception/contenus';
import { Bandeau, Ecran, EtatVide, iconesMetier, LigneListe, Texte } from '@/ui';

/**
 * Annuaire local chargé depuis content/annuaire. Aucune adresse ni aucun numéro
 * n'est inventé : tant qu'il est vide, l'écran le dit et oriente vers le plus proche.
 */
export default function EcranAide() {
  const { t } = useTranslation();
  const router = useRouter();
  const structures = structuresAnnuaire;
  const brouillon = structures.some((s) => s.statut === 'brouillon');

  return (
    <Ecran testID="ecran-aide" onRetour={() => router.back()} titre={t('aide.titre')}>
      {structures.length === 0 ? (
        <View className="gap-4 pt-4" testID="aide-vide">
          <EtatVide icone={iconesMetier.soin} titre={t('aide.videTitre')} message={t('aide.vide')} />
          <View className="px-ecran">
            <Texte variante="corps">{t('aide.urgence')}</Texte>
          </View>
        </View>
      ) : (
        <View className="gap-4 pt-4">
          {brouillon ? <Bandeau ton="non-valide" message={t('contenu.nonValideDetail')} /> : null}
          <View className="border-t border-encre-douce/30">
            {structures.map((s) => (
              <LigneListe
                key={s.id}
                icone={iconesMetier.soin}
                titre={s.nom}
                sousTitre={[t(`aide.types.${s.type}`), [s.adresse, s.commune, s.ville].filter(Boolean).join(', '), s.telephone, s.horaires]
                  .filter(Boolean)
                  .join(' · ')}
              />
            ))}
          </View>
        </View>
      )}
    </Ecran>
  );
}
