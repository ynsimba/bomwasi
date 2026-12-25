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
import { Bandeau, Bouton, Compteur, Ecran, EtatVide, iconesMetier, Puce, Texte } from '@/ui';

type OuiNon = 'oui' | 'non' | null;
type Dose = 'faible' | 'normale' | 'nsp' | null;

function Question({ titre, aide, children }: { titre: string; aide?: string; children: React.ReactNode }) {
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
      <View className="gap-8 pt-4">
        {combinee ? (
          <>
            <Question titre={t('oubli.combien')}>
              <Compteur
                testID="oubli-nombre"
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
            <Question titre={t('oubli.position')} aide={t('oubli.positionAide')}>
              <Compteur
                testID="oubli-position"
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
            <Question titre={t('oubli.dose')} aide={t('oubli.doseAide')}>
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
            titre={t('oubli.retard')}
            aide={t('oubli.retardAide', { heures: seuilRetardProgestative(params.progestative, sousType) })}
          >
            <Compteur
              testID="oubli-heures"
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

        <Question titre={t('oubli.rapport', { jours: joursRapport })}>
          <ChoixOuiNon
            testID="oubli-rapport"
            valeur={rapport}
            onChange={(v) => {
              setRapport(v);
              setConduite(null);
            }}
          />
        </Question>

        <View className="px-ecran">
          <Bouton testID="oubli-calculer" libelle={t('oubli.voir')} desactive={!complet} onPress={calculer} />
        </View>

        {conduite ? (
          <View className="gap-4" testID="oubli-conduite" accessibilityLiveRegion="polite">
            <View className="px-ecran">
              <Texte variante="titre-3">{t('oubli.conduite')}</Texte>
            </View>
            <BlocMedical paragraphes={idsResultat.map((id) => paragraphe(id, variables(id)))} />
            {conduite.envisagerUrgence ? (
              <View className="px-ecran">
                <Bouton
                  testID="oubli-vers-urgence"
                  variante="secondaire"
                  icone={iconesMetier.urgence}
                  libelle={t('oubli.versUrgence')}
                  onPress={() => router.push('/urgence')}
                />
              </View>
            ) : null}
            <Bandeau marge ton="info" message={t('oubli.soignant')} />
          </View>
        ) : null}
      </View>
    </Ecran>
  );
}
