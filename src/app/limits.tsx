import { Link } from "expo-router";
import { memo, useCallback, useEffect, useMemo, useState } from "react";
import {
  AppState,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import type { InstalledApp } from "@/features/launcher/types";
import {
  formatMinutes,
  getRemainingInfo,
} from "@/features/usage/formatDuration";
import { useLauncherStore } from "@/store/useLauncherStore";
import { useRestrictionsStore } from "@/store/useRestrictionsStore";
import { useScreenTimeStore } from "@/store/useScreenTimeStore";
import { useUsageStore } from "@/store/useUsageStore";
import { spacing, typography, type ThemePalette } from "@/theme/tokens";
import { useTheme } from "@/theme/useTheme";

const IS_IOS = Platform.OS === "ios";
const ROW_HEIGHT = 52;

const PRESET_MINUTES: { label: string; value: number | null }[] = [
  { label: "Unlimited", value: null },
  { label: "15m", value: 15 },
  { label: "30m", value: 30 },
  { label: "45m", value: 45 },
  { label: "1h", value: 60 },
  { label: "1h 30m", value: 90 },
  { label: "2h", value: 120 },
  { label: "3h", value: 180 },
  { label: "4h", value: 240 },
];

interface LimitRowProps {
  item: InstalledApp;
  remainingText: string;
  isLimited: boolean;
  isExhausted: boolean;
  colors: ThemePalette;
  onPress: (app: InstalledApp) => void;
}

const LimitRow = memo(function LimitRow({
  item,
  remainingText,
  isLimited,
  isExhausted,
  colors,
  onPress,
}: LimitRowProps) {
  return (
    <Pressable
      style={[styles.row, { borderBottomColor: colors.border }]}
      onPress={() => onPress(item)}
      accessibilityRole="button"
      accessibilityLabel={`${item.label}, ${remainingText}`}
    >
      <Text
        style={[styles.appName, { color: colors.textPrimary }]}
        numberOfLines={1}
      >
        {item.label}
      </Text>
      <Text
        style={[
          styles.remaining,
          {
            color: isExhausted
              ? colors.accent
              : isLimited
                ? colors.textPrimary
                : colors.textMuted,
          },
        ]}
      >
        {remainingText}
      </Text>
    </Pressable>
  );
});

export default function LimitsScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const [editingApp, setEditingApp] = useState<InstalledApp | null>(null);
  const [editMode, setEditMode] = useState<"limited" | "blocked">("limited");
  const [customMinutes, setCustomMinutes] = useState("");

  const installedApps = useLauncherStore((s) => s.installedApps);
  const rules = useRestrictionsStore((s) => s.rules);
  const setDailyLimit = useRestrictionsStore((s) => s.setDailyLimit);
  const setBlocked = useRestrictionsStore((s) => s.setBlocked);
  const todayByPackage = useUsageStore((s) => s.todayByPackage);
  const hasPermission = useUsageStore((s) => s.hasPermission);
  const loadTodayUsage = useUsageStore((s) => s.loadTodayUsage);
  const screenTimeAuth = useScreenTimeStore((s) => s.authStatus);
  const requestScreenTimeAuth = useScreenTimeStore(
    (s) => s.requestAuthorization,
  );

  useEffect(() => {
    void loadTodayUsage();

    const sub = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        void loadTodayUsage();
      }
    });

    return () => sub.remove();
  }, [loadTodayUsage]);

  const filteredApps = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return installedApps;
    return installedApps.filter(
      (app) =>
        app.label.toLowerCase().includes(trimmed) ||
        app.packageName.toLowerCase().includes(trimmed),
    );
  }, [installedApps, query]);

  const openEditor = useCallback(
    (app: InstalledApp) => {
      const rule = rules[app.packageName];
      setEditMode(rule?.mode === "blocked" ? "blocked" : "limited");
      const existing = rule?.dailyLimitMinutes ?? null;
      setCustomMinutes(existing !== null ? String(existing) : "");
      setEditingApp(app);
    },
    [rules],
  );

  const applyPreset = async (minutes: number | null) => {
    if (!editingApp) return;
    await setDailyLimit(editingApp.packageName, minutes);
    setEditingApp(null);
  };

  const applyCustom = async () => {
    if (!editingApp) return;
    const trimmed = customMinutes.trim();
    if (!trimmed) {
      await setDailyLimit(editingApp.packageName, null);
      setEditingApp(null);
      return;
    }
    const parsed = Number.parseInt(trimmed, 10);
    if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 1440) return;
    await setDailyLimit(editingApp.packageName, parsed);
    setEditingApp(null);
  };

  const renderItem = useCallback(
    ({ item }: { item: InstalledApp }) => {
      const rule = rules[item.packageName];
      if (rule?.mode === "blocked") {
        return (
          <LimitRow
            item={item}
            remainingText="Blocked"
            isLimited
            isExhausted
            colors={colors}
            onPress={openEditor}
          />
        );
      }
      const status = getRemainingInfo(rule, todayByPackage[item.packageName] ?? 0);
      return (
        <LimitRow
          item={item}
          remainingText={status.text}
          isLimited={status.isLimited}
          isExhausted={status.isExhausted}
          colors={colors}
          onPress={openEditor}
        />
      );
    },
    [rules, todayByPackage, colors, openEditor],
  );

  const getItemLayout = useCallback(
    (_: ArrayLike<InstalledApp> | null | undefined, index: number) => ({
      length: ROW_HEIGHT,
      offset: ROW_HEIGHT * index,
      index,
    }),
    [],
  );

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      {IS_IOS ? (
        <View style={styles.iosHeader}>
          <Link href="/" asChild>
            <Pressable style={styles.iosBackButton} accessibilityRole="button">
              <Text style={[styles.backText, { color: colors.textSecondary }]}>
                ‹ Less
              </Text>
            </Pressable>
          </Link>
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            Limits
          </Text>
        </View>
      ) : (
        <View style={styles.topRow}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            Limits
          </Text>
          <Link href="/" asChild>
            <Pressable style={styles.backButton} accessibilityRole="button">
              <Text style={[styles.backText, { color: colors.textSecondary }]}>
                Back
              </Text>
            </Pressable>
          </Link>
        </View>
      )}

      {IS_IOS && screenTimeAuth !== "approved" ? (
        <Pressable
          style={[
            styles.stBanner,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
          onPress={() => void requestScreenTimeAuth()}
          accessibilityRole="button"
        >
          <View style={styles.stBannerCopy}>
            <Text style={[styles.stBannerTitle, { color: colors.textPrimary }]}>
              Screen Time access needed
            </Text>
            <Text style={[styles.stBannerBody, { color: colors.textMuted }]}>
              Enable Family Controls for OS-level shielding.
            </Text>
          </View>
          <Text style={[styles.stBannerAction, { color: colors.accent }]}>
            Allow
          </Text>
        </Pressable>
      ) : null}

      <TextInput
        style={[
          styles.search,
          { color: colors.textPrimary, borderBottomColor: colors.border },
        ]}
        value={query}
        onChangeText={setQuery}
        placeholder="Search apps"
        placeholderTextColor={colors.textMuted}
        autoCapitalize="none"
        autoCorrect={false}
        selectionColor={colors.accent}
      />

      <Text style={[styles.hint, { color: colors.textMuted }]}>
        {hasPermission
          ? "Tap an app to set its daily allowance."
          : "Tap an app to set a daily limit. Grant Usage access to subtract today's usage."}
      </Text>

      <FlatList
        data={filteredApps}
        keyExtractor={(item) => item.packageName}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.listContent}
        initialNumToRender={16}
        maxToRenderPerBatch={12}
        windowSize={7}
        removeClippedSubviews
        getItemLayout={getItemLayout}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>
              {installedApps.length === 0
                ? "Rebuild with npx expo run:android to load installed apps."
                : "No matching apps."}
            </Text>
          </View>
        }
        renderItem={renderItem}
      />

      <Modal
        visible={editingApp !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setEditingApp(null)}
      >
        <KeyboardAvoidingView style={styles.modalFlex} behavior="padding">
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setEditingApp(null)}
          >
              <Pressable
                style={[
                  styles.modalSheet,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    paddingBottom: Math.max(insets.bottom, spacing.md) + spacing.lg,
                  },
                ]}
                onPress={(e) => e.stopPropagation()}
              >
                {IS_IOS ? (
                  <View
                    style={[
                      styles.grabber,
                      { backgroundColor: colors.textMuted },
                    ]}
                  />
                ) : null}
                <Text
                  style={[styles.modalTitle, { color: colors.textPrimary }]}
                  numberOfLines={1}
                >
                  {editingApp?.label}
                </Text>
                <Text style={[styles.modalSubtitle, { color: colors.textMuted }]}>
                  {editingApp && rules[editingApp.packageName]?.mode === "blocked"
                    ? "Currently blocked"
                    : editingApp &&
                        rules[editingApp.packageName]?.dailyLimitMinutes != null
                      ? `Current limit: ${formatMinutes(
                          rules[editingApp.packageName]!.dailyLimitMinutes!,
                        )} / day`
                      : "Currently unlimited"}
                </Text>

                {IS_IOS ? (
                  <View
                    style={[
                      styles.modeSegment,
                      {
                        backgroundColor: colors.background,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    {(["limited", "blocked"] as const).map((modeId) => {
                      const active = editMode === modeId;
                      return (
                        <Pressable
                          key={modeId}
                          style={[
                            styles.modeOption,
                            active && {
                              backgroundColor: colors.invertedBackground,
                            },
                          ]}
                          onPress={() => {
                            setEditMode(modeId);
                            if (modeId === "blocked" && editingApp) {
                              void setBlocked(editingApp.packageName, true);
                              setEditingApp(null);
                            }
                          }}
                          accessibilityRole="button"
                        >
                          <Text
                            style={[
                              styles.modeOptionText,
                              {
                                color: active
                                  ? colors.invertedText
                                  : colors.textSecondary,
                              },
                            ]}
                          >
                            {modeId === "limited" ? "Daily limit" : "Block now"}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : null}

            <View style={styles.presetGrid}>
              {PRESET_MINUTES.map((preset) => {
                const activeLimit = editingApp
                  ? (rules[editingApp.packageName]?.dailyLimitMinutes ?? null)
                  : null;
                const isSelected = activeLimit === preset.value;
                return (
                  <Pressable
                    key={preset.label}
                    style={[
                      styles.presetChip,
                      {
                        backgroundColor: isSelected
                          ? colors.accent
                          : colors.background,
                        borderColor: isSelected ? colors.accent : colors.border,
                      },
                    ]}
                    onPress={() => void applyPreset(preset.value)}
                    accessibilityRole="button"
                  >
                    <Text
                      style={[
                        styles.presetText,
                        {
                          color: isSelected
                            ? colors.background
                            : colors.textPrimary,
                        },
                      ]}
                    >
                      {preset.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.customRow}>
              <TextInput
                style={[
                  styles.customInput,
                  {
                    color: colors.textPrimary,
                    borderColor: colors.border,
                    backgroundColor: colors.background,
                  },
                ]}
                value={customMinutes}
                onChangeText={setCustomMinutes}
                placeholder="Custom minutes (1–1440)"
                placeholderTextColor={colors.textMuted}
                keyboardType="number-pad"
                selectionColor={colors.accent}
              />
              <Pressable
                style={[
                  styles.saveButton,
                  { backgroundColor: colors.invertedBackground },
                ]}
                onPress={() => void applyCustom()}
                accessibilityRole="button"
              >
                <Text
                  style={[styles.saveText, { color: colors.invertedText }]}
                >
                  Save
                </Text>
              </Pressable>
            </View>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  iosHeader: {
    marginBottom: spacing.md,
  },
  iosBackButton: {
    minHeight: 44,
    justifyContent: "center",
    alignSelf: "flex-start",
    paddingRight: spacing.md,
  },
  stBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  stBannerCopy: {
    flex: 1,
    gap: 2,
  },
  stBannerTitle: {
    ...typography.body,
    fontWeight: "500",
  },
  stBannerBody: {
    ...typography.caption,
  },
  stBannerAction: {
    ...typography.body,
    fontWeight: "600",
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  title: {
    ...typography.title,
  },
  backButton: {
    minHeight: 48,
    justifyContent: "center",
    paddingLeft: spacing.md,
  },
  backText: {
    ...typography.body,
  },
  search: {
    ...typography.body,
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: spacing.sm,
    marginBottom: spacing.xs,
  },
  hint: {
    ...typography.caption,
    marginBottom: spacing.md,
  },
  listContent: {
    paddingBottom: spacing.xxl,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    height: ROW_HEIGHT,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: spacing.md,
  },
  appName: {
    ...typography.appItem,
    flex: 1,
  },
  remaining: {
    ...typography.body,
    textAlign: "right",
  },
  emptyState: {
    paddingTop: spacing.lg,
  },
  emptyText: {
    ...typography.caption,
  },
  modalFlex: {
    flex: 1,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: StyleSheet.hairlineWidth,
    padding: spacing.lg,
    gap: spacing.md,
  },
  grabber: {
    width: 36,
    height: 5,
    borderRadius: 3,
    alignSelf: "center",
    opacity: 0.3,
    marginBottom: -spacing.xs,
  },
  modeSegment: {
    flexDirection: "row",
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 3,
  },
  modeOption: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    alignItems: "center",
  },
  modeOptionText: {
    ...typography.body,
    fontWeight: "500",
  },
  modalTitle: {
    ...typography.title,
  },
  modalSubtitle: {
    ...typography.caption,
  },
  presetGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  presetChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
  },
  presetText: {
    ...typography.body,
    fontWeight: "500",
  },
  customRow: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  customInput: {
    ...typography.body,
    flex: 1,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  saveButton: {
    borderRadius: 8,
    paddingHorizontal: spacing.lg,
    justifyContent: "center",
    alignItems: "center",
  },
  saveText: {
    ...typography.body,
    fontWeight: "600",
  },
});
