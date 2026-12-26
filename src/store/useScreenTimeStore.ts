import { Platform } from "react-native";
import { create } from "zustand";
import type { FavoriteApp } from "@/features/launcher/types";
import {
  isNativeScreenTimeAvailable,
  screenTimeClient,
} from "@/features/screentime/screenTimeClient";
import type { ScreenTimeAuthStatus } from "@/features/screentime/types";
import type { ThemeDefinition } from "@/theme/tokens";

interface ScreenTimeState {
  authStatus: ScreenTimeAuthStatus;
  isShieldEnabled: boolean;
  isNativeAvailable: boolean;
  hydrate: () => Promise<void>;
  refreshAuthStatus: () => Promise<void>;
  requestAuthorization: () => Promise<ScreenTimeAuthStatus>;
  setShieldEnabled: (enabled: boolean) => Promise<void>;
  syncTheme: (theme: ThemeDefinition) => Promise<void>;
  syncShortcuts: (favorites: FavoriteApp[]) => Promise<void>;
}

export const useScreenTimeStore = create<ScreenTimeState>((set) => ({
  authStatus: "unavailable",
  isShieldEnabled: true,
  isNativeAvailable: isNativeScreenTimeAvailable,

  hydrate: async () => {
    if (Platform.OS !== "ios") return;
    try {
      const [authStatus, isShieldEnabled] = await Promise.all([
        screenTimeClient.getAuthorizationStatus(),
        screenTimeClient.getShieldEnabled(),
      ]);
      set({ authStatus, isShieldEnabled });
    } catch {
      set({ authStatus: "unavailable" });
    }
  },

  refreshAuthStatus: async () => {
    if (Platform.OS !== "ios") return;
    try {
      const authStatus = await screenTimeClient.getAuthorizationStatus();
      set({ authStatus });
    } catch {
      // Keep previous status on transient bridge errors
    }
  },

  requestAuthorization: async () => {
    if (Platform.OS !== "ios") return "unavailable";
    try {
      const authStatus = await screenTimeClient.requestAuthorization();
      set({ authStatus });
      return authStatus;
    } catch {
      return "unavailable";
    }
  },

  setShieldEnabled: async (enabled) => {
    set({ isShieldEnabled: enabled });
    if (Platform.OS !== "ios") return;
    try {
      await screenTimeClient.setShieldEnabled(enabled);
    } catch {
      // Non-fatal in simulator/preview contexts without native module
    }
  },

  syncTheme: async (theme) => {
    if (Platform.OS !== "ios") return;
    try {
      await screenTimeClient.syncThemeTokens(
        JSON.stringify({
          id: theme.id,
          statusBarStyle: theme.statusBarStyle,
          colors: theme.colors,
        }),
      );
    } catch {
      // Non-fatal when App Group container is unavailable
    }
  },

  syncShortcuts: async (favorites) => {
    if (Platform.OS !== "ios") return;
    try {
      await screenTimeClient.syncShortcuts(
        JSON.stringify(
          favorites.map((fav) => ({
            id: fav.packageName,
            label: fav.customLabel ?? fav.label,
            position: fav.position,
          })),
        ),
      );
    } catch {
      // Non-fatal when App Group container is unavailable
    }
  },
}));
