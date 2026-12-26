import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { libelleHeure } from '@/domain/rappels';
import { LONGUEUR_MAX_PARTENAIRE, nettoyerPartenaire } from '@/domain/rapports';
import { rappelsPonctuelsRapport } from '@/domain/urgence';
import { useSession } from '@/features/session/session';
import {
  Apparition,
  Bandeau,
  Bouton,
  CarteReglage,
  Champ,
  Ecran,
  EtatVide,
  iconesInterface,
  iconesMetier,
  libelleDateLong,
  LigneListe,
  Texte,
} from '@/ui';

/** Un rapport de l'historique (D65) : protégé ou non, partenaire modifiable, suppression en deux temps. */
export default function DetailRapport() {
  const { t } = useTranslation();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const rapport = useSession((s) => s.rapports.find((r) => r.id === id) ?? null);
  const ecrire = useSession((s) => s.ecrire);
  const [partenaire, setPartenaire] = useState(() => rapport?.partenaire ?? '');
  const [enregistre, setEnregistre] = useState(false);
  const [erreur, setErreur] = useState(false);
  const [confirmer, setConfirmer] = useState(false);

  if (!rapport) {
    return (
      <Ecran testID="ecran-detail-rapport" onRetour={() => router.back()} titre={t('historique.detailTitre')}>
        <EtatVide icone={iconesInterface.historique} titre={t('urgence.introuvableTitre')} message={t('urgence.introuvable')} />
      </Ecran>
    );
  }

  const modifie = nettoyerPartenaire(partenaire) !== rapport.partenaire;

  const enregistrerPartenaire = async () => {
    const maj = { ...rapport, partenaire: nettoyerPartenaire(partenaire) };
    try {
      // Les rappels d'un rapport non protégé sont recalculés à l'identique (même heure, même prise).
      await ecrire((d) => d.enregistrerRapport(maj, rappelsPonctuelsRapport(maj, new Date())));
      setPartenaire(maj.partenaire ?? '');
      setErreur(false);
      setEnregistre(true);
    } catch {
      setErreur(true);
    }
  };

  const supprimer = async () => {
    await ecrire((d) => d.supprimerRapport(rapport.id));
    router.back();
  };

  return (
    <Ecran
      testID="ecran-detail-rapport"
      onRetour={() => router.back()}
      surtitre={t('historique.ligne', { date: libelleDateLong(t, rapport.date), heure: libelleHeure(rapport.heure) })}
      titre={t('historique.detailTitre')}
    >
      <View className="gap-4 pt-2">
        <CarteReglage
          icone={rapport.protege ? iconesInterface.protege : iconesInterface.nonProtege}
          fond={rapport.protege ? 'bg-lilas' : 'bg-peche'}
          ton={rapport.protege ? 'indigo' : 'terre'}
          titre={t(rapport.protege ? 'historique.protege' : 'historique.nonProtege')}
          aide={t(rapport.protege ? 'historique.protegeAide' : 'historique.nonProtegeAide')}
          testID="carte-statut-rapport"
          lignes={
            rapport.protege ? undefined : (
              <LigneListe
                testID="detail-voir-suivi"
                icone={iconesMetier.urgence}
                titre={t('historique.voirSuivi')}
                onPress={() => router.push({ pathname: '/urgence/[id]', params: { id: rapport.id } })}
              />
            )
          }
        />

        <CarteReglage
          icone={iconesInterface.partenaire}
          fond="bg-rose-pale"
          ton="indigo"
          titre={t('rapport.partenaireTitre')}
          aide={t('rapport.partenaireAide')}
          testID="carte-partenaire"
        >
          <View className="gap-3">
            <Champ
              testID="detail-partenaire"
              libelle={t('rapport.partenaire')}
              value={partenaire}
              onChangeText={(v) => {
                setPartenaire(v);
                setEnregistre(false);
              }}
              maxLength={LONGUEUR_MAX_PARTENAIRE}
              autoCapitalize="words"
              autoCorrect={false}
              autoComplete="off"
              importantForAutofill="no"
              returnKeyType="done"
            />
            {erreur ? <Bandeau ton="attention" message={t('commun.erreur')} /> : null}
            <Bouton
              testID="detail-enregistrer-partenaire"
              variante="secondaire"
              libelle={t('commun.enregistrer')}
              desactive={!modifie}
              onPress={() => void enregistrerPartenaire()}
            />
            {enregistre ? (
              <Apparition>
                <View accessibilityLiveRegion="polite">
                  <Texte variante="petit" ton="encre-douce" className="text-center" testID="detail-partenaire-enregistre">
                    {t('historique.partenaireEnregistre')}
                  </Texte>
                </View>
              </Apparition>
            ) : null}
          </View>
        </CarteReglage>

        <View className="gap-3 px-ecran pt-2">
          {confirmer ? (
            <>
              <Bandeau ton="attention" message={t('historique.supprimerTexte')} />
              <Bouton testID="detail-confirmer-suppression" libelle={t('urgence.supprimerConfirmer')} onPress={() => void supprimer()} />
              <Bouton variante="discret" libelle={t('commun.annuler')} onPress={() => setConfirmer(false)} />
            </>
          ) : (
            <Bouton
              testID="detail-supprimer"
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
