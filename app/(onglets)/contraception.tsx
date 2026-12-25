import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { randomUUID } from 'expo-crypto';
import { useTranslation } from 'react-i18next';

import { ajouterJours, type DateCivile } from '@/domain/dates';
import { libelleHeure } from '@/domain/rappels';
import {
  alerteRenouvellement,
  dernierJourPlaquette,
  debutPlaquetteSuivante,
  echeanceMethode,
  joursAvantEcheance,
  positionDuJour,
  DUREE_CYCLE_PLAQUETTE,
} from '@/domain/pilule';
import { formatsPlaquette, methodesAEcheance, type FormatPlaquette, type Methode, type Plaquette } from '@/domain/types';
import { GrillePlaquette } from '@/features/contraception/GrillePlaquette';
import { methodeCourante, plaquetteEnCours } from '@/features/session/selecteurs';
import { useSession } from '@/features/session/session';
import {
  Bandeau,
  Bouton,
  Ecran,
  Feuille,
  iconesInterface,
  iconesMetier,
  libelleDateLong,
  libelleJourMois,
  LigneListe,
  Puce,
  SelecteurDate,
  Texte,
} from '@/ui';

/** Échéance proche : bandeau d'information à partir de 14 jours avant. */
const JOURS_ECHEANCE_PROCHE = 14;

function estPilule(m: Methode | null): m is Methode {
  return m !== null && (m.type === 'pilule_combinee' || m.type === 'pilule_progestative');
}

function Section({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <View className="gap-2">
      <View className="px-ecran">
        <Texte variante="titre-3">{titre}</Texte>
      </View>
      {children}
    </View>
  );
}

function FeuillePlaquette({
  methode,
  precedente,
  jour,
  onFermer,
}: {
  methode: Methode;
  precedente: Plaquette | null;
  jour: DateCivile;
  onFermer: () => void;
}) {
  const { t } = useTranslation();
  const ecrire = useSession((s) => s.ecrire);
  const progestative = methode.type === 'pilule_progestative';
  const [format, setFormat] = useState<FormatPlaquette>(precedente?.format ?? (progestative ? '28' : '21'));
  const [debut, setDebut] = useState<DateCivile>(precedente ? debutPlaquetteSuivante(precedente) : jour);
  const [erreur, setErreur] = useState(false);

  const commencer = async () => {
    setErreur(false);
    try {
      await ecrire((d) => d.enregistrerPlaquette({ id: randomUUID(), methodeId: methode.id, format, debut }));
      onFermer();
    } catch {
      setErreur(true);
    }
  };

  return (
    <Feuille testID="feuille-plaquette" visible titre={t('plaquette.nouvelle')} onFermer={onFermer}>
      {progestative ? (
        <Texte variante="corps" ton="encre-douce">
          {t('plaquette.formatProgestative')}
        </Texte>
      ) : (
        <View className="gap-2">
          <Texte variante="corps-fort">{t('plaquette.format')}</Texte>
          <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-2">
            {formatsPlaquette.map((f) => (
              <Puce
                key={f}
                testID={`format-${f}`}
                mode="radio"
                libelle={t(`plaquette.formats.${f}`)}
                selectionnee={format === f}
                onPress={() => setFormat(f)}
              />
            ))}
          </View>
        </View>
      )}
      <View className="gap-2">
        <Texte variante="corps-fort">{t('plaquette.debut')}</Texte>
        <SelecteurDate
          testID="plaquette-debut"
          valeur={debut}
          onChange={setDebut}
          min={ajouterJours(jour, -DUREE_CYCLE_PLAQUETTE)}
          max={ajouterJours(jour, 7)}
          aujourdhui={jour}
        />
      </View>
      {erreur ? <Bandeau ton="attention" message={t('commun.erreur')} /> : null}
      <Bouton testID="plaquette-commencer" libelle={t('plaquette.commencer')} onPress={() => void commencer()} />
    </Feuille>
  );
}

