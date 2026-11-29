// Az app.json beállításait egészíti ki a build idején.
// Androidon a térképhez Google Maps-kulcs kell: GOOGLE_MAPS_API_KEY környezeti változó
// (GitHubon: Settings → Secrets → Actions). Ha nincs, a Térkép fül listát mutat.
module.exports = ({ config }) => {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  return {
    ...config,
    android: {
      ...config.android,
      ...(key ? { config: { ...(config.android && config.android.config), googleMaps: { apiKey: key } } } : {}),
    },
    extra: { ...config.extra, hasMapsKey: !!key },
  };
};
