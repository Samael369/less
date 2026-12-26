import { Linking, Platform } from "react-native";
import { listShortcuts } from "@/db/shortcutsRepository";
import { LessLauncherNative } from "../../../modules/less-launcher";
import type { InstalledApp, LauncherModuleContract } from "./types";

class NativeLauncherClient implements LauncherModuleContract {
  async getInstalledApps(): Promise<InstalledApp[]> {
    if (Platform.OS === "ios") {
      try {
        const shortcuts = await listShortcuts();
        return shortcuts.map((shortcut) => ({
          packageName: shortcut.id,
          label: shortcut.label,
          isSystemApp: !shortcut.isCustom,
          urlScheme: shortcut.urlScheme,
          isCustom: shortcut.isCustom,
        }));
      } catch {
        return [];
      }
    }
    if (!LessLauncherNative) return [];
    return LessLauncherNative.getInstalledApps();
  }

  async launchApp(packageName: string): Promise<boolean> {
    if (Platform.OS === "ios") {
      try {
        const shortcuts = await listShortcuts();
        const match = shortcuts.find((item) => item.id === packageName);
        if (!match) return false;
        await Linking.openURL(match.urlScheme);
        return true;
      } catch {
        return false;
      }
    }
    if (!LessLauncherNative) return false;
    return LessLauncherNative.launchApp(packageName);
  }

  async isDefaultLauncher(): Promise<boolean> {
    if (Platform.OS === "ios" || !LessLauncherNative) return false;
    return LessLauncherNative.isDefaultLauncher();
  }

  async requestDefaultLauncher(): Promise<boolean> {
    if (Platform.OS === "ios" || !LessLauncherNative) return false;
    return LessLauncherNative.requestDefaultLauncher();
  }

  async openAppInfo(packageName: string): Promise<boolean> {
    if (Platform.OS === "ios" || !LessLauncherNative) return false;
    return LessLauncherNative.openAppInfo(packageName);
  }

  async openClock(): Promise<boolean> {
    if (Platform.OS === "ios" || !LessLauncherNative) return false;
    return LessLauncherNative.openClock();
  }

  async openCalendar(): Promise<boolean> {
    if (Platform.OS === "ios") {
      try {
        await Linking.openURL("calshow://");
        return true;
      } catch {
        return false;
      }
    }
    if (!LessLauncherNative) return false;
    return LessLauncherNative.openCalendar();
  }
}

export const launcherClient: LauncherModuleContract = new NativeLauncherClient();
export const isNativeLauncherAvailable =
  Platform.OS === "ios" || LessLauncherNative !== null;
