import { CameraView, useCameraPermissions } from "expo-camera";
import * as Haptics from "expo-haptics";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useRef, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useTheme } from "@/components/theme/theme-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ScreenState } from "@/components/ui/screen-state";
import { handleApiError } from "@/lib/api/errors";
import { teacherApi } from "@/lib/api/teacher";
import { formatTime } from "@/lib/dates";
import { bool, obj, str } from "@/lib/types";

const PREFIX = "schoolsuite-staff-id:";

function readIdCardToken(scanned: string): string | null {
  const value = scanned.trim();
  if (!value) return null;
  if (value.startsWith(PREFIX)) {
    const secret = value.slice(PREFIX.length).trim();
    return secret ? value : null;
  }
  if (value.includes("://") || value.includes("token=") || /\s/.test(value)) {
    return null;
  }
  return value;
}

type ScanResult = {
  action: "PUNCH_IN" | "PUNCH_OUT";
  name: string;
  employeeCode: string;
  staffType: string;
  punchInAt: string | null;
  punchOutAt: string | null;
};

export default function IdCardScanScreen() {
  const { colors, typography, spacing, radii } = useTheme();
  const qc = useQueryClient();
  const meQuery = useQuery({
    queryKey: ["staff-me"],
    queryFn: () => teacherApi.me(),
  });
  const [permission, requestPermission] = useCameraPermissions();
  const [scanning, setScanning] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState("");
  const busyRef = useRef(false);

  const staff = obj(meQuery.data?.staff);
  const allowed = bool(staff.canScanStaffIdCards);

  const scanAgain = useCallback(() => {
    setResult(null);
    setError("");
    setScanning(true);
  }, []);

  const submit = useCallback(
    async (token: string) => {
      if (busyRef.current) return;
      busyRef.current = true;
      setScanning(false);
      setSubmitting(true);
      setError("");
      try {
        const data = await teacherApi.punch.idCard(token);
        const attendance = obj(data.attendance);
        const scanned = obj(data.staff);
        setResult({
          action: data.action,
          name: str(scanned.name) || "Staff",
          employeeCode: str(scanned.employeeCode),
          staffType: str(scanned.staffType),
          punchInAt: str(attendance.punchInAt) || null,
          punchOutAt: str(attendance.punchOutAt) || null,
        });
        await Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        );
      } catch (err) {
        setResult(null);
        setError(handleApiError(err, "Could not record this ID card punch"));
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      } finally {
        setSubmitting(false);
        busyRef.current = false;
      }
    },
    [],
  );

  if (meQuery.isLoading) {
    return (
      <View style={{ flex: 1, padding: spacing.lg, backgroundColor: colors.bg }}>
        <ScreenState loading />
      </View>
    );
  }

  if (meQuery.error) {
    return (
      <View style={{ flex: 1, padding: spacing.lg, backgroundColor: colors.bg }}>
        <ScreenState
          error={handleApiError(meQuery.error, "Failed to load staff profile")}
        />
      </View>
    );
  }

  if (!allowed) {
    return (
      <View style={{ flex: 1, padding: spacing.lg, backgroundColor: colors.bg }}>
        <ScreenState
          empty
          emptyLabel="ID-card scanning is not assigned. Ask a school admin to allow it on your staff profile. You can scan others only after you have punched in."
        />
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{
        padding: spacing.lg,
        gap: spacing.lg,
        paddingBottom: spacing.xxl,
      }}
    >
      <Card
        title="Scan staff ID card"
        subtitle="Punch in yourself first. Then scan another staff member's ID card. First scan of the day punches them in, the next scan punches them out."
      />

      {scanning && permission?.granted ? (
        <View
          style={{
            height: 340,
            borderRadius: radii.lg,
            borderWidth: 1,
            borderColor: colors.border,
            overflow: "hidden",
            backgroundColor: colors.card,
          }}
        >
          <CameraView
            style={{ flex: 1 }}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
            onBarcodeScanned={({ data }) => {
              if (busyRef.current || !scanning) return;
              const token = readIdCardToken(data);
              if (!token) {
                setScanning(false);
                setResult(null);
                setError(
                  data.includes("qr-punch") || data.includes("mobileteacher://")
                    ? "That is the school wall QR. Scan a staff ID card instead."
                    : "That QR code is not a staff ID card.",
                );
                return;
              }
              void submit(token);
            }}
          />
        </View>
      ) : null}

      {scanning && !permission?.granted ? (
        <Card
          title="Camera access needed"
          subtitle={
            permission?.canAskAgain === false
              ? "Enable camera access for this app in your device settings, then come back."
              : "Allow camera access so you can scan staff ID cards."
          }
        >
          <Button
            title="Allow camera"
            disabled={permission?.canAskAgain === false}
            onPress={() => void requestPermission()}
          />
        </Card>
      ) : null}

      {submitting ? (
        <Card title="Recording punch…" subtitle="Please wait a moment." />
      ) : null}

      {result ? (
        <Card
          title={result.action === "PUNCH_IN" ? "Punched in" : "Punched out"}
          subtitle={`${result.name}${result.employeeCode ? ` · ${result.employeeCode}` : ""}`}
        >
          <Text style={{ ...typography.body, color: colors.text, fontWeight: "600" }}>
            In {formatTime(result.punchInAt)} · Out {formatTime(result.punchOutAt)}
          </Text>
          <View style={{ marginTop: spacing.md }}>
            <Button title="Scan again" onPress={scanAgain} />
          </View>
        </Card>
      ) : null}

      {error ? (
        <Card title="Scan failed" subtitle={error}>
          <View style={{ marginTop: spacing.md }}>
            <Button title="Scan again" variant="secondary" onPress={scanAgain} />
          </View>
        </Card>
      ) : null}
    </ScrollView>
  );
}
