/** True when running inside the Capacitor native shell (iOS/Android). */
export async function isCapacitorNative(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  try {
    const { Capacitor } = await import("@capacitor/core");
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function getCapacitorServerUrl(): string | null {
  return process.env.NEXT_PUBLIC_APP_URL ?? null;
}
