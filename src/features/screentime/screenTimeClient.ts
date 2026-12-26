import { Platform } from "react-native";
import { LessIosScreenTimeNative } from "../../../modules/less-ios-screentime";
import type { ScreenTimeAuthStatus, ScreenTimeModuleContract } from "./types";

class NativeScreenTimeClient implements ScreenTimeModuleContract {
  async getAuthorizationStatus(): Promise<ScreenTimeAuthStatus> {
    if (Platform.OS !== "ios" || !LessIosScreenTimeNative) return "unavailable";
    return LessIosScreenTimeNative.getAuthorizationStatus();
  }

  async requestAuthorization(): Promise<ScreenTimeAuthStatus> {
    if (Platform.OS !== "ios" || !LessIosScreenTimeNative) return "unavailable";
    return LessIosScreenTimeNative.requestAuthorization();
  }

  async getShieldEnabled(): Promise<boolean> {
    if (Platform.OS !== "ios" || !LessIosScreenTimeNative) return false;
    return LessIosScreenTimeNative.getShieldEnabled();
  }

  async setShieldEnabled(enabled: boolean): Promise<boolean> {
    if (Platform.OS !== "ios" || !LessIosScreenTimeNative) return false;
    return LessIosScreenTimeNative.setShieldEnabled(enabled);
  }

  async syncThemeTokens(tokensJson: string): Promise<boolean> {
    if (Platform.OS !== "ios" || !LessIosScreenTimeNative) return false;
    return LessIosScreenTimeNative.syncThemeTokens(tokensJson);
  }

  async syncShortcuts(shortcutsJson: string): Promise<boolean> {
    if (Platform.OS !== "ios" || !LessIosScreenTimeNative) return false;
    return LessIosScreenTimeNative.syncShortcuts(shortcutsJson);
  }
}

export const screenTimeClient: ScreenTimeModuleContract = new NativeScreenTimeClient();
export const isNativeScreenTimeAvailable =
  Platform.OS === "ios" && LessIosScreenTimeNative !== null;
