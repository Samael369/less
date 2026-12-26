import { requireOptionalNativeModule } from "expo-modules-core";

export type NativeScreenTimeAuthStatus =
  | "notDetermined"
  | "approved"
  | "denied"
  | "unavailable";

interface LessIosScreenTimeNativeModule {
  getAuthorizationStatus(): Promise<NativeScreenTimeAuthStatus>;
  requestAuthorization(): Promise<NativeScreenTimeAuthStatus>;
  getShieldEnabled(): Promise<boolean>;
  setShieldEnabled(enabled: boolean): Promise<boolean>;
  syncThemeTokens(tokensJson: string): Promise<boolean>;
  syncShortcuts(shortcutsJson: string): Promise<boolean>;
}

export const LessIosScreenTimeNative =
  requireOptionalNativeModule<LessIosScreenTimeNativeModule>("LessIosScreenTime");
