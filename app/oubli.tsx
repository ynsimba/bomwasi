import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import {
  comprimesNonConfirmes,
  conduiteCombinee,
  conduiteProgestative,
  nombreComprimes,
  positionDuJour,
  seuilRetardProgestative,
  type Conduite,
} from '@/domain/pilule';
import { BlocMedical } from '@/features/contraception/BlocMedical';
import { seuils, useParagraphesMedicaux, type IdTexteMedical } from '@/features/contraception/contenus';
import { methodeCourante, plaquetteEnCours } from '@/features/session/selecteurs';
import { useSession } from '@/features/session/session';
import {
  Apparition,
  Bandeau,
  Bouton,
  CarteReglage,
  Compteur,
  Ecran,
  EtatVide,
  iconesInterface,
  iconesMetier,
  Puce,
  type LucideIcon,
  type NomJeton,
} from '@/ui';

type OuiNon = 'oui' | 'non' | null;
type Dose = 'faible' | 'normale' | 'nsp' | null;

interface PropsQuestion {
  icone: LucideIcon;
  fond: string;
  ton: NomJeton;
  titre: string;
  aide?: string;
  children: React.ReactNode;
}

/** Une question par carte, avec sa pastille d'icône (D71). */
function Question({ icone, fond, ton, titre, aide, children }: PropsQuestion) {
  return (
    <CarteReglage icone={icone} fond={fond} ton={ton} titre={titre} aide={aide}>
      {children}
    </CarteReglage>
  );
}

function ChoixOuiNon({ valeur, onChange, testID }: { valeur: OuiNon; onChange: (v: OuiNon) => void; testID: string }) {
  const { t } = useTranslation();
  return (
    <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-2">
      {(['oui', 'non'] as const).map((v) => (
        <Puce
          key={v}
          testID={`${testID}-${v}`}
          mode="radio"
          libelle={t(`oubli.${v}`)}
          selectionnee={valeur === v}
          onPress={() => onChange(v)}
        />
      ))}
    </View>
  );
}

