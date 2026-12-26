# iOS & TestFlight Setup Guide

Less's iOS build keeps the exact same 4 monochrome/calm themes, typography scale, and local-first SQLite architecture while adapting Android-only APIs (`ROLE_HOME`, `QUERY_ALL_PACKAGES`, `UsageStatsManager`) to Apple's supported frameworks.

## 1. TestFlight Build (Works from Windows, Linux, or macOS via EAS)

The repo includes [eas.json](./eas.json) with `development`, `preview`, and `testflight` profiles.

```bash
# 1. Authenticate with Expo and Apple Developer account
npx eas-cli login

# 2. Build the TestFlight IPA in the cloud
npx eas-cli build --platform ios --profile testflight

# 3. Upload to App Store Connect / TestFlight
npx eas-cli submit --platform ios --profile testflight
```

> **Note:** Initial TestFlight builds intentionally omit the `com.apple.developer.family-controls` entitlement so code signing succeeds immediately before Apple approves your request.

## 2. Enabling Family Controls (Screen Time API)

1. Request the **Family Controls (Distribution)** entitlement from Apple Developer Portal for bundle ID `app.less.launcher`.
2. Once approved, enable the capability on the App ID and set the build-time environment variable:

   ```bash
   LESS_ENABLE_FAMILY_CONTROLS=1 npx eas-cli build --platform ios --profile testflight
   ```

   [plugins/withIosLessConfig.ts](./plugins/withIosLessConfig.ts) automatically injects `com.apple.developer.family-controls: true` alongside App Group `group.app.less.launcher`.

## 3. Shared App Group Storage Contract

[modules/less-ios-screentime](./modules/less-ios-screentime) syncs client state into `UserDefaults(suiteName: "group.app.less.launcher")` so future SwiftUI extensions can stay styled and synchronized without any backend:

| Key | Format | Purpose |
|---|---|---|
| `less_theme_tokens` | JSON (`{ id, statusBarStyle, colors }`) | Active palette from `src/theme/tokens.ts` |
| `less_pinned_shortcuts` | JSON (`[{ id, label, position }]`) | Pinned Home shortcuts in display order |
| `less_shield_enabled` | `Bool` | Global ManagedSettings shield toggle |

## 4. Next SwiftUI Extension Targets (Xcode / macOS)

To complete full OS parity on iOS, add these app extension targets sharing `group.app.less.launcher`:

1. **WidgetKit Extension (`LessWidget`):** Large Home Screen widget rendering clock, Gregorian/Jalali dates, and `less_pinned_shortcuts` using `less_theme_tokens`.
2. **DeviceActivityReport Extension (`LessUsageReport`):** Sandboxed SwiftUI view rendering 24h / 7d / 30d totals and bar charts on the Usage screen (Apple does not expose raw per-app usage totals to JS).
3. **ShieldConfiguration Extension (`LessShieldConfig`):** Customizes the system block screen presented when opening a shielded app/category/website, styled with `less_theme_tokens`.
4. **DeviceActivityMonitor Extension (`LessActivityMonitor`):** Applies `ManagedSettingsStore` shields when daily schedules or `FamilyActivityPicker` thresholds are reached.
