import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn, FadeInDown, ReduceMotion } from 'react-native-reanimated';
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
import { Apparition, Bandeau, Bouton, CarteListe, CarteReglage, ChoixHeure, Ecran, Icone, iconesInterface, iconesMetier, Interrupteur, ombres, Texte, useEntree } from '@/ui';

type CleInterrupteur = 'quotidienActif' | 'relances' | 'renouvellement' | 'echeance';

export default function EcranRappels() {
  const siMouvement = useEntree();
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
      <View className="h-2" />

      {permission === 'refusee' ? (
        <View className="mb-4 gap-3" testID="rappels-refuses">
          <Bandeau marge ton="attention" message={t('rappels.refuse')} />
          <View className="px-ecran">
            <Bouton variante="secondaire" libelle={t('rappels.ouvrirReglages')} onPress={ouvrirReglagesSysteme} />
          </View>
        </View>
      ) : null}
      {permission === 'indisponible' ? (
        <View className="mb-4">
          <Bandeau marge ton="info" testID="rappels-web" message={t('rappels.indisponible')} />
        </View>
      ) : null}
      {permission === 'accordee' && unActif && !alarmesExactes ? (
        <View className="mb-4 gap-3" testID="rappels-alarmes-exactes">
          <Bandeau marge ton="info" message={t('rappels.heureApprochee')} />
          <View className="px-ecran">
            <Bouton
              variante="secondaire"
              libelle={t('rappels.autoriserAlarmes')}
              onPress={() => void demanderAlarmesExactes().then(setAlarmesExactes)}
            />
          </View>
        </View>
      ) : null}

      <View className="mb-4">
        <CarteListe testID="rappels-section-quotidien">
          <Interrupteur
            testID="rappel-quotidien"
            icone={iconesMetier.rappel}
            libelle={t('rappels.quotidien')}
            aide={t('rappels.quotidienAide')}
            valeur={rappels.quotidienActif}
            onChange={(v) => void basculer('quotidienActif', v)}
          />
          {rappels.quotidienActif ? (
            <Animated.View entering={siMouvement(FadeIn.duration(260).reduceMotion(ReduceMotion.System))}>
              <Interrupteur
                testID="rappel-relances"
                icone={iconesInterface.heure}
                libelle={t('rappels.relances')}
                aide={t('rappels.relancesAide')}
                valeur={rappels.relances}
                onChange={(v) => void enregistrer({ relances: v })}
              />
            </Animated.View>
          ) : null}
        </CarteListe>
      </View>

      {rappels.quotidienActif ? (
        <Animated.View entering={siMouvement(FadeInDown.duration(320).reduceMotion(ReduceMotion.System))}>
          <CarteReglage icone={iconesInterface.heure} fond="bg-lilas" ton="indigo" titre={t('rappels.heure')} testID="rappels-section-heure">
            {/* L'heure choisie, en grand : elle glisse à chaque changement. */}
            <View className="items-center rounded-3xl bg-fond py-4" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <Apparition key={rappels.heure} depuis={{ y: 8 }} duree={260}>
                <Texte variante="titre-1" testID="rappel-heure-affichee">
                  {libelleHeure(rappels.heure)}
                </Texte>
              </Apparition>
            </View>
            <ChoixHeure
              testID="rappel-heure"
              libelle={t('rappels.heure')}
              valeur={rappels.heure}
              pasMinutes={15}
              marge={false}
              afficherLibelle={false}
              onChange={(heure) => void enregistrer({ heure })}
            />
          </CarteReglage>
        </Animated.View>
      ) : null}

      <View className="mb-4">
        <CarteListe testID="rappels-section-methode">
          <Interrupteur
            testID="rappel-renouvellement"
            icone={iconesMetier.contraception}
            libelle={t('rappels.renouvellement')}
            aide={t('rappels.renouvellementAide')}
            valeur={rappels.renouvellement}
            onChange={(v) => void basculer('renouvellement', v)}
          />
          <Interrupteur
            testID="rappel-echeance"
            icone={iconesMetier.calendrier}
            libelle={t('rappels.echeance')}
            aide={t('rappels.echeanceAide')}
            valeur={rappels.echeance}
            onChange={(v) => void basculer('echeance', v)}
          />
        </CarteListe>
      </View>

      <CarteReglage
        icone={iconesMetier.rappel}
        fond="bg-peche"
        ton="terre"
        titre={t('rappels.apercu')}
        aide={t('rappels.apercuAide')}
        testID="apercu"
        lignes={
          <Interrupteur
            testID="masquer-nom"
            icone={iconesMetier.masquer}
            libelle={t('rappels.masquerNom')}
            aide={t('rappels.masquerNomAide')}
            valeur={reglages.masquerNom}
            onChange={(v) => void modifierReglages({ masquerNom: v }).catch(() => setErreur(true))}
          />
        }
      >
        <View className="gap-2">
          {apercus.map((texte, i) => (
            // Chaque notification se rejoue quand son texte change (heure, nom masqué).
            <Apparition key={texte} delai={i * 90} depuis={{ y: 10 }}>
              <View className="flex-row items-center gap-3 rounded-3xl bg-fond px-4 py-3" style={{ boxShadow: ombres.douce }}>
                <View className="h-10 w-10 items-center justify-center rounded-full bg-indigo">
                  <Icone icone={iconesMetier.rappel} taille={22} ton="sur-indigo" />
                </View>
                <View className="flex-1">
                  <Texte variante="corps">{texte}</Texte>
                </View>
              </View>
            </Apparition>
          ))}
        </View>
      </CarteReglage>

      {erreur ? <Bandeau marge ton="attention" message={t('commun.erreur')} /> : null}
    </Ecran>
  );
}