export default function EcranOubli() {
  const { t } = useTranslation();
  const router = useRouter();
  const paragraphe = useParagraphesMedicaux();
  const jour = useSession((s) => s.jour);
  const methodes = useSession((s) => s.methodes);
  const plaquettes = useSession((s) => s.plaquettes);
  const prises = useSession((s) => s.prises);
  const methode = methodeCourante(methodes, jour);
  const plaquette = plaquetteEnCours({ methodes, plaquettes }, jour);
  const progestative = methode?.type === 'pilule_progestative';
  const combinee = methode?.type === 'pilule_combinee';

  // Valeurs proposées d'après la plaquette : premier comprimé non confirmé, nombre de manques.
  const manques = plaquette ? comprimesNonConfirmes(plaquette, prises, jour) : [];
  const positionMax = plaquette ? nombreComprimes(plaquette.format) : 28;
  const positionInitiale =
    manques[0] ?? (plaquette ? Math.min(Math.max(positionDuJour(plaquette, jour), 1), positionMax) : 1);

  const [nombre, setNombre] = useState(Math.min(Math.max(manques.length, 1), 7));
  const [position, setPosition] = useState(positionInitiale);
  const [dose, setDose] = useState<Dose>(null);
  const [heures, setHeures] = useState(3);
  const [rapport, setRapport] = useState<OuiNon>(null);
  const [conduite, setConduite] = useState<Conduite | null>(null);

  if (!seuils || (!combinee && !progestative)) {
    return (
      <Ecran testID="ecran-oubli" onRetour={() => router.back()} titre={t('oubli.titre')}>
        <EtatVide icone={iconesMetier.contraception} titre={t('oubli.sansPiluleTitre')} message={t('oubli.sansPilule')} />
      </Ecran>
    );
  }

  const params = seuils.parametres;
  const joursRapport = combinee ? params.combinee.joursRapportUrgence : params.progestative.joursRapportUrgence;
  // Sous-type inconnu : seuil le plus court, donc le plus protecteur (D33).
  const sousType = methode?.sousType ?? 'classique';
  const complet = rapport !== null && (progestative || dose !== null);

  const calculer = () => {
    if (!complet) return;
    setConduite(
      combinee
        ? conduiteCombinee(params.combinee, {
            comprimesOublies: nombre,
            position,
            format: plaquette?.format ?? '21',
            faibleDose: dose !== 'normale',
            rapportRecent: rapport === 'oui',
          })
        : conduiteProgestative(params.progestative, { retardHeures: heures, sousType, rapportRecent: rapport === 'oui' }),
    );
  };

  const variables = (id: IdTexteMedical) => {
    if (id === 'oubli.urgence') return { jours: joursRapport };
    if (id === 'oubli.combinee.important' || id === 'oubli.progestative.retard') {
      return { jours: conduite?.protectionJours ?? 0 };
    }
    return undefined;
  };
  const idsResultat: IdTexteMedical[] = conduite
    ? [...conduite.messages, combinee ? 'oubli.combinee.vomissements' : 'oubli.progestative.vomissements']
    : [];

  return (
    <Ecran
      testID="ecran-oubli"
      onRetour={() => router.back()}
      titre={t('oubli.titre')}
      intro={t('oubli.intro')}
    >
      <View className="pt-2">
        {combinee ? (
          <>
            <Question icone={iconesMetier.contraception} fond="bg-lilas" ton="indigo" titre={t('oubli.combien')}>
              <Compteur
                testID="oubli-nombre"
                afficherLibelle={false}
                libelle={t('oubli.combien')}
                valeur={nombre}
                min={1}
                max={7}
                format={(v) => t('oubli.comprimes', { count: v })}
                onChange={(v) => {
                  setNombre(v);
                  setConduite(null);
                }}
              />
            </Question>
            <Question icone={iconesMetier.calendrier} fond="bg-peche" ton="terre" titre={t('oubli.position')} aide={t('oubli.positionAide')}>
              <Compteur
                testID="oubli-position"
                afficherLibelle={false}
                libelle={t('oubli.position')}
                valeur={position}
                min={1}
                max={positionMax}
                format={(v) => t('plaquette.comprime', { n: v })}
                onChange={(v) => {
                  setPosition(v);
                  setConduite(null);
                }}
              />
            </Question>
            <Question icone={iconesInterface.info} fond="bg-rose-pale" ton="indigo" titre={t('oubli.dose')} aide={t('oubli.doseAide')}>
              <View accessibilityRole="radiogroup" className="gap-2">
                {(['faible', 'normale', 'nsp'] as const).map((d) => (
                  <Puce
                    key={d}
                    testID={`dose-${d}`}
                    mode="radio"
                    libelle={t(`oubli.doses.${d}`)}
                    selectionnee={dose === d}
                    onPress={() => {
                      setDose(d);
                      setConduite(null);
                    }}
                  />
                ))}
              </View>
            </Question>
          </>
        ) : (
          <Question
            icone={iconesInterface.heure}
            fond="bg-lilas"
            ton="indigo"
            titre={t('oubli.retard')}
            aide={t('oubli.retardAide', { heures: seuilRetardProgestative(params.progestative, sousType) })}
          >
            <Compteur
              testID="oubli-heures"
              afficherLibelle={false}
              libelle={t('oubli.retard')}
              valeur={heures}
              min={1}
              max={72}
              format={(v) => t('oubli.heures', { count: v })}
              onChange={(v) => {
                setHeures(v);
                setConduite(null);
              }}
            />
          </Question>
        )}

        <Question icone={iconesInterface.partenaire} fond="bg-peche" ton="terre" titre={t('oubli.rapport', { jours: joursRapport })}>
          <ChoixOuiNon
            testID="oubli-rapport"
            valeur={rapport}
            onChange={(v) => {
              setRapport(v);
              setConduite(null);
            }}
          />
        </Question>

        <View className="mb-4 px-ecran">
          <Bouton testID="oubli-calculer" libelle={t('oubli.voir')} desactive={!complet} onPress={calculer} />
        </View>

        {conduite ? (
          <Apparition>
            <View testID="oubli-conduite" accessibilityLiveRegion="polite">
              <CarteReglage icone={iconesInterface.valide} fond="bg-lilas" ton="indigo" titre={t('oubli.conduite')}>
                <BlocMedical marge={false} paragraphes={idsResultat.map((id) => paragraphe(id, variables(id)))} />
                {conduite.envisagerUrgence ? (
                  <Bouton
                    testID="oubli-vers-urgence"
                    variante="secondaire"
                    icone={iconesMetier.urgence}
                    libelle={t('oubli.versUrgence')}
                    onPress={() => router.push('/urgence')}
                  />
                ) : null}
              </CarteReglage>
              <Bandeau marge ton="info" message={t('oubli.soignant')} />
            </View>
          </Apparition>
        ) : null}
      </View>
    </Ecran>
  );
}
