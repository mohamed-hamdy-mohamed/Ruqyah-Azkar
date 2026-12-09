import { AppText } from "@/components/ui/AppText";
import { colors } from "@/theme/tokens";
import { View } from "react-native";

export default function Tasbeeh() {
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.bg,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <AppText variant="title">رقية وأذكار</AppText>
      <AppText variant="quran">سُبْحَانَ اللَّهِ وَبِحَمْدِهِ</AppText>
    </View>
  );
}
