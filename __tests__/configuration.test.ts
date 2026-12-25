import path from 'path';

import { iconesInterface, iconesMetier } from '@/ui/icons';

const racine = path.resolve(__dirname, '..');

describe('icônes', () => {
  it.each(Object.entries({ ...iconesMetier, ...iconesInterface }))(
    "l'icône %s existe dans la version installée de lucide-react-native",
    (_nom, icone) => {
      expect(icone).toBeDefined();
      expect(['function', 'object']).toContain(typeof icone);
    },
  );

  it('les correspondances métier de la SPEC sont respectées', () => {
    const lucide = require('lucide-react-native');
    expect(iconesMetier.flux).toBe(lucide.Droplet);
    expect(iconesMetier.calendrier).toBe(lucide.CalendarDays);
    expect(iconesMetier.ajouter).toBe(lucide.Plus);
    expect(iconesMetier.contraception).toBe(lucide.Pill);
    expect(iconesMetier.urgence).toBe(lucide.Timer);
    expect(iconesMetier.comprendre).toBe(lucide.BookOpen);
    expect(iconesMetier.moi).toBe(lucide.UserRound);
    expect(iconesMetier.verrou).toBe(lucide.Lock);
    expect(iconesMetier.masquer).toBe(lucide.EyeOff);
    expect(iconesMetier.rappel).toBe(lucide.Bell);
    expect(iconesMetier.export).toBe(lucide.Download);
    expect(iconesMetier.suppression).toBe(lucide.Trash2);
    expect(iconesMetier.soin).toBe(lucide.HeartHandshake);
  });
});

describe('configuration Babel', () => {
  it('déclare le plugin Worklets une seule fois', () => {
    const babel = require('@babel/core');
    const options = babel.loadOptions({
      filename: path.join(racine, 'app/_layout.tsx'),
      cwd: racine,
      root: racine,
      caller: { name: 'metro', bundler: 'metro', platform: 'android' },
    });
    const cles: string[] = options.plugins.map((p: { key: string }) => p.key);
    expect(cles.filter((c) => /worklets|reanimated/i.test(c))).toHaveLength(1);
  });
});

describe('app.json', () => {
  const { expo } = require('../app.json');

  it('identifiants et protections Android', () => {
    expect(expo.android.package).toBe('cd.bomwasi.app');
    expect(expo.ios.bundleIdentifier).toBe('cd.bomwasi.app');
    expect(expo.android.allowBackup).toBe(false);
    expect(expo.userInterfaceStyle).toBe('automatic');
  });

  it('SQLCipher est activé', () => {
    const sqlite = expo.plugins.find((p: unknown) => Array.isArray(p) && p[0] === 'expo-sqlite');
    expect(sqlite?.[1]).toEqual({ useSQLCipher: true });
  });
});
