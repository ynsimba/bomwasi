import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { libelleHeure, type ReglagesRappels } from '@/domain/rappels';
import {
  alarmesExactesAccordees,
  demanderAlarmesExactes,
  demanderPermission,
  lirePermission,
  ouvrirReglagesSysteme,
  type EtatPermission,
} from '@/features/contraception/notifications';
import { texteNotification } from '@/features/contraception/textes-notifications';
import { useSession } from '@/features/session/session';
import { Bandeau, Bouton, ChoixHeure, Ecran, Icone, iconesMetier, Interrupteur, Texte } from '@/ui';

type CleInterrupteur = 'quotidienActif' | 'relances' | 'renouvellement' | 'echeance';

export default function EcranRappels() {
  const { t } = useTranslation();
  const router = useRouter();
  const reglages = useSession((s) => s.reglages);
  const modifierReglages = useSession((s) => s.modifierReglages);
  const rappels = reglages.rappels;
  const [permission, setPermission] = useState<EtatPermission | null>(null);
  const [alarmesExactes, setAlarmesExactes] = useState(true);
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    let actif = true;
    void Promise.all([lirePermission(), alarmesExactesAccordees()]).then(([p, a]) => {
      if (!actif) return;
      setPermission(p);
      setAlarmesExactes(a);
    });
    return () => {
      actif = false;
    };
  }, []);

  const enregistrer = async (modifs: Partial<ReglagesRappels>) => {
    setErreur(false);
    try {
      await modifierReglages({ rappels: { ...rappels, ...modifs } });
    } catch {
      setErreur(true);
    }
  };

  /** La permission est demandée au moment d'activer un rappel, jamais avant (SPEC §9). */
  const basculer = async (cle: CleInterrupteur, valeur: boolean) => {
    if (valeur) {
      const p = await demanderPermission();
      setPermission(p);
      if (p === 'refusee') return;
      setAlarmesExactes(await alarmesExactesAccordees());
    }
    await enregistrer({ [cle]: valeur });
  };

  const unActif = rappels.quotidienActif || rappels.renouvellement || rappels.echeance;
  const apercus = [
    texteNotification(t, { cle: 'rappelHeure', variables: { heure: libelleHeure(rappels.heure) } }, reglages.masquerNom),
    texteNotification(t, { cle: 'petitPoint', variables: {} }, reglages.masquerNom),
  ];

  return (
    <Ecran testID="ecran-rappels" onRetour={() => router.back()} titre={t('rappels.titre')} intro={t('rappels.intro')}>
      <View className="gap-6 pt-4">
        {permission === 'refusee' ? (
          <View className="gap-3" testID="rappels-refuses">
            <Bandeau ton="attention" message={t('rappels.refuse')} />
            <View className="px-ecran">
              <Bouton variante="secondaire" libelle={t('rappels.ouvrirReglages')} onPress={ouvrirReglagesSysteme} />
            </View>
          </View>
        ) : null}
        {permission === 'indisponible' ? <Bandeau ton="info" testID="rappels-web" message={t('rappels.indisponible')} /> : null}
        {permission === 'accordee' && unActif && !alarmesExactes ? (
          <View className="gap-3" testID="rappels-alarmes-exactes">
            <Bandeau ton="info" message={t('rappels.heureApprochee')} />
            <View className="px-ecran">
              <Bouton
                variante="secondaire"
                libelle={t('rappels.autoriserAlarmes')}
                onPress={() => void demanderAlarmesExactes().then(setAlarmesExactes)}
              />
            </View>
          </View>
        ) : null}

        <View className="border-t border-encre-douce/30">
          <Interrupteur
            testID="rappel-quotidien"
            libelle={t('rappels.quotidien')}
            aide={t('rappels.quotidienAide')}
            valeur={rappels.quotidienActif}
            onChange={(v) => void basculer('quotidienActif', v)}
          />
          {rappels.quotidienActif ? (
            <Interrupteur
              testID="rappel-relances"
              libelle={t('rappels.relances')}
              aide={t('rappels.relancesAide')}
              valeur={rappels.relances}
              onChange={(v) => void enregistrer({ relances: v })}
            />
          ) : null}
        </View>

        {rappels.quotidienActif ? (
          <ChoixHeure
            testID="rappel-heure"
            libelle={t('rappels.heure')}
            valeur={rappels.heure}
            pasMinutes={15}
            onChange={(heure) => void enregistrer({ heure })}
          />
        ) : null}

        <View className="border-t border-encre-douce/30">
          <Interrupteur
            testID="rappel-renouvellement"
            libelle={t('rappels.renouvellement')}
            aide={t('rappels.renouvellementAide')}
            valeur={rappels.renouvellement}
            onChange={(v) => void basculer('renouvellement', v)}
          />
          <Interrupteur
            testID="rappel-echeance"
            libelle={t('rappels.echeance')}
            aide={t('rappels.echeanceAide')}
            valeur={rappels.echeance}
            onChange={(v) => void basculer('echeance', v)}
          />
          <Interrupteur
            testID="masquer-nom"
            libelle={t('rappels.masquerNom')}
            aide={t('rappels.masquerNomAide')}
            valeur={reglages.masquerNom}
            onChange={(v) => void modifierReglages({ masquerNom: v }).catch(() => setErreur(true))}
          />
        </View>

        {erreur ? <Bandeau ton="attention" message={t('commun.erreur')} /> : null}

        <View className="gap-3 px-ecran" testID="apercu">
          <Texte variante="titre-3">{t('rappels.apercu')}</Texte>
          <Texte variante="petit" ton="encre-douce">
            {t('rappels.apercuAide')}
          </Texte>
          {apercus.map((texte) => (
            <View
              key={texte}
              className="flex-row items-center gap-3 rounded-champ border border-encre-douce/40 bg-surface px-4 py-3"
            >
              <Icone icone={iconesMetier.rappel} ton="indigo" />
              <View className="flex-1">
                <Texte variante="corps">{texte}</Texte>
              </View>
            </View>
          ))}
        </View>
      </View>
    </Ecran>
  );
}
