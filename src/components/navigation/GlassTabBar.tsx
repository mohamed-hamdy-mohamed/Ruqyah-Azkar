import { colors, fonts } from "@/theme/tokens";
import { Ionicons } from "@expo/vector-icons";
import type { BottomTabBarProps } from "expo-router/js-tabs";
import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";
import { useEffect } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export const TAB_BAR_HEIGHT = 68;

const TAB_BAR_MARGIN = 20;
const TAB_BAR_GAP = 12;
const TAB_BAR_MIN_INSET = 8;
const INDICATOR_RADIUS = 26;
const ICON_TIMING = { duration: 150, easing: Easing.out(Easing.quad) };
const PILL_FADE_MS = 160;

type IconName = keyof typeof Ionicons.glyphMap;

const ICONS: Record<string, { focused: IconName; idle: IconName }> = {
  index: { focused: "home", idle: "home-outline" },
  azkar: { focused: "book", idle: "book-outline" },
  tasbeeh: { focused: "ellipse", idle: "ellipse-outline" },
  qibla: { focused: "compass", idle: "compass-outline" },
};

export function useTabBarSpace() {
  const insets = useSafeAreaInsets();
  return (
    TAB_BAR_HEIGHT + TAB_BAR_GAP + Math.max(insets.bottom, TAB_BAR_MIN_INSET) + 16
  );
}

function tabBottom(insetBottom: number) {
  return Math.max(insetBottom, TAB_BAR_MIN_INSET) + TAB_BAR_GAP;
}

function TabIcon({
  routeName,
  focused,
  color,
}: {
  routeName: string;
  focused: boolean;
  color: string;
}) {
  const icons = ICONS[routeName] ?? ICONS.index;
  const scale = useSharedValue(focused ? 1.06 : 1);

  useEffect(() => {
    scale.value = withTiming(focused ? 1.06 : 1, ICON_TIMING);
  }, [focused, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={animatedStyle}>
      <Ionicons
        name={focused ? icons.focused : icons.idle}
        size={22}
        color={color}
      />
    </Animated.View>
  );
}

function ActivePill() {
  return (
    <Animated.View
      pointerEvents="none"
      entering={FadeIn.duration(PILL_FADE_MS)}
      exiting={FadeOut.duration(PILL_FADE_MS)}
      style={styles.pill}
    >
      <View style={styles.pillHighlight} />
    </Animated.View>
  );
}

export function GlassTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: BottomTabBarProps) {
  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.outer,
        {
          bottom: tabBottom(insets.bottom),
        },
      ]}
    >
      <View style={styles.inner}>
        <BlurView
          intensity={50}
          tint="light"
          experimentalBlurMethod={
            Platform.OS === "android" ? "dimezisBlurView" : undefined
          }
          style={StyleSheet.absoluteFill}
        />
        <View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, styles.overlay]}
        />
        <View pointerEvents="none" style={styles.innerHairline} />
        <View style={styles.row}>
          {state.routes.map((route, index) => {
            const focused = state.index === index;
            const { options } = descriptors[route.key];
            const title =
              typeof options.title === "string" ? options.title : route.name;
            const color = focused ? colors.primary : colors.muted;

            const onPress = () => {
              void Haptics.selectionAsync();
              const event = emitter.emit({
                type: "tabPress",
                target: route.key,
                canPreventDefault: true,
              });
              if (!focused && !event.defaultPrevented) {
                navigateToTab(route.key);
              }
            };

            const onLongPress = () => {
              emitter.emit({
                type: "tabLongPress",
                target: route.key,
              });
            };

            return (
              <Pressable
                key={route.key}
                onPress={onPress}
                onLongPress={onLongPress}
                accessibilityRole="tab"
                accessibilityState={{ selected: focused }}
                accessibilityLabel={title}
                style={styles.item}
              >
                {focused ? <ActivePill /> : null}
                <TabIcon
                  routeName={route.name}
                  focused={focused}
                  color={color}
                />
                <Text
                  numberOfLines={1}
                  style={[styles.label, { color }]}
                >
                  {title}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    position: "absolute",
    start: TAB_BAR_MARGIN,
    end: TAB_BAR_MARGIN,
    height: TAB_BAR_HEIGHT,
    borderRadius: 34,
    shadowColor: "#000",
    shadowOpacity: 0.16,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  inner: {
    flex: 1,
    overflow: "hidden",
    borderRadius: 34,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.7)",
  },
  overlay: {
    backgroundColor: "rgba(255,255,255,0.55)",
  },
  innerHairline: {
    ...StyleSheet.absoluteFill,
    margin: 1,
    borderRadius: 33,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(15,42,43,0.08)",
  },
  row: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  item: {
    flex: 1,
    minHeight: 56,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  label: {
    fontSize: 11,
    fontFamily: fonts.ui,
  },
  pill: {
    ...StyleSheet.absoluteFill,
    borderRadius: INDICATOR_RADIUS,
    backgroundColor: "rgba(20,88,90,0.12)",
    borderWidth: 1,
    borderColor: "rgba(20,88,90,0.28)",
    overflow: "hidden",
  },
  pillHighlight: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.8)",
  },
});
