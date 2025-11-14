import Constants from "expo-constants";

const expoConfig = Constants?.expoConfig ?? {};
const extra = expoConfig.extra ?? {};

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ?? extra.apiUrl ?? "https://express-nasan-si-teacher.onrender.com/api";

export const SOCKET_BASE_URL =
  process.env.EXPO_PUBLIC_SOCKET_URL ?? extra.socketUrl ?? "https://express-nasan-si-teacher.onrender.com";


