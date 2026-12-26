import { useCallback, useEffect, useState } from 'react';
import { AppState, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { libelleHeure } from '@/domain/rappels';
import { depuisDateLocale } from '@/domain/dates';
import { dateTestGrossesse, etatUrgence, heuresEcoulees, heuresRestantes, rappelsUrgence } from '@/domain/urgence';
import { BlocMedical } from '@/features/contraception/BlocMedical';
import { useParagraphesMedicaux, type IdTexteMedical } from '@/features/contraception/contenus';
import { useSession } from '@/features/session/session';
import {
  Bandeau,
  Bouton,
  CarteListe,
  CarteReglage,
  Degrade,
  Ecran,
  EtatVide,
  iconesInterface,
  iconesMetier,
  libelleDateLong,
  LigneListe,
  Texte,
} from '@/ui';

const deux = (n: number) => String(n).padStart(2, '0');
const heureDe = (d: Date) => `${deux(d.getHours())}:${deux(d.getMinutes())}`;

/** Rafraîchit l'affichage ; le calcul repart toujours de l'heure enregistrée du rapport. */
const RAFRAICHISSEMENT_MS = 60_000;

function Section({ titre, children, testID }: { titre: string; children: React.ReactNode; testID?: string }) {
  return (
    <View className="gap-3" testID={testID}>
      <View className="px-ecran">
        <Texte variante="titre-2">{titre}</Texte>
      </View>
      {children}
    </View>
  );
}

export default function UrgenceSituation() {
  const { t } = useTranslation();
  const router = useRouter();
  const paragraphe = useParagraphesMedicaux();
  const { id } = useLocalSearchParams<{ id: string }>();
  const rapport = useSession((s) => s.rapports.find((r) => r.id === id) ?? null);
  const ecrire = useSession((s) => s.ecrire);
  const [maintenant, setMaintenant] = useState(() => new Date());
  const [confirmer, setConfirmer] = useState(false);

  useFocusEffect(useCallback(() => setMaintenant(new Date()), []));
  useEffect(() => {
    const minuterie = setInterval(() => setMaintenant(new Date()), RAFRAICHISSEMENT_MS);
    const abonnement = AppState.addEventListener('change', (e) => {
      if (e === 'active') setMaintenant(new Date());
    });
    return () => {
      clearInterval(minuterie);
      abonnement.remove();
    };
  }, []);

  if (!rapport) {
    return (
      <Ecran testID="ecran-urgence-situation" onRetour={() => router.back()} titre={t('urgence.titre')}>
        <EtatVide icone={iconesMetier.urgence} titre={t('urgence.introuvableTitre')} message={t('urgence.introuvable')} />
      </Ecran>
    );
  }

  const heures = heuresEcoulees(rapport, maintenant);
  const etat = etatUrgence(heures);
  const agir = etat === 'agir_et_pep' || etat === 'agir';
  const ids: IdTexteMedical[] = [
    ...(agir ? (['urgence.agir', 'urgence.pilule', 'urgence.diu', 'urgence.vomissements'] as const) : (['urgence.soignant'] as const)),
    ...(etat === 'agir_et_pep' ? (['urgence.pep'] as const) : []),
    'urgence.ist',
    'urgence.pasAvortement',
  ];
  const brouillon = ids.some((i) => paragraphe(i).statut === 'brouillon');
  const p = (liste: IdTexteMedical[]) => liste.map((i) => paragraphe(i));

  /** Note (ou annule) la prise : les rappels toutes les 2 h sont recalculés, le test à 21 jours reste. */
  const noterPrise = async (quand: Date | null) => {
    const maj = { ...rapport, priseUrgence: quand ? quand.toISOString() : null };
    const ponctuels = rappelsUrgence(maj, new Date()).map((r, i) => ({ id: `urgence-${maj.id}-${i}`, quand: r.quand, type: r.type }));
    await ecrire((d) => d.enregistrerRapport(maj, ponctuels));
  };

  const supprimer = async () => {
    await ecrire((d) => d.supprimerRapport(rapport.id));
    router.back();
  };

  return (
    <Ecran
      testID="ecran-urgence-situation"
      onRetour={() => router.back()}
      surtitre={t('urgence.rapportDu', { date: libelleDateLong(t, rapport.date), heure: libelleHeure(rapport.heure) })}
      titre={t('urgence.titre')}
    >
      <View className="gap-8 pt-2">
        {brouillon ? <Bandeau marge ton="non-valide" testID="bandeau-non-valide" message={t('contenu.nonValideDetail')} /> : null}

        <View className="mx-ecran gap-1 overflow-hidden rounded-carte px-5 py-5" accessibilityLiveRegion="polite">
          <Degrade
            arrets={agir ? [{ couleur: 'rose', opacite: 0.75 }, { couleur: 'peche' }] : [{ couleur: 'surface' }]}
            sens="horizontal"
            rayon={28}
          />
          <Texte variante="titre-3" testID="urgence-ecoule">
            {heures < 1 ? t('urgence.ecouleMoinsUneHeure') : t('urgence.ecoule', { count: Math.floor(heures) })}
          </Texte>
          {agir ? (
            <Texte variante="corps" testID="urgence-restant">
              {t('urgence.restant', { count: Math.floor(heuresRestantes(heures)) })}
            </Texte>
          ) : null}
        </View>

        {agir || rapport.priseUrgence ? (
          <CarteReglage
            icone={iconesMetier.contraception}
            fond={rapport.priseUrgence ? 'bg-lilas' : 'bg-peche'}
            ton={rapport.priseUrgence ? 'indigo' : 'terre'}
            titre={t('urgence.priseTitre')}
            aide={
              rapport.priseUrgence
                ? t('urgence.priseNotee', {
                    date: libelleDateLong(t, depuisDateLocale(new Date(rapport.priseUrgence))),
                    heure: heureDe(new Date(rapport.priseUrgence)),
                  })
                : t('urgence.priseAide')
            }
            testID="carte-prise"
          >
            {rapport.priseUrgence ? (
              <Bouton testID="prise-annuler" variante="discret" libelle={t('commun.annuler')} onPress={() => void noterPrise(null)} />
            ) : (
              <Bouton
                testID="prise-faite"
                icone={iconesInterface.valide}
                libelle={t('urgence.priseFaite')}
                onPress={() => void noterPrise(new Date())}
              />
            )}
          </CarteReglage>
        ) : null}

        {agir ? (
          <Section titre={t('urgence.sectionContraception')} testID="section-contraception">
            <BlocMedical bandeau={false} paragraphes={p(['urgence.agir', 'urgence.pilule', 'urgence.diu', 'urgence.vomissements'])} />
          </Section>
        ) : (
          <Section titre={t('urgence.sectionSoignant')} testID="section-soignant">
            <BlocMedical bandeau={false} paragraphes={p(['urgence.soignant'])} />
          </Section>
        )}

        {etat === 'agir_et_pep' ? (
          <Section titre={t('urgence.sectionVih')} testID="section-vih">
            <BlocMedical bandeau={false} paragraphes={p(['urgence.pep'])} />
          </Section>
        ) : null}

        <Section titre={t('urgence.sectionSavoir')}>
          <BlocMedical bandeau={false} paragraphes={p(['urgence.ist', 'urgence.pasAvortement'])} />
        </Section>

        <Section titre={t('urgence.sectionTest')} testID="section-test">
          <View className="px-ecran">
            <Texte variante="corps">{t('urgence.test', { date: libelleDateLong(t, dateTestGrossesse(rapport)) })}</Texte>
          </View>
        </Section>

        <CarteListe>
          <LigneListe
            testID="lien-pas-voulu"
            icone={iconesMetier.soin}
            titre={t('urgence.pasVoulu')}
            sousTitre={t('urgence.pasVouluAide')}
            onPress={() => router.push('/urgence/pas-voulu')}
          />
        </CarteListe>

        <View className="gap-3 px-ecran">
          {confirmer ? (
            <>
              <Bandeau ton="attention" message={t('urgence.supprimerTexte')} />
              <Bouton testID="urgence-confirmer-suppression" libelle={t('urgence.supprimerConfirmer')} onPress={() => void supprimer()} />
              <Bouton variante="discret" libelle={t('commun.annuler')} onPress={() => setConfirmer(false)} />
            </>
          ) : (
            <Bouton
              testID="urgence-supprimer"
              variante="discret"
              icone={iconesMetier.suppression}
              libelle={t('urgence.supprimer')}
              onPress={() => setConfirmer(true)}
            />
          )}
        </View>
      </View>
    </Ecran>
  );
}
