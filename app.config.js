import "dotenv/config";

const API_URL =
  process.env.EXPO_PUBLIC_API_URL ??
  "https://express-nasan-si-teacher.onrender.com/api";
const SOCKET_URL =
  process.env.EXPO_PUBLIC_SOCKET_URL ??
  "https://express-nasan-si-teacher.onrender.com";

export default ({ config }) => ({
  expo: {
    owner: "alreriabiceps",
    name: "nasan-si-sir",
    slug: "nasan-si-sir",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/logo/LOGO.png",
    scheme: "nasansiteacherapp",
    userInterfaceStyle: "automatic",
    newArchEnabled: true,
    ios: {
      supportsTablet: true,
      icon: "./assets/logo/LOGO.png",
      infoPlist: {
        NSLocationWhenInUseUsageDescription:
          "This app uses location to show teacher locations on the map.",
        NSLocationAlwaysAndWhenInUseUsageDescription:
          "This app uses location to show teacher locations on the map.",
      },
    },
    android: {
      adaptiveIcon: {
        backgroundColor: "#E6F4FE",
        foregroundImage: "./assets/logo/LOGO.png",
        backgroundImage: "./assets/logo/LOGO.png",
        monochromeImage: "./assets/logo/LOGO.png",
      },
      package: "com.alreriabiceps.nasansisir",
      edgeToEdgeEnabled: true,
      predictiveBackGestureEnabled: false,
      permissions: [
        "ACCESS_FINE_LOCATION",
        "ACCESS_COARSE_LOCATION",
        "FOREGROUND_SERVICE",
        "WAKE_LOCK",
      ],
      androidNavigationBar: {
        visible: false,
      },
      androidStatusBar: {
        style: "dark",
        backgroundColor: "#000000",
      },
    },
    web: {
      output: "static",
      favicon: "./assets/logo/LOGO.png",
    },
    plugins: [
      "expo-router",
      [
        "expo-splash-screen",
        {
          image: "./assets/logo/LOGO.png",
          imageWidth: 200,
          resizeMode: "contain",
          backgroundColor: "#ffffff",
          dark: {
            backgroundColor: "#000000",
          },
        },
      ],
      [
        "expo-location",
        {
          locationAlwaysAndWhenInUsePermission:
            "Allow $(PRODUCT_NAME) to use your location to show teacher locations on the map.",
        },
      ],
      [
        "expo-notifications",
        {
          icon: "./assets/logo/LOGO.png",
          color: "#2f80ed",
          sounds: [],
        },
      ],
    ],
    experiments: {
      typedRoutes: true,
      reactCompiler: true,
    },
    extra: {
      apiUrl: API_URL,
      socketUrl: SOCKET_URL,
      eas: {
        projectId:
          process.env.EXPO_PUBLIC_EAS_PROJECT_ID ??
          "04124d69-aea8-4563-8380-f76d4cd5ace3",
      },
    },
  },
});
