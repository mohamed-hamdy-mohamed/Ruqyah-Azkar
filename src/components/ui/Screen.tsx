import { useTabBarSpace } from '@/components/navigation/GlassTabBar';
import { ReactNode } from 'react';
import { ScrollView, StyleProp, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, space } from '@/theme/tokens';

type Props = {
  children: ReactNode;
  scroll?: boolean;
  tabScreen?: boolean;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
};

export function Screen({ children, scroll, tabScreen, style, contentContainerStyle }: Props) {
  const insets = useSafeAreaInsets();
  const tabBarSpace = useTabBarSpace();
  const padding = {
    paddingTop: insets.top + space.sm,
    paddingBottom: tabScreen ? tabBarSpace : insets.bottom + space.xxl,
    paddingStart: space.lg,
    paddingEnd: space.lg,
  };

  if (scroll) {
    return (
      <ScrollView
        style={[{ flex: 1, backgroundColor: colors.bg }, style]}
        contentContainerStyle={[padding, { flexGrow: 1, gap: space.lg }, contentContainerStyle]}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
    );
  }

  return <View style={[{ flex: 1, backgroundColor: colors.bg, gap: space.lg }, padding, style]}>{children}</View>;
}
