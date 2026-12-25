import { useState, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import Constants from 'expo-constants';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';

import { type DateCivile } from '@/domain/dates';
import { langues } from '@/i18n';
import {
  Bandeau,
  Bouton,
  Champ,
  ClavierPin,
  EtatVide,
  Feuille,
  Icone,
  iconesMetier,
  libelleDateLong,
  LigneListe,
  nomsJetons,
  Puce,
  SelecteurDate,
  Texte,
  usePreferences,
  type ChoixTheme,
  type NomIconeMetier,
  type NomJeton,
} from '@/ui';

const choixThemes: readonly ChoixTheme[] = ['systeme', 'clair', 'sombre'];
const humeurs = ['calme', 'fatiguee', 'energique'] as const;
type Humeur = (typeof humeurs)[number];

const schemaSurnom = z.string().max(20);

/** Classes littérales pour que Tailwind les génère. */
const pastilles: Record<NomJeton, string> = {
  fond: 'bg-fond',
  surface: 'bg-surface',
  encre: 'bg-encre',
  'encre-douce': 'bg-encre-douce',
  indigo: 'bg-indigo',
  'sur-indigo': 'bg-sur-indigo',
  terre: 'bg-terre',
  ocre: 'bg-ocre',
  'ocre-texte': 'bg-ocre-texte',
  feuille: 'bg-feuille',
  voile: 'bg-voile',
};

function Section({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <View className="gap-4 pt-10">
      <View className="px-5">
        <Texte variante="titre-2">{titre}</Texte>
      </View>
      {children}
    </View>
  );
}

export default function Demo() {
  const { t } = useTranslation();
  const { theme, langue, choisirTheme, choisirLangue } = usePreferences();

  const [date, setDate] = useState<DateCivile | null>(null);
  const [feuilleDate, setFeuilleDate] = useState(false);
  const [feuillePin, setFeuillePin] = useState(false);
  const [pinReussi, setPinReussi] = useState(false);
  const [chargement, setChargement] = useState(false);
  const [bandeaux, setBandeaux] = useState(true);
  const [surnom, setSurnom] = useState('');
  const [humeur, setHumeur] = useState<ReadonlySet<Humeur>>(new Set());

  const erreurSurnom = schemaSurnom.safeParse(surnom).success ? null : t('demo.champ.tropLong');

  const basculerHumeur = (h: Humeur) => {
    setHumeur((actuel) => {
      const suite = new Set(actuel);
      if (suite.has(h)) suite.delete(h);
      else suite.add(h);
      return suite;
    });
  };

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-fond">
      <ScrollView contentContainerClassName="pb-16">
        <View className="gap-2 px-5 pt-6">
          <Texte variante="titre-1">{t('demo.titre')}</Texte>
          <Texte variante="corps" ton="encre-douce">
            {t('demo.sousTitre')}
          </Texte>
        </View>

        <Section titre={t('demo.sections.preferences')}>
          <View className="gap-3 px-5">
            <Texte variante="etiquette">{t('theme.libelle')}</Texte>
            <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-2">
              {choixThemes.map((c) => (
                <Puce
                  key={c}
                  mode="radio"
                  libelle={t(`theme.${c}`)}
                  selectionnee={theme === c}
                  onPress={() => choisirTheme(c)}
                />
              ))}
            </View>
            <Texte variante="etiquette">{t('langue.libelle')}</Texte>
            <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-2">
              {langues.map((l) => (
                <Puce
                  key={l}
                  mode="radio"
                  libelle={t(`langue.${l}`)}
                  selectionnee={langue === l}
                  onPress={() => choisirLangue(l)}
                />
              ))}
            </View>
          </View>
        </Section>

        <Section titre={t('demo.sections.typographie')}>
          <View className="gap-3 px-5">
            <Texte variante="titre-1">{t('demo.typo.titre1')}</Texte>
            <Texte variante="titre-2">{t('demo.typo.titre2')}</Texte>
            <Texte variante="titre-3">{t('demo.typo.titre3')}</Texte>
            <Texte variante="corps">{t('demo.typo.corps')}</Texte>
            <Texte variante="etiquette">{t('demo.typo.etiquette')}</Texte>
            <Texte variante="petit" ton="encre-douce">
              {t('demo.typo.petit')}
            </Texte>
          </View>
          <View className="gap-2 border-y border-encre-douce/30 bg-surface px-5 py-4">
            <Texte variante="etiquette" ton="encre-douce">
              {t('demo.typo.lingalaTitre')}
            </Texte>
            <Texte variante="titre-2" langue="ln">
              {t('demo.typo.lingalaEchantillon')}
            </Texte>
            <Texte variante="corps" langue="ln">
              {t('demo.typo.lingalaEchantillon')}
            </Texte>
          </View>
        </Section>

        <Section titre={t('demo.sections.couleurs')}>
          <View className="flex-row flex-wrap gap-4 px-5">
            {nomsJetons.map((nom) => (
              <View key={nom} className="w-20 items-center gap-1" accessible accessibilityLabel={t(`couleurs.${nom}`)}>
                <View className={`h-12 w-12 rounded-bouton border border-encre-douce/40 ${pastilles[nom]}`} />
                <Texte variante="petit" className="text-center">
                  {t(`couleurs.${nom}`)}
                </Texte>
              </View>
            ))}
          </View>
        </Section>

        <Section titre={t('demo.sections.boutons')}>
          <View className="gap-3 px-5">
            <Bouton
              libelle={t('demo.boutons.date')}
              icone={iconesMetier.calendrier}
              chargement={chargement}
              onPress={() => setFeuilleDate(true)}
            />
            <Bouton
              variante="secondaire"
              libelle={t('demo.boutons.pin')}
              icone={iconesMetier.verrou}
              onPress={() => setFeuillePin(true)}
            />
            <Bouton
              variante="discret"
              libelle={bandeaux ? t('demo.boutons.masquerBandeaux') : t('demo.boutons.afficherBandeaux')}
              icone={iconesMetier.masquer}
              onPress={() => setBandeaux((v) => !v)}
            />
            <View className="flex-row">
              <Puce
                libelle={t('demo.boutons.chargement')}
                selectionnee={chargement}
                onPress={() => setChargement((v) => !v)}
              />
            </View>
          </View>
        </Section>

        <Section titre={t('demo.sections.champs')}>
          <View className="gap-4 px-5">
            <Champ
              libelle={t('demo.champ.libelle')}
              aide={t('demo.champ.aide')}
              placeholder={t('demo.champ.placeholder')}
              value={surnom}
              onChangeText={setSurnom}
              erreur={erreurSurnom}
              autoCorrect={false}
              autoComplete="off"
            />
            <Texte variante="etiquette">{t('demo.puces.titre')}</Texte>
            <View className="flex-row flex-wrap gap-2">
              {humeurs.map((h) => (
                <Puce
                  key={h}
                  libelle={t(`demo.puces.${h}`)}
                  selectionnee={humeur.has(h)}
                  onPress={() => basculerHumeur(h)}
                />
              ))}
            </View>
          </View>
        </Section>

        <Section titre={t('demo.sections.listes')}>
          <View className="border-t border-encre-douce/30">
            <LigneListe
              icone={iconesMetier.calendrier}
              titre={t('demo.liste.date')}
              valeur={date ? libelleDateLong(t, date) : t('commun.aucune')}
              onPress={() => setFeuilleDate(true)}
            />
            <LigneListe
              icone={iconesMetier.verrou}
              titre={t('demo.liste.pin')}
              valeur={pinReussi ? t('demo.liste.pinReussi') : t('demo.liste.pinAttente')}
              onPress={() => setFeuillePin(true)}
            />
            <LigneListe
              icone={iconesMetier.comprendre}
              titre={t('demo.liste.version')}
              valeur={Constants.expoConfig?.version ?? ''}
            />
          </View>
        </Section>

        {bandeaux ? (
          <Section titre={t('demo.sections.bandeaux')}>
            <View className="gap-3">
              <Bandeau ton="info" message={t('demo.bandeaux.info')} />
              {pinReussi ? <Bandeau ton="succes" message={t('demo.bandeaux.succes')} /> : null}
              <Bandeau ton="attention" message={t('demo.bandeaux.attention')} />
              <Bandeau ton="non-valide" message={t('contenu.nonValideDetail')} />
            </View>
          </Section>
        ) : null}

        <Section titre={t('demo.sections.etatVide')}>
          <EtatVide
            icone={iconesMetier.calendrier}
            titre={t('demo.etatVide.titre')}
            message={t('demo.etatVide.message')}
            action={{ libelle: t('demo.etatVide.action'), onPress: () => setFeuilleDate(true) }}
          />
        </Section>

        <Section titre={t('demo.sections.icones')}>
          <View className="flex-row flex-wrap gap-4 px-5">
            {(Object.keys(iconesMetier) as NomIconeMetier[]).map((nom) => (
              <View key={nom} className="w-28 items-center gap-1" accessible accessibilityLabel={t(`icones.${nom}`)}>
                <Icone icone={iconesMetier[nom]} ton="indigo" />
                <Texte variante="petit" className="text-center">
                  {t(`icones.${nom}`)}
                </Texte>
              </View>
            ))}
          </View>
        </Section>
      </ScrollView>

      <Feuille visible={feuilleDate} titre={t('demo.feuilleDate.titre')} onFermer={() => setFeuilleDate(false)}>
        <SelecteurDate valeur={date} onChange={setDate} />
        <Bouton libelle={t('commun.valider')} onPress={() => setFeuilleDate(false)} />
      </Feuille>

      <Feuille visible={feuillePin} titre={t('demo.feuillePin.titre')} onFermer={() => setFeuillePin(false)}>
        <Texte variante="corps" ton="encre-douce">
          {t('demo.feuillePin.explication')}
        </Texte>
        <ClavierPin
          onComplet={() => {
            setPinReussi(true);
            setBandeaux(true);
            setFeuillePin(false);
          }}
        />
      </Feuille>
    </SafeAreaView>
  );
}
