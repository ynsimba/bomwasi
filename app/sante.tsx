import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { randomUUID } from 'expo-crypto';
import { useTranslation } from 'react-i18next';

import { comparer, estDateCivile } from '@/domain/dates';
import {
  bornesConstantes,
  champsConstante,
  electrophoreses,
  groupesSanguins,
  serologies,
  validerMesure,
  type ChampConstante,
  type Constante,
  type ErreurChamp,
  type ProfilSante,
} from '@/domain/sante';
import { formaterSaisieDate } from '@/features/session/demarrage';
import { useSession } from '@/features/session/session';
import {
  Bandeau,
  Bouton,
  CarteListe,
  CarteReglage,
  Champ,
  Ecran,
  Feuille,
  iconesInterface,
  iconesMetier,
  libelleDateLong,
  libelleNombre,
  LigneListe,
  Puce,
  formatHeure,
} from '@/ui';

/** Mesures affichées d'abord, puis par groupe de la même taille. */
const PAS_HISTORIQUE = 10;

const deux = (n: number) => String(n).padStart(2, '0');
const heureDe = (d: Date) => `${deux(d.getHours())}:${deux(d.getMinutes())}`;
const saisiesVides = (): Record<ChampConstante, string> => ({ systolique: '', diastolique: '', temperature: '', saturation: '' });
const estDateSaisie = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && estDateCivile(v);

interface PropsChoix<T extends string> {
  testID: string;
  libelle: string;
  options: readonly { valeur: T | null; libelle: string }[];
  valeur: T | null;
  onChoisir: (v: T | null) => void;
}

/** Choix unique en puces ; l'option « null » couvre « je ne sais pas » ou « je préfère ne pas dire ». */
function Choix<T extends string>({ testID, libelle, options, valeur, onChoisir }: PropsChoix<T>) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={libelle} className="flex-row flex-wrap gap-2">
      {options.map((o) => (
        <Puce
          key={o.valeur ?? 'aucun'}
          testID={`${testID}-${o.valeur ?? 'aucun'}`}
          mode="radio"
          libelle={o.libelle}
          selectionnee={valeur === o.valeur}
          onPress={() => onChoisir(o.valeur)}
        />
      ))}
    </View>
  );
}

