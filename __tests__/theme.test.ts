import fs from 'fs';
import path from 'path';

import { jetons, nomsJetons, type Palette } from '@/ui/jetons';

const racine = path.resolve(__dirname, '..');
const css = fs.readFileSync(path.join(racine, 'global.css'), 'utf8');

function bloc(selecteur: string): Record<string, string> {
  const echappe = selecteur.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = new RegExp(`(^|\\n)${echappe}\\s*{([^}]*)}`).exec(css);
  if (!m?.[2]) throw new Error(`Bloc ${selecteur} absent`);
  const vars: Record<string, string> = {};
  for (const [, nom, valeur] of m[2].matchAll(/--([\w-]+):\s*([\d\s]+);/g)) {
    vars[nom as string] = (valeur as string).trim();
  }
  return vars;
}

function versRvb(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const canal = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * canal((n >> 16) & 255) + 0.7152 * canal((n >> 8) & 255) + 0.0722 * canal(n & 255);
}

function contraste(a: string, b: string): number {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (l1 + 0.05) / (l2 + 0.05);
}

describe('jetons de couleur', () => {
  it.each([
    [':root', jetons.clair],
    ['.dark:root', jetons.sombre],
  ] as const)('global.css %s correspond exactement à jetons.ts', (selecteur, palette: Palette) => {
    const vars = bloc(selecteur);
    expect(Object.keys(vars).sort()).toEqual([...nomsJetons].sort());
    for (const nom of nomsJetons) {
      expect([nom, vars[nom]]).toEqual([nom, versRvb(palette[nom])]);
    }
  });

  it('la configuration Tailwind expose chaque jeton et seulement eux', () => {
    const config = require('../tailwind.config.js');
    const couleurs = Object.keys(config.theme.colors).filter((c) => c !== 'transparent');
    expect(couleurs.sort()).toEqual([...nomsJetons].sort());
    for (const nom of nomsJetons) {
      expect(config.theme.colors[nom]).toBe(`rgb(var(--${nom}) / <alpha-value>)`);
    }
    // Rien sous 14 dans l'échelle typographique.
    for (const [, [taille]] of Object.entries<[string, unknown]>(config.theme.fontSize)) {
      expect(parseInt(taille, 10)).toBeGreaterThanOrEqual(14);
    }
  });

  describe.each(['clair', 'sombre'] as const)('contraste AA en thème %s', (schema) => {
    const p = jetons[schema];
    it.each([
      ['encre', 'fond'],
      ['encre', 'surface'],
      ['encre-douce', 'fond'],
      ['encre-douce', 'surface'],
      ['indigo', 'fond'],
      ['indigo', 'surface'],
      ['sur-indigo', 'indigo'],
      ['terre', 'fond'],
      ['terre', 'surface'],
      ['ocre-texte', 'fond'],
      ['ocre-texte', 'surface'],
      ['feuille', 'fond'],
      ['feuille', 'surface'],
    ] as const)('texte %s sur %s ≥ 4,5:1', (texte, fond) => {
      expect(contraste(p[texte], p[fond])).toBeGreaterThanOrEqual(4.5);
    });

    it('bordures de champ (encre-douce) ≥ 3:1 sur la surface', () => {
      expect(contraste(p['encre-douce'], p.surface)).toBeGreaterThanOrEqual(3);
    });
  });

  it('aucun code hexadécimal dans les écrans et composants (hors jetons.ts)', () => {
    const fautifs: string[] = [];
    const parcourir = (dossier: string) => {
      for (const entree of fs.readdirSync(dossier, { withFileTypes: true })) {
        const chemin = path.join(dossier, entree.name);
        if (entree.isDirectory()) parcourir(chemin);
        else if (/\.(ts|tsx)$/.test(entree.name) && !chemin.endsWith(path.join('ui', 'jetons.ts'))) {
          if (/#[0-9a-fA-F]{3,8}\b/.test(fs.readFileSync(chemin, 'utf8'))) {
            fautifs.push(path.relative(racine, chemin));
          }
        }
      }
    };
    parcourir(path.join(racine, 'app'));
    parcourir(path.join(racine, 'src'));
    expect(fautifs).toEqual([]);
  });
});
