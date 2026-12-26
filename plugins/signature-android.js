const { withAppBuildGradle } = require('expo/config-plugins');

/**
 * Signature Android de publication (D90).
 *
 * android/ est généré par `npx expo prebuild` : la configuration de signature passe donc par ce plugin.
 * Les secrets ne sont jamais dans le dépôt : Gradle les lit dans ~/.gradle/gradle.properties
 * (ou dans les variables ORG_GRADLE_PROJECT_BOMWASI_UPLOAD_*).
 *   BOMWASI_UPLOAD_STORE_FILE      chemin absolu du keystore de la clé d'importation
 *   BOMWASI_UPLOAD_STORE_PASSWORD
 *   BOMWASI_UPLOAD_KEY_ALIAS
 *   BOMWASI_UPLOAD_KEY_PASSWORD
 * Sans ces propriétés, la variante release reste signée avec la clé de débogage (APK de test local).
 */
const MARQUE = 'BOMWASI_UPLOAD_STORE_FILE';

const BLOC_RELEASE = `
        if (findProperty('BOMWASI_UPLOAD_STORE_FILE')) {
            release {
                storeFile file(findProperty('BOMWASI_UPLOAD_STORE_FILE'))
                storePassword findProperty('BOMWASI_UPLOAD_STORE_PASSWORD')
                keyAlias findProperty('BOMWASI_UPLOAD_KEY_ALIAS')
                keyPassword findProperty('BOMWASI_UPLOAD_KEY_PASSWORD')
            }
        }`;

const CHOIX_SIGNATURE = "signingConfig findProperty('BOMWASI_UPLOAD_STORE_FILE') ? signingConfigs.release : signingConfigs.debug";

function ajouterSignature(gradle) {
  if (gradle.includes(MARQUE)) return gradle;
  const avecBloc = gradle.replace(/signingConfigs \{/, (debut) => debut + BLOC_RELEASE);
  const resultat = avecBloc.replace(/(\n\s*release \{\n(?:\s*\/\/.*\n)*\s*)signingConfig signingConfigs\.debug/, (_tout, debut) => debut + CHOIX_SIGNATURE);
  if (avecBloc === gradle || resultat === avecBloc) {
    throw new Error('signature-android : structure de android/app/build.gradle inattendue, signature de publication non configurée.');
  }
  return resultat;
}

function withSignatureAndroid(config) {
  return withAppBuildGradle(config, (modifie) => {
    modifie.modResults.contents = ajouterSignature(modifie.modResults.contents);
    return modifie;
  });
}

module.exports = withSignatureAndroid;
module.exports.ajouterSignature = ajouterSignature;
