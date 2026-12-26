import { Link, useRouter } from "expo-router";
import { memo, useCallback, useMemo, useState } from "react";
import {
  Alert,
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
import { SafeAreaView } from "react-native-safe-area-context";
import { launcherClient } from "@/features/launcher/launcherClient";
import type { InstalledApp } from "@/features/launcher/types";
import { getRemainingInfo } from "@/features/usage/formatDuration";
import { ShortcutSchema } from "@/lib/schemas";
import { useLauncherStore } from "@/store/useLauncherStore";
import { useRestrictionsStore } from "@/store/useRestrictionsStore";
import { useUsageStore } from "@/store/useUsageStore";
import { spacing, typography, type ThemePalette } from "@/theme/tokens";
import { useTheme } from "@/theme/useTheme";

const IS_IOS = Platform.OS === "ios";
const ROW_HEIGHT = IS_IOS ? 58 : 52;

interface AppRowProps {
  item: InstalledApp;
  isPinned: boolean;
  remainingText: string | null;
  isExhausted: boolean;
  colors: ThemePalette;
  onPress: (app: InstalledApp) => void;
  onLongPress: (app: InstalledApp) => void;
  onTogglePin: (app: InstalledApp, isPinned: boolean) => void;
}

const AppRow = memo(function AppRow({
  item,
  isPinned,
  remainingText,
  isExhausted,
  colors,
  onPress,
  onLongPress,
  onTogglePin,
}: AppRowProps) {
  return (
    <View style={[styles.row, { borderBottomColor: colors.surface }]}>
      <Pressable
        style={styles.appTouch}
        onPress={() => onPress(item)}
        onLongPress={() => onLongPress(item)}
        accessibilityRole="button"
      >
        <Text
          style={[styles.appLabel, { color: colors.textPrimary }]}
          numberOfLines={1}
        >
          {item.label}
        </Text>
        {IS_IOS && item.urlScheme ? (
          <Text
            style={[styles.schemeText, { color: colors.textMuted }]}
            numberOfLines={1}
          >
            {item.urlScheme}
          </Text>
        ) : null}
      </Pressable>

      <View style={styles.rightMeta}>
        {remainingText ? (
          <Text
            style={[
              styles.remainingTag,
              {
                color: isExhausted ? colors.accent : colors.textSecondary,
              },
            ]}
          >
            {remainingText}
          </Text>
        ) : null}

        <Pressable
          style={styles.pinButton}
          onPress={() => onTogglePin(item, isPinned)}
          accessibilityRole="button"
          accessibilityLabel={
            isPinned ? `Unpin ${item.label}` : `Pin ${item.label}`
          }
        >
          <Text
            style={[
              isPinned ? styles.pinnedTag : styles.pinAction,
              { color: isPinned ? colors.accent : colors.textMuted },
            ]}
          >
            {isPinned ? "Pinned" : "Pin"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
});

export default function AppsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const [query, setQuery] = useState("");
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [customLabel, setCustomLabel] = useState("");
  const [customScheme, setCustomScheme] = useState("");
  const [customError, setCustomError] = useState<string | null>(null);

  const installedApps = useLauncherStore((s) => s.installedApps);
  const favorites = useLauncherStore((s) => s.favorites);
  const hiddenPackages = useLauncherStore((s) => s.hiddenPackages);
  const isLoading = useLauncherStore((s) => s.isLoading);
  const refresh = useLauncherStore((s) => s.refresh);
  const launchApp = useLauncherStore((s) => s.launchApp);
  const pinApp = useLauncherStore((s) => s.pinApp);
  const unpinApp = useLauncherStore((s) => s.unpinApp);
  const hideApp = useLauncherStore((s) => s.hideApp);
  const addCustomShortcut = useLauncherStore((s) => s.addCustomShortcut);
  const removeCustomShortcut = useLauncherStore((s) => s.removeCustomShortcut);

  const rules = useRestrictionsStore((s) => s.rules);
  const todayByPackage = useUsageStore((s) => s.todayByPackage);

  const favoriteSet = useMemo(
    () => new Set(favorites.map((f) => f.packageName)),
    [favorites],
  );
  const hiddenSet = useMemo(() => new Set(hiddenPackages), [hiddenPackages]);

  const filteredApps = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    return installedApps.filter((app) => {
      if (hiddenSet.has(app.packageName)) return false;
      if (!trimmed) return true;
      return (
        app.label.toLowerCase().includes(trimmed) ||
        app.packageName.toLowerCase().includes(trimmed)
      );
    });
  }, [installedApps, hiddenSet, query]);

  const handleLaunch = useCallback(
    async (app: InstalledApp) => {
      const launched = await launchApp(app.packageName);
      if (!launched) return;
      setQuery("");
      if (router.canGoBack()) {
        router.back();
      }
    },
    [launchApp, router],
  );

  const handleTogglePin = useCallback(
    (app: InstalledApp, isPinned: boolean) => {
      void (isPinned ? unpinApp(app.packageName) : pinApp(app));
    },
    [pinApp, unpinApp],
  );

  const handleLongPress = useCallback(
    (app: InstalledApp) => {
      const isPinned = favoriteSet.has(app.packageName);
      if (IS_IOS) {
        const actions: {
          text: string;
          style?: "default" | "cancel" | "destructive";
          onPress?: () => void;
        }[] = [
          {
            text: isPinned ? "Unpin from home" : "Pin to home",
            onPress: () =>
              void (isPinned ? unpinApp(app.packageName) : pinApp(app)),
          },
        ];
        if (app.isCustom) {
          actions.push({
            text: "Delete shortcut",
            style: "destructive",
            onPress: () => void removeCustomShortcut(app.packageName),
          });
        }
        actions.push({ text: "Cancel", style: "cancel" });
        Alert.alert(app.label, app.urlScheme ?? app.packageName, actions);
        return;
      }

      Alert.alert(app.label, app.packageName, [
        {
          text: isPinned ? "Unpin from home" : "Pin to home",
          onPress: () =>
            void (isPinned ? unpinApp(app.packageName) : pinApp(app)),
        },
        {
          text: "Hide app",
          onPress: () => void hideApp(app.packageName),
        },
        {
          text: "App info",
          onPress: () => void launcherClient.openAppInfo(app.packageName),
        },
        { text: "Cancel", style: "cancel" },
      ]);
    },
    [favoriteSet, hideApp, pinApp, removeCustomShortcut, unpinApp],
  );

  const handleSaveCustomShortcut = async () => {
    const check = ShortcutSchema.safeParse({
      id: "preview",
      label: customLabel,
      urlScheme: customScheme,
      isCustom: true,
      createdAt: Date.now(),
    });
    if (!check.success) {
      setCustomError(check.error.issues[0]?.message ?? "Invalid shortcut");
      return;
    }
    const ok = await addCustomShortcut(check.data.label, check.data.urlScheme);
    if (!ok) {
      setCustomError("Could not save shortcut.");
      return;
    }
    setCustomLabel("");
    setCustomScheme("");
    setCustomError(null);
    setCustomModalOpen(false);
  };

  const renderItem = useCallback(
    ({ item }: { item: InstalledApp }) => {
      const isPinned = favoriteSet.has(item.packageName);
      const remaining = getRemainingInfo(
        rules[item.packageName],
        todayByPackage[item.packageName] ?? 0,
        "",
      );
      return (
        <AppRow
          item={item}
          isPinned={isPinned}
          remainingText={remaining.isLimited ? remaining.text : null}
          isExhausted={remaining.isExhausted}
          colors={colors}
          onPress={(app) => void handleLaunch(app)}
          onLongPress={handleLongPress}
          onTogglePin={handleTogglePin}
        />
      );
    },
    [
      favoriteSet,
      rules,
      todayByPackage,
      colors,
      handleLaunch,
      handleLongPress,
      handleTogglePin,
    ],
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
          <View style={styles.iosNavRow}>
            <Link href="/" asChild>
              <Pressable style={styles.iosBackButton} accessibilityRole="button">
                <Text style={[styles.backText, { color: colors.textSecondary }]}>
                  ‹ Less
                </Text>
              </Pressable>
            </Link>
            <Pressable
              style={styles.customButton}
              onPress={() => {
                setCustomError(null);
                setCustomModalOpen(true);
              }}
              accessibilityRole="button"
            >
              <Text style={[styles.customButtonText, { color: colors.accent }]}>
                + Custom
              </Text>
            </Pressable>
          </View>
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            Shortcuts
          </Text>
        </View>
      ) : (
        <View style={styles.topRow}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Apps</Text>
          <Link href="/" asChild>
            <Pressable style={styles.backButton} accessibilityRole="button">
              <Text style={[styles.backText, { color: colors.textSecondary }]}>
                Back
              </Text>
            </Pressable>
          </Link>
        </View>
      )}

      <TextInput
        style={[
          styles.search,
          { color: colors.textPrimary, borderBottomColor: colors.border },
        ]}
        value={query}
        onChangeText={setQuery}
        placeholder={IS_IOS ? "Search shortcuts" : "Search apps"}
        placeholderTextColor={colors.textMuted}
        autoCapitalize="none"
        autoCorrect={false}
        selectionColor={colors.accent}
        returnKeyType="go"
        onSubmitEditing={() => {
          const first = filteredApps[0];
          if (first) void handleLaunch(first);
        }}
      />

      <Text style={[styles.hint, { color: colors.textMuted }]}>
        {IS_IOS
          ? "Tap to launch · Hold for pin or delete"
          : "Tap an app to open · Hold for hide & info"}
      </Text>

      <FlatList
        data={filteredApps}
        keyExtractor={(item) => item.packageName}
        keyboardShouldPersistTaps="handled"
        refreshing={isLoading}
        onRefresh={() => void refresh()}
        contentContainerStyle={styles.listContent}
        initialNumToRender={16}
        maxToRenderPerBatch={12}
        windowSize={7}
        removeClippedSubviews
        getItemLayout={getItemLayout}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              {isLoading ? "Loading apps..." : "No matching apps"}
            </Text>
            <Text style={[styles.emptyBody, { color: colors.textMuted }]}>
              {installedApps.length === 0
                ? "Rebuild with npx expo run:android to load installed apps via PackageManager."
                : "Try a different search term."}
            </Text>
          </View>
        }
        renderItem={renderItem}
      />

      {IS_IOS ? (
        <Modal
          visible={customModalOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setCustomModalOpen(false)}
        >
          <KeyboardAvoidingView style={styles.modalFlex} behavior="padding">
            <Pressable
              style={styles.modalBackdrop}
              onPress={() => setCustomModalOpen(false)}
            >
              <Pressable
                style={[
                  styles.modalSheet,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
                onPress={(e) => e.stopPropagation()}
              >
                <View
                  style={[
                    styles.grabber,
                    { backgroundColor: colors.textMuted },
                  ]}
                />
                <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                  Add Shortcut
                </Text>
                <TextInput
                  style={[
                    styles.modalInput,
                    {
                      color: colors.textPrimary,
                      borderColor: colors.border,
                      backgroundColor: colors.background,
                    },
                  ]}
                  value={customLabel}
                  onChangeText={(text) => {
                    setCustomLabel(text);
                    if (customError) setCustomError(null);
                  }}
                  placeholder="Name (e.g. Obsidian)"
                  placeholderTextColor={colors.textMuted}
                  selectionColor={colors.accent}
                />
                <TextInput
                  style={[
                    styles.modalInput,
                    styles.monoInput,
                    {
                      color: colors.textPrimary,
                      borderColor: colors.border,
                      backgroundColor: colors.background,
                    },
                  ]}
                  value={customScheme}
                  onChangeText={(text) => {
                    setCustomScheme(text);
                    if (customError) setCustomError(null);
                  }}
                  placeholder="URL scheme (e.g. obsidian://)"
                  placeholderTextColor={colors.textMuted}
                  autoCapitalize="none"
                  autoCorrect={false}
                  selectionColor={colors.accent}
                />
                {customError ? (
                  <Text style={[styles.errorText, { color: colors.accent }]}>
                    {customError}
                  </Text>
                ) : (
                  <Text style={[styles.modalHint, { color: colors.textMuted }]}>
                    Supports app URL schemes or shortcuts://run-shortcut?name=...
                  </Text>
                )}
                <View style={styles.modalActions}>
                  <Pressable
                    style={[
                      styles.modalCancel,
                      { borderColor: colors.border },
                    ]}
                    onPress={() => setCustomModalOpen(false)}
                    accessibilityRole="button"
                  >
                    <Text
                      style={[
                        styles.backText,
                        { color: colors.textSecondary },
                      ]}
                    >
                      Cancel
                    </Text>
                  </Pressable>
                  <Pressable
                    style={[
                      styles.modalSave,
                      { backgroundColor: colors.invertedBackground },
                    ]}
                    onPress={() => void handleSaveCustomShortcut()}
                    accessibilityRole="button"
                  >
                    <Text
                      style={[
                        styles.modalSaveText,
                        { color: colors.invertedText },
                      ]}
                    >
                      Add
                    </Text>
                  </Pressable>
                </View>
              </Pressable>
            </Pressable>
          </KeyboardAvoidingView>
        </Modal>
      ) : null}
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
  iosNavRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  iosBackButton: {
    minHeight: 44,
    justifyContent: "center",
    paddingRight: spacing.md,
  },
  customButton: {
    minHeight: 44,
    justifyContent: "center",
    paddingLeft: spacing.md,
  },
  customButtonText: {
    ...typography.body,
    fontWeight: "500",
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
  },
  appTouch: {
    flex: 1,
    height: ROW_HEIGHT,
    justifyContent: "center",
    paddingRight: spacing.sm,
  },
  appLabel: {
    ...typography.appItem,
  },
  schemeText: {
    fontSize: 11,
    fontFamily: Platform.select({ ios: "Menlo", default: "monospace" }),
    marginTop: 1,
  },
  rightMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  remainingTag: {
    ...typography.caption,
  },
  pinButton: {
    minHeight: 48,
    minWidth: 48,
    justifyContent: "center",
    alignItems: "flex-end",
  },
  pinAction: {
    ...typography.caption,
  },
  pinnedTag: {
    ...typography.caption,
  },
  emptyState: {
    paddingTop: spacing.xl,
    gap: spacing.sm,
  },
  emptyTitle: {
    ...typography.body,
  },
  emptyBody: {
    ...typography.caption,
    lineHeight: 18,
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
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  grabber: {
    width: 36,
    height: 5,
    borderRadius: 3,
    alignSelf: "center",
    opacity: 0.3,
    marginBottom: spacing.xs,
  },
  modalTitle: {
    ...typography.title,
  },
  modalInput: {
    ...typography.body,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  monoInput: {
    fontFamily: Platform.select({ ios: "Menlo", default: "monospace" }),
    fontSize: 13,
  },
  modalHint: {
    ...typography.caption,
    lineHeight: 18,
  },
  errorText: {
    ...typography.caption,
  },
  modalActions: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  modalCancel: {
    flex: 1,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    paddingVertical: spacing.sm + 4,
    alignItems: "center",
  },
  modalSave: {
    flex: 1.4,
    borderRadius: 10,
    paddingVertical: spacing.sm + 4,
    alignItems: "center",
  },
  modalSaveText: {
    ...typography.body,
    fontWeight: "600",
  },
});