/** Dossier santé (D77) : profil, dépistage et constantes avec historique, sans interprétation. */
export default function EcranSante() {
  const { t } = useTranslation();
  const router = useRouter();
  const jour = useSession((s) => s.jour);
  const sante = useSession((s) => s.reglages.sante);
  const constantes = useSession((s) => s.constantes);
  const ecrire = useSession((s) => s.ecrire);
  const modifierReglages = useSession((s) => s.modifierReglages);

  const [erreur, setErreur] = useState(false);
  const [saisieDepistage, setSaisieDepistage] = useState(sante.depistageVihLe ?? '');
  const [ajout, setAjout] = useState(false);
  const [saisies, setSaisies] = useState(saisiesVides);
  const [tente, setTente] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [nbAffichees, setNbAffichees] = useState(PAS_HISTORIQUE);
  const [detail, setDetail] = useState<Constante | null>(null);
  const [confirmer, setConfirmer] = useState(false);

  const modifierSante = (modifs: Partial<ProfilSante>) => {
    setErreur(false);
    void modifierReglages({ sante: { ...sante, ...modifs } }).catch(() => setErreur(true));
  };

  // Dépistage : vide = non renseigné ; sinon une date existante, pas dans le futur.
  const depistage = saisieDepistage.trim();
  const erreurDepistage =
    depistage === '' || (estDateSaisie(depistage) && comparer(depistage, jour) <= 0)
      ? null
      : estDateSaisie(depistage)
        ? t('sante.depistageFutur')
        : t('demarrage.cycle.erreurFormat', { exemple: jour });
  const enregistrerDepistage = () => {
    const valeur = depistage === '' ? null : depistage;
    if (erreurDepistage === null && valeur !== sante.depistageVihLe) modifierSante({ depistageVihLe: valeur });
  };

  const resultat = validerMesure(saisies);
  const texteErreur = (champ: ChampConstante, e: ErreurChamp | undefined): string | null => {
    if (!tente || !e) return null;
    const { min, max, decimales } = bornesConstantes[champ];
    if (e === 'format') return t(decimales === 0 ? 'sante.erreurEntier' : 'sante.erreurDecimale');
    if (e === 'bornes') return t('sante.erreurBornes', { min, max });
    if (e === 'paire') return t('sante.erreurPaire');
    return t('sante.erreurOrdre');
  };

  const enregistrerMesure = async () => {
    setTente(true);
    if (!resultat.ok) return;
    const mesure: Constante = { id: randomUUID(), date: jour, heure: heureDe(new Date()), ...resultat.valeurs };
    try {
      await ecrire((d) => d.enregistrerConstante(mesure));
      setAjout(false);
      setSaisies(saisiesVides());
      setTente(false);
      setMessage(t('sante.enregistree'));
    } catch {
      setErreur(true);
    }
  };

  const supprimerMesure = async () => {
    if (!detail) return;
    try {
      await ecrire((d) => d.supprimerConstante(detail.id));
      setDetail(null);
      setConfirmer(false);
    } catch {
      setErreur(true);
    }
  };

  const valeursDe = (c: Constante): string =>
    [
      c.systolique !== null && c.diastolique !== null ? t('sante.tension', { sys: c.systolique, dia: c.diastolique }) : null,
      c.temperature !== null ? t('sante.temperatureValeur', { valeur: libelleNombre(t, c.temperature) }) : null,
      c.saturation !== null ? t('sante.saturationValeur', { valeur: c.saturation }) : null,
    ]
      .filter(Boolean)
      .join(' · ');
  const quand = (c: Constante) => t('sante.mesureDu', { date: libelleDateLong(t, c.date), heure: formatHeure(t, c.heure) });

  const nsp = { valeur: null, libelle: t('commun.nsp') };
  const affichees = constantes.slice(0, nbAffichees);
  const libellesChamps: Record<ChampConstante, { libelle: string; aide?: string }> = {
    systolique: { libelle: t('sante.systolique'), aide: t('sante.systoliqueAide') },
    diastolique: { libelle: t('sante.diastolique'), aide: t('sante.diastoliqueAide') },
    temperature: { libelle: t('sante.temperature') },
    saturation: { libelle: t('sante.saturation') },
  };

  return (
    <Ecran testID="ecran-sante" onRetour={() => router.back()} titre={t('sante.titre')}>
      <View className="mb-4 pt-2">
        <Bandeau marge ton="info" message={t('sante.confidentialite')} />
      </View>

      <CarteReglage
        icone={iconesInterface.analyse}
        fond="bg-rose-pale"
        ton="terre"
        titre={t('sante.electrophorese')}
        aide={t('sante.electrophoreseAide')}
        testID="sante-section-electrophorese"
      >
        <Choix
          testID="electrophorese"
          libelle={t('sante.electrophorese')}
          options={[...electrophoreses.map((e) => ({ valeur: e, libelle: e })), nsp]}
          valeur={sante.electrophorese}
          onChoisir={(v) => modifierSante({ electrophorese: v })}
        />
      </CarteReglage>

      <CarteReglage icone={iconesMetier.flux} fond="bg-peche" ton="terre" titre={t('sante.groupe')} testID="sante-section-groupe">
        <Choix
          testID="groupe"
          libelle={t('sante.groupe')}
          options={[...groupesSanguins.map((g) => ({ valeur: g, libelle: g })), nsp]}
          valeur={sante.groupeSanguin}
          onChoisir={(v) => modifierSante({ groupeSanguin: v })}
        />
      </CarteReglage>

      <CarteReglage
        icone={iconesInterface.protege}
        fond="bg-lilas"
        ton="indigo"
        titre={t('sante.serologie')}
        aide={t('sante.serologieAide')}
        testID="sante-section-serologie"
      >
        <Choix
          testID="serologie"
          libelle={t('sante.serologie')}
          options={[...serologies.map((s) => ({ valeur: s, libelle: t(`sante.${s}`) })), { valeur: null, libelle: t('sante.nePasDire') }]}
          valeur={sante.serologieVih}
          onChoisir={(v) => modifierSante({ serologieVih: v })}
        />
        <Champ
          testID="champ-depistage"
          libelle={t('sante.depistage')}
          value={saisieDepistage}
          onChangeText={(v) => setSaisieDepistage(formaterSaisieDate(v))}
          onBlur={enregistrerDepistage}
          onSubmitEditing={enregistrerDepistage}
          keyboardType="number-pad"
          inputMode="numeric"
          maxLength={10}
          erreur={erreurDepistage}
          returnKeyType="done"
        />
      </CarteReglage>

      <CarteReglage
        icone={iconesInterface.constantes}
        fond="bg-rose-pale"
        ton="terre"
        titre={t('sante.constantes')}
        aide={t('sante.constantesAide')}
        testID="sante-section-constantes"
        lignes={
          <>
            <LigneListe
              testID="constante-ajouter"
              icone={iconesMetier.ajouter}
              titre={t('sante.ajouter')}
              sousTitre={t('sante.ajouterAide')}
              onPress={() => {
                setMessage(null);
                setAjout(true);
              }}
            />
            {affichees.map((c) => (
              <LigneListe
                key={c.id}
                testID={`constante-${c.id}`}
                icone={iconesInterface.historique}
                titre={quand(c)}
                sousTitre={valeursDe(c)}
                onPress={() => {
                  setConfirmer(false);
                  setDetail(c);
                }}
              />
            ))}
          </>
        }
      />
      {constantes.length === 0 ? (
        <View className="mb-4 px-ecran">
          <Bandeau ton="info" message={t('sante.aucuneMesure')} />
        </View>
      ) : null}
      {constantes.length > nbAffichees ? (
        <View className="mb-4 px-ecran">
          <Bouton
            testID="constantes-plus"
            variante="secondaire"
            libelle={t('sante.plusAnciennes')}
            onPress={() => setNbAffichees((n) => n + PAS_HISTORIQUE)}
          />
        </View>
      ) : null}
      {message ? (
        <View className="mb-4">
          <Bandeau marge ton="succes" testID="sante-message" message={message} />
        </View>
      ) : null}
      {erreur ? <Bandeau marge ton="attention" message={t('commun.erreur')} /> : null}

      <Feuille testID="feuille-constante" visible={ajout} titre={t('sante.ajouter')} onFermer={() => setAjout(false)}>
        <View className="gap-4">
          {champsConstante.map((champ) => (
            <Champ
              key={champ}
              testID={`champ-${champ}`}
              libelle={libellesChamps[champ].libelle}
              aide={libellesChamps[champ].aide}
              value={saisies[champ]}
              onChangeText={(v) => setSaisies((s) => ({ ...s, [champ]: v.replace(/[^\d.,]/g, '').slice(0, 5) }))}
              keyboardType={bornesConstantes[champ].decimales === 0 ? 'number-pad' : 'decimal-pad'}
              inputMode={bornesConstantes[champ].decimales === 0 ? 'numeric' : 'decimal'}
              maxLength={5}
              erreur={texteErreur(champ, resultat.ok ? undefined : resultat.erreurs[champ])}
            />
          ))}
          {tente && !resultat.ok && resultat.vide ? <Bandeau ton="attention" message={t('sante.erreurVide')} /> : null}
          <Bouton testID="constante-enregistrer" libelle={t('commun.enregistrer')} onPress={() => void enregistrerMesure()} />
        </View>
      </Feuille>

      <Feuille testID="feuille-detail-constante" visible={detail !== null} titre={t('sante.detail')} onFermer={() => setDetail(null)}>
        {detail ? (
          <View className="gap-4">
            <CarteListe marge={false}>
              <LigneListe icone={iconesInterface.heure} titre={quand(detail)} sousTitre={valeursDe(detail)} />
            </CarteListe>
            {confirmer ? (
              <>
                <Bandeau ton="attention" message={t('sante.supprimerTexte')} />
                <Bouton testID="constante-confirmer-suppression" libelle={t('sante.supprimerConfirmer')} onPress={() => void supprimerMesure()} />
                <Bouton variante="discret" libelle={t('commun.annuler')} onPress={() => setConfirmer(false)} />
              </>
            ) : (
              <Bouton
                testID="constante-supprimer"
                variante="discret"
                icone={iconesMetier.suppression}
                libelle={t('sante.supprimer')}
                onPress={() => setConfirmer(true)}
              />
            )}
          </View>
        ) : null}
      </Feuille>
    </Ecran>
  );
}
