import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { CarteListe, CarteVedette, Ecran, Icone, iconesInterface, iconesMetier, LigneListe, Logo, Texte, type LucideIcon } from '@/ui';

function Assurance({ icone, texte }: { icone: LucideIcon; texte: string }) {
  return (
    <View className="flex-row items-center gap-3">
      <View className="h-10 w-10 items-center justify-center rounded-full bg-lilas">
        <Icone icone={icone} taille={22} ton="encre" />
      </View>
      <View className="flex-1">
        <Texte variante="petit" ton="encre-douce">
          {texte}
        </Texte>
      </View>
    </View>
  );
}

/** « Ton compte » suivi du logo à la place du mot Bomwasi ; l'ordre des mots dépend de la langue (D81). */
const SEPARATEUR = '\u2063';

function TitreAvecLogo({ modele }: { modele: string }) {
  const [avant = '', apres = ''] = modele.split(SEPARATEUR).map((s) => s.trim());
  return (
    <View className="flex-row flex-wrap items-center gap-x-2 gap-y-1">
      {avant ? (
        <Texte variante="titre-1" accessibilityRole="text">
          {avant}
        </Texte>
      ) : null}
      <Logo hauteurTexte={30} masque testID="compte-logo" />
      {apres ? (
        <Texte variante="titre-1" accessibilityRole="text">
          {apres}
        </Texte>
      ) : null}
    </View>
  );
}

/** Créer un compte local ou se connecter, avant les questions de démarrage (D74). */
export default function Compte() {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <Ecran
      testID="ecran-compte"
      onRetour={() => router.back()}
      surtitre={t('app.nom')}
      titre={t('demarrage.compte.titre')}
      titreVisuel={<TitreAvecLogo modele={t('demarrage.compte.titreLogo', { logo: SEPARATEUR })} />}
      intro={t('demarrage.compte.intro')}
    >
      <View className="h-2" />
      <CarteVedette
        testID="compte-creer"
        titre={t('demarrage.compte.creer')}
        texte={t('demarrage.compte.creerTexte')}
        arrets={[{ couleur: 'rose', opacite: 0.75 }, { couleur: 'peche' }]}
        icone={iconesInterface.suivant}
        onPress={() => router.push('/creer-compte')}
      />
      <View className="h-4" />
      <CarteListe>
        <LigneListe
          testID="compte-connexion"
          icone={iconesMetier.verrou}
          titre={t('demarrage.compte.existant')}
          sousTitre={t('demarrage.compte.existantTexte')}
          onPress={() => router.push('/connexion')}
        />
      </CarteListe>
      <View className="gap-4 px-ecran pt-6">
        <Assurance icone={iconesInterface.themeTelephone} texte={t('demarrage.compte.horsLigne')} />
        <Assurance icone={iconesMetier.masquer} texte={t('demarrage.compte.rienEnvoye')} />
        <Assurance icone={iconesMetier.verrou} texte={t('demarrage.compte.code')} />
      </View>
    </Ecran>
  );
}
