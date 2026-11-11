// Permite que el APK hable con la API por http (la API corre en la compu de la red local).
// Sin esto, Android bloquea las peticiones http en las versiones de release.
const { withAndroidManifest } = require('expo/config-plugins');

module.exports = function permitirHttp(config) {
  return withAndroidManifest(config, (cfg) => {
    const app = cfg.modResults.manifest.application?.[0];
    if (app) app.$['android:usesCleartextTraffic'] = 'true';
    return cfg;
  });
};
