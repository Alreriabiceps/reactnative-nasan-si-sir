import { Platform } from "react-native";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

const getProjectId = () => {
  const extra = Constants?.expoConfig?.extra ?? {};
  const eas = extra.eas ?? {};
  return (
    process.env.EXPO_PUBLIC_EAS_PROJECT_ID ??
    eas.projectId ??
    Constants?.expoConfig?.extra?.easProjectId ??
    null
  );
};

export const registerForPushNotificationsAsync = async () => {
  if (!Device.isDevice) {
    console.warn("Push notifications require a physical device.");
    return null;
  }

  const settings = await Notifications.getPermissionsAsync();
  let finalStatus = settings.status;

  if (settings.status !== "granted") {
    const request = await Notifications.requestPermissionsAsync();
    finalStatus = request.status;
  }

  if (finalStatus !== "granted") {
    console.warn("Push notification permission not granted.");
    return null;
  }

  const projectId = getProjectId();

  try {
    const tokenResponse = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined
    );
    return tokenResponse.data;
  } catch (error) {
    console.error("Error fetching Expo push token:", error);
    return null;
  }
};

export const configureAndroidNotifications = () => {
  if (Platform.OS !== "android") {
    return;
  }

  Notifications.setNotificationChannelAsync("default", {
    name: "default",
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 600, 150, 600, 150, 600, 150, 600],
    lightColor: "#2f80ed",
  }).catch((error) =>
    console.error("Failed to set Android notification channel:", error)
  );
};


