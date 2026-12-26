export type ScreenTimeAuthStatus =
  | "notDetermined"
  | "approved"
  | "denied"
  | "unavailable";

export interface ScreenTimeModuleContract {
  getAuthorizationStatus(): Promise<ScreenTimeAuthStatus>;
  requestAuthorization(): Promise<ScreenTimeAuthStatus>;
  getShieldEnabled(): Promise<boolean>;
  setShieldEnabled(enabled: boolean): Promise<boolean>;
  syncThemeTokens(tokensJson: string): Promise<boolean>;
  syncShortcuts(shortcutsJson: string): Promise<boolean>;
}
