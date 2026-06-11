import type { CapacitorConfig } from "@capacitor/cli";

/**
 * FieldCall Capture — native iOS shell.
 *
 * Set NEXT_PUBLIC_APP_URL to your deployed Next.js origin (or ngrok URL for dev).
 * Run: npm run build && npm run cap:sync && npm run cap:ios
 */
const serverUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

const config: CapacitorConfig = {
  appId: "com.fieldcall.capture",
  appName: "FieldCall Capture",
  webDir: "public",
  server: {
    url: serverUrl,
    cleartext: serverUrl.startsWith("http://"),
    androidScheme: "https",
  },
  ios: {
    contentInset: "automatic",
    backgroundColor: "#0a0a0b",
  },
  plugins: {
    BackgroundGeolocation: {
      notificationTitle: "FieldCall Capture",
      notificationText: "Tracking location for on-site verification",
    },
  },
};

export default config;
