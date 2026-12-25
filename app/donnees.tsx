import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { journalVersCsv, nomFichierExport, type FormatExport } from '@/domain/export';
import { FeuilleEffacement } from '@/features/confidentialite/FeuilleEffacement';
import { partagerFichier } from '@/features/donnees/partage';
import { useSession } from '@/features/session/session';
import { Bandeau, Bouton, Ecran, Feuille, iconesMetier, LigneListe, Texte } from '@/ui';

type Etat = 'repos' | 'en-cours' | 'reussi' | 'erreur';

export default function EcranDonnees() {
  const { t } = useTranslation();
  const router = useRouter();
  const base = useSession((s) => s.base);
  const jour = useSession((s) => s.jour);
  const nbJours = useSession((s) => s.journal.length);
  const [format, setFormat] = useState<FormatExport | null>(null);
  const [etat, setEtat] = useState<Etat>('repos');
  const [effacer, setEffacer] = useState(false);

  const exporter = async (f: FormatExport) => {
    if (!base) return;
    setEtat('en-cours');
    try {
      const donnees = await base.depot.exporter();
      const contenu = f === 'json' ? JSON.stringify(donnees, null, 2) : journalVersCsv(donnees.journal);
      await partagerFichier(nomFichierExport(f, jour), contenu, f);
      setEtat('reussi');
      setFormat(null);
    } catch {
      setEtat('erreur');
    }
  };

  return (
    <Ecran testID="ecran-donnees" onRetour={() => router.back()} titre={t('donnees.titre')} intro={t('donnees.intro')}>
      <View className="gap-8 pt-4">
        <View className="gap-2">
          <View className="px-ecran">
            <Texte variante="titre-3">{t('donnees.exporter')}</Texte>
          </View>
          <View className="border-t border-encre-douce/30">
            <LigneListe
              testID="export-json"
              icone={iconesMetier.export}
              titre={t('donnees.json')}
              sousTitre={t('donnees.jsonAide')}
              onPress={() => setFormat('json')}
            />
            <LigneListe
              testID="export-csv"
              icone={iconesMetier.export}
              titre={t('donnees.csv')}
              sousTitre={t('donnees.csvAide', { count: nbJours })}
              onPress={() => setFormat('csv')}
            />
          </View>
          {etat === 'reussi' ? <Bandeau ton="succes" testID="export-reussi" message={t('donnees.reussi')} /> : null}
        </View>

        <View className="gap-2">
          <View className="px-ecran">
            <Texte variante="titre-3">{t('donnees.effacer')}</Texte>
          </View>
          <View className="border-t border-encre-douce/30">
            <LigneListe
              testID="effacer-tout"
              icone={iconesMetier.suppression}
              titre={t('donnees.effacerTout')}
              sousTitre={t('donnees.effacerAide')}
              onPress={() => setEffacer(true)}
            />
          </View>
        </View>
      </View>

      <Feuille
        testID="feuille-export"
        visible={format !== null}
        titre={t('donnees.avertissementTitre')}
        onFermer={() => {
          setFormat(null);
          setEtat('repos');
        }}
      >
        <Bandeau ton="attention" message={t('donnees.avertissement')} />
        {etat === 'erreur' ? <Bandeau ton="attention" testID="export-erreur" message={t('donnees.erreur')} /> : null}
        <Bouton
          testID="export-confirmer"
          libelle={t('donnees.confirmer')}
          chargement={etat === 'en-cours'}
          onPress={() => {
            if (format) void exporter(format);
          }}
        />
        <Bouton variante="discret" libelle={t('commun.annuler')} onPress={() => setFormat(null)} />
      </Feuille>

      <FeuilleEffacement
        visible={effacer}
        onFermer={() => setEffacer(false)}
        titre={t('donnees.effacerTout')}
        explication={t('donnees.effacerExplication')}
      />
    </Ecran>
  );
}
