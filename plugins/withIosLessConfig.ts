import { withEntitlementsPlist, type ConfigPlugin } from "@expo/config-plugins";

const APP_GROUP_ID = "group.app.less.launcher";

/**
 * Adds the shared App Group entitlement used by iOS extensions
 * (WidgetKit, DeviceActivityReport, ShieldConfiguration).
 *
 * Family Controls is gated behind LESS_ENABLE_FAMILY_CONTROLS=1 so early
 * TestFlight builds can sign cleanly while awaiting Apple's entitlement approval.
 */
const withIosLessConfig: ConfigPlugin = (config) => {
  return withEntitlementsPlist(config, (mod) => {
    const existingGroups = Array.isArray(
      mod.modResults["com.apple.security.application-groups"],
    )
      ? (mod.modResults["com.apple.security.application-groups"] as string[])
      : [];

    if (!existingGroups.includes(APP_GROUP_ID)) {
      mod.modResults["com.apple.security.application-groups"] = [
        ...existingGroups,
        APP_GROUP_ID,
      ];
    }

    if (process.env.LESS_ENABLE_FAMILY_CONTROLS === "1") {
      mod.modResults["com.apple.developer.family-controls"] = true;
    }

    return mod;
  });
};

export default withIosLessConfig;
