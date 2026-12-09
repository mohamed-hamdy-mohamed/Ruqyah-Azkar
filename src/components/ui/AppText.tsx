import { colors, fonts } from "@/theme/tokens";
import { Text, TextProps } from "react-native";

type Variant = "body" | "title" | "quran";
const variants = {
  body: { fontFamily: fonts.ui, fontSize: 15, color: colors.ink },
  title: { fontFamily: fonts.uiBold, fontSize: 24, color: colors.ink },
  quran: {
    fontFamily: fonts.quran,
    fontSize: 26,
    lineHeight: 52,
    color: colors.ink,
    textAlign: "center",
  },
} as const;

export function AppText({
  variant = "body",
  style,
  ...rest
}: TextProps & { variant?: Variant }) {
  return <Text {...rest} style={[variants[variant], style]} />;
}
