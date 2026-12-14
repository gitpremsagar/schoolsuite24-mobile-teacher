import { useQuery } from "@tanstack/react-query";
import { router, type Href } from "expo-router";
import { ScrollView, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/components/auth/auth-provider";
import { useTheme } from "@/components/theme/theme-provider";
import { Button } from "@/components/ui/button";
import { ListRow } from "@/components/ui/list-row";
import { teacherApi } from "@/lib/api/teacher";
import { bool, obj } from "@/lib/types";

export default function MoreScreen() {
  const { logout } = useAuth();
  const { colors, spacing } = useTheme();
  const meQuery = useQuery({
    queryKey: ["staff-me"],
    queryFn: () => teacherApi.me(),
  });
  const canScanStaffIdCards = bool(obj(meQuery.data?.staff).canScanStaffIdCards);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{
        padding: spacing.lg,
        gap: spacing.sm,
        paddingBottom: spacing.xxl,
      }}
    >
      <ListRow
        leading={<Ionicons name="time-outline" size={22} color={colors.primary} />}
        title="My punch"
        subtitle="Punch in via QR, punch out here or via QR"
        onPress={() => router.push("/(app)/more/punch")}
      />
      <ListRow
        leading={
          <Ionicons name="qr-code-outline" size={22} color={colors.primary} />
        }
        title="Scan to punch"
        subtitle="Scan the school QR to punch in or out"
        onPress={() => router.push("/(app)/qr-punch")}
      />
      {canScanStaffIdCards ? (
        <ListRow
          leading={
            <Ionicons name="id-card-outline" size={22} color={colors.primary} />
          }
          title="Scan staff ID card"
          subtitle="Punch other staff in or out after you punch in"
          onPress={() => router.push("/(app)/more/id-card-scan" as Href)}
        />
      ) : null}
      <ListRow
        leading={
          <Ionicons name="calendar-outline" size={22} color={colors.primary} />
        }
        title="My month register"
        subtitle="Your attendance calendar"
        onPress={() => router.push("/(app)/more/punch-month")}
      />
      <ListRow
        leading={<Ionicons name="person-outline" size={22} color={colors.primary} />}
        title="Profile"
        subtitle="Your staff details"
        onPress={() => router.push("/(app)/more/profile")}
      />
      <ListRow
        leading={<Ionicons name="business-outline" size={22} color={colors.primary} />}
        title="School"
        subtitle="School information"
        onPress={() => router.push("/(app)/more/school")}
      />
      <ListRow
        leading={<Ionicons name="settings-outline" size={22} color={colors.primary} />}
        title="Settings"
        subtitle="Theme and preferences"
        onPress={() => router.push("/(app)/more/settings")}
      />
      <View style={{ marginTop: spacing.lg }}>
        <Button
          title="Sign out"
          variant="danger"
          onPress={async () => {
            await logout();
            router.replace("/login");
          }}
        />
      </View>
    </ScrollView>
  );
}
