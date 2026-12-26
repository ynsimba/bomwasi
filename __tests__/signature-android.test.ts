import appJson from '../app.json';

const { ajouterSignature } = require('../plugins/signature-android');

// Extrait du modèle android/app/build.gradle généré par `npx expo prebuild` (SDK 58).
const GRADLE = `    signingConfigs {
        debug {
            storeFile file('debug.keystore')
            storePassword 'android'
            keyAlias 'androiddebugkey'
            keyPassword 'android'
        }
    }
    buildTypes {
        debug {
            signingConfig signingConfigs.debug
        }
        release {
            // Caution! In production, you need to generate your own keystore file.
            // see https://reactnative.dev/docs/signed-apk-android.
            signingConfig signingConfigs.debug
            minifyEnabled enableMinifyInReleaseBuilds
        }
    }
`;

describe('signature Android de publication (D90)', () => {
  it('est déclarée dans les plugins de app.json', () => {
    expect(appJson.expo.plugins).toContain('./plugins/signature-android.js');
  });

  it('ajoute une configuration release lue dans les propriétés Gradle, sans aucun secret', () => {
    const resultat: string = ajouterSignature(GRADLE);
    expect(resultat).toContain("storeFile file(findProperty('BOMWASI_UPLOAD_STORE_FILE'))");
    expect(resultat).toContain("storePassword findProperty('BOMWASI_UPLOAD_STORE_PASSWORD')");
    expect(resultat).toContain("keyAlias findProperty('BOMWASI_UPLOAD_KEY_ALIAS')");
    expect(resultat).toContain("keyPassword findProperty('BOMWASI_UPLOAD_KEY_PASSWORD')");
  });

  it('signe la variante release avec la clé d’importation si elle est configurée, la variante debug ne change pas', () => {
    const resultat: string = ajouterSignature(GRADLE);
    expect(resultat).toContain("signingConfig findProperty('BOMWASI_UPLOAD_STORE_FILE') ? signingConfigs.release : signingConfigs.debug");
    expect(resultat).toMatch(/debug \{\n\s*signingConfig signingConfigs\.debug\n\s*\}/);
    expect(resultat.match(/signingConfig signingConfigs\.debug\n/g)).toHaveLength(1);
  });

  it('ne modifie pas deux fois le même fichier', () => {
    const une = ajouterSignature(GRADLE);
    expect(ajouterSignature(une)).toBe(une);
  });

  it('échoue clairement si la structure du fichier a changé', () => {
    expect(() => ajouterSignature('android {}')).toThrow(/structure de android\/app\/build.gradle inattendue/);
  });
});