function SectionPilule({ methode, jour }: { methode: Methode; jour: DateCivile }) {
  const { t } = useTranslation();
  const router = useRouter();
  const plaquettes = useSession((s) => s.plaquettes);
  const methodes = useSession((s) => s.methodes);
  const prises = useSession((s) => s.prises);
  const ecrire = useSession((s) => s.ecrire);
  const [feuille, setFeuille] = useState(false);
  const plaquette = plaquetteEnCours({ methodes, plaquettes }, jour);
  const progestative = methode.type === 'pilule_progestative';
  const terminee = plaquette !== null && positionDuJour(plaquette, jour) > DUREE_CYCLE_PLAQUETTE;
  const renouveler = plaquette !== null && !terminee && alerteRenouvellement(plaquette, jour);

  const basculer = async (position: number, pris: boolean) => {
    if (!plaquette) return;
    await ecrire((d) =>
      pris
        ? d.enregistrerPrise({ plaquetteId: plaquette.id, jour: position, prisLe: new Date().toISOString() })
        : d.supprimerPrise(plaquette.id, position),
    );
  };

  return (
    <Section titre={t('plaquette.titre')}>
      {plaquette && !terminee ? (
        <View className="gap-3">
          <View className="px-ecran">
            <Texte variante="corps" ton="encre-douce">
              {t('plaquette.periode', {
                debut: libelleJourMois(t, plaquette.debut),
                fin: libelleJourMois(t, dernierJourPlaquette(plaquette)),
              })}
            </Texte>
          </View>
          {renouveler ? (
            <Bandeau
              ton="info"
              testID="alerte-renouvellement"
              message={t('plaquette.renouvellement', { date: libelleJourMois(t, dernierJourPlaquette(plaquette)) })}
            />
          ) : null}
          <GrillePlaquette
            plaquette={plaquette}
            prises={prises}
            jour={jour}
            progestative={progestative}
            onBasculer={basculer}
          />
          {renouveler ? (
            <View className="px-ecran">
              <Bouton
                testID="plaquette-suivante"
                variante="secondaire"
                libelle={t('plaquette.suivante')}
                onPress={() => setFeuille(true)}
              />
            </View>
          ) : null}
        </View>
      ) : (
        <View className="gap-3 px-ecran">
          <Texte variante="corps" ton="encre-douce">
            {t(terminee ? 'plaquette.terminee' : 'plaquette.aucune')}
          </Texte>
          <Bouton
            testID="plaquette-ouvrir"
            libelle={t(terminee ? 'plaquette.suivante' : 'plaquette.nouvelle')}
            onPress={() => setFeuille(true)}
          />
        </View>
      )}
      <View className="border-t border-encre-douce/30">
        <LigneListe
          testID="lien-oubli"
          icone={iconesMetier.contraception}
          titre={t('contraception.oubli')}
          onPress={() => router.push('/oubli')}
        />
      </View>
      {feuille ? (
        <FeuillePlaquette methode={methode} precedente={plaquette} jour={jour} onFermer={() => setFeuille(false)} />
      ) : null}
    </Section>
  );
}

function EtatEcheance({ methode, jour }: { methode: Methode; jour: DateCivile }) {
  const { t } = useTranslation();
  const router = useRouter();
  const echeance = echeanceMethode(methode);
  const restants = joursAvantEcheance(methode, jour);
  if (echeance === null || restants === null) {
    return (
      <View className="border-t border-encre-douce/30">
        <LigneListe
          testID="echeance-a-renseigner"
          icone={iconesInterface.heure}
          titre={t('contraception.echeanceInconnue')}
          sousTitre={t('contraception.echeanceInconnueAide')}
          onPress={() => router.push({ pathname: '/methode', params: { modifier: '1' } })}
        />
      </View>
    );
  }
  return (
    <View className="gap-3">
      <View className="border-t border-encre-douce/30">
        <LigneListe
          testID="echeance"
          icone={iconesInterface.heure}
          titre={t('contraception.echeance', { date: libelleDateLong(t, echeance) })}
          sousTitre={
            restants >= 0 ? t('contraception.echeanceDans', { count: restants }) : t('contraception.echeancePassee')
          }
          onPress={() => router.push({ pathname: '/methode', params: { modifier: '1' } })}
        />
      </View>
      {restants < 0 ? (
        <Bandeau ton="attention" testID="echeance-depassee" message={t('contraception.echeanceDepassee')} />
      ) : restants <= JOURS_ECHEANCE_PROCHE ? (
        <Bandeau ton="info" testID="echeance-proche" message={t('contraception.echeanceProche')} />
      ) : null}
    </View>
  );
}

