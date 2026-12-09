import { View, ViewProps } from 'react-native';
import { colors, radius } from '@/theme/tokens';

export function Card({ style, children, ...rest }: ViewProps) {
  return (
    <View
      {...rest}
      style={[
        {
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: radius.lg,
          padding: 16,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
