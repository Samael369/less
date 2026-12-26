import type { ConfigContext, ExpoConfig } from "expo/config";

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: "Less",
  slug: "less",
  version: "0.1.0",
  orientation: "portrait",
  userInterfaceStyle: "dark",
  scheme: "less",
  icon: "./public/icon.png",
  android: {
    package: "app.less.launcher",
    versionCode: 1,
    adaptiveIcon: {
      foregroundImage: "./public/icon.png",
      backgroundColor: "#252421",
    },
    softwareKeyboardLayoutMode: "resize",
  },
  ios: {
    bundleIdentifier: "app.less.launcher",
    buildNumber: "1",
    supportsTablet: false,
    infoPlist: {
      LSApplicationQueriesSchemes: [
        "sms",
        "tel",
        "mobilenotes",
        "maps",
        "message",
        "calshow",
        "instagram",
        "youtube",
        "tg",
        "spotify",
        "notion",
        "shortcuts",
      ],
    },
  },
  plugins: [
    "expo-router",
    "expo-sqlite",
    "./plugins/withLauncherManifest",
    "./plugins/withIosLessConfig",
  ],
  experiments: {
    typedRoutes: true,
  },
});