export default function OngletContraception() {
  const { t } = useTranslation();
  const router = useRouter();
  const jour = useSession((s) => s.jour);
  const methodes = useSession((s) => s.methodes);
  const rapports = useSession((s) => s.rapports);
  const courante = methodeCourante(methodes, jour);
  const historique = methodes
    .filter((m) => m !== courante && m.fin !== null && m.fin >= m.debut && m.fin < jour)
    .reverse();
  const rapportsRecents = rapports
    .filter((r) => r.date >= ajouterJours(jour, -30))
    .sort((a, b) => (a.date + a.heure < b.date + b.heure ? 1 : -1));

  return (
    <Ecran testID="ecran-contraception" bords={['top']} titre={t('onglets.contraception')}>
      <View className="gap-8 pt-2">
        <Section titre={t('contraception.maMethode')}>
          <View className="border-t border-encre-douce/30">
            <LigneListe
              testID="methode-courante"
              icone={iconesMetier.contraception}
              titre={courante ? t(`methodes.${courante.type}`) : t('contraception.aucuneMethode')}
              sousTitre={
                courante
                  ? [
                      t('contraception.depuis', { date: libelleDateLong(t, courante.debut) }),
                      courante.type === 'pilule_progestative' && courante.sousType
                        ? t(`contraception.sousTypes.${courante.sousType}`)
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')
                  : t('contraception.aucuneAide')
              }
            />
            <LigneListe
              testID="changer-methode"
              icone={iconesInterface.modifier}
              titre={t(courante && courante.type !== 'aucune' ? 'contraception.changer' : 'contraception.choisir')}
              onPress={() => router.push('/methode')}
            />
          </View>
          {courante && methodesAEcheance.has(courante.type) ? <EtatEcheance methode={courante} jour={jour} /> : null}
        </Section>

        {estPilule(courante) ? <SectionPilule methode={courante} jour={jour} /> : null}

        <Section titre={t('contraception.urgenceTitre')}>
          <View className="border-t border-encre-douce/30">
            <LigneListe
              testID="lien-urgence"
              icone={iconesMetier.urgence}
              titre={t('contraception.urgence')}
              sousTitre={t('contraception.urgenceAide')}
              onPress={() => router.push('/urgence')}
            />
            {rapportsRecents.map((r) => (
              <LigneListe
                key={r.id}
                testID={`rapport-${r.id}`}
                titre={t('contraception.rapportDu', { date: libelleJourMois(t, r.date), heure: libelleHeure(r.heure) })}
                onPress={() => router.push({ pathname: '/urgence/[id]', params: { id: r.id } })}
              />
            ))}
          </View>
        </Section>

        <Section titre={t('contraception.rappelsTitre')}>
          <View className="border-t border-encre-douce/30">
            <LigneListe
              testID="lien-rappels"
              icone={iconesMetier.rappel}
              titre={t('contraception.rappels')}
              sousTitre={t('contraception.rappelsAide')}
              onPress={() => router.push('/rappels')}
            />
          </View>
        </Section>

        {historique.length > 0 ? (
          <Section titre={t('contraception.historique')}>
            <View className="border-t border-encre-douce/30">
              {historique.map((m) => (
                <LigneListe
                  key={m.id}
                  titre={t(`methodes.${m.type}`)}
                  sousTitre={t('contraception.periode', {
                    debut: libelleJourMois(t, m.debut),
                    fin: libelleJourMois(t, m.fin ?? m.debut),
                  })}
                />
              ))}
            </View>
          </Section>
        ) : null}
      </View>
    </Ecran>
  );
}
