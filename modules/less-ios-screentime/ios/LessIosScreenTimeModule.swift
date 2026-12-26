import Foundation
import ExpoModulesCore

#if canImport(FamilyControls)
import FamilyControls
#endif

#if canImport(ManagedSettings)
import ManagedSettings
#endif

public class LessIosScreenTimeModule: Module {
  private static let appGroupId = "group.app.less.launcher"
  private static let themeTokensKey = "less_theme_tokens"
  private static let shortcutsKey = "less_pinned_shortcuts"
  private static let shieldEnabledKey = "less_shield_enabled"

  private var sharedDefaults: UserDefaults? {
    UserDefaults(suiteName: Self.appGroupId)
  }

  public func definition() -> ModuleDefinition {
    Name("LessIosScreenTime")

    AsyncFunction("getAuthorizationStatus") { () -> String in
      self.currentAuthStatus()
    }

    AsyncFunction("requestAuthorization") { (promise: Promise) in
      #if canImport(FamilyControls)
      if #available(iOS 16.0, *) {
        Task {
          do {
            try await AuthorizationCenter.shared.requestAuthorization(for: .individual)
          } catch {
            // Fall through and report the resulting system authorization status.
          }
          promise.resolve(self.currentAuthStatus())
        }
        return
      }
      #endif
      promise.resolve("unavailable")
    }

    AsyncFunction("getShieldEnabled") { () -> Bool in
      guard let defaults = self.sharedDefaults else { return false }
      if defaults.object(forKey: Self.shieldEnabledKey) == nil {
        return true
      }
      return defaults.bool(forKey: Self.shieldEnabledKey)
    }

    AsyncFunction("setShieldEnabled") { (enabled: Bool) -> Bool in
      guard let defaults = self.sharedDefaults else { return false }
      defaults.set(enabled, forKey: Self.shieldEnabledKey)
      defaults.synchronize()

      #if canImport(ManagedSettings)
      if !enabled {
        if #available(iOS 16.0, *) {
          ManagedSettingsStore().clearAllSettings()
        }
      }
      #endif

      return true
    }

    AsyncFunction("syncThemeTokens") { (tokensJson: String) -> Bool in
      guard let defaults = self.sharedDefaults else { return false }
      defaults.set(tokensJson, forKey: Self.themeTokensKey)
      defaults.synchronize()
      return true
    }

    AsyncFunction("syncShortcuts") { (shortcutsJson: String) -> Bool in
      guard let defaults = self.sharedDefaults else { return false }
      defaults.set(shortcutsJson, forKey: Self.shortcutsKey)
      defaults.synchronize()
      return true
    }
  }

  private func currentAuthStatus() -> String {
    #if canImport(FamilyControls)
    if #available(iOS 16.0, *) {
      switch AuthorizationCenter.shared.authorizationStatus {
      case .notDetermined:
        return "notDetermined"
      case .approved:
        return "approved"
      case .denied:
        return "denied"
      @unknown default:
        return "unavailable"
      }
    }
    #endif
    return "unavailable"
  }
}
