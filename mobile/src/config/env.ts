const platformApiUrl =
  process.env.EXPO_OS === "android"
    ? process.env.EXPO_PUBLIC_API_URL_ANDROID
    : process.env.EXPO_PUBLIC_API_URL_IOS;

export const apiUrl =
  process.env.EXPO_PUBLIC_API_URL?.trim() || platformApiUrl?.trim();
export const livekitUrl = process.env.EXPO_PUBLIC_LIVEKIT_URL?.trim();
