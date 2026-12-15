import { useEffect, useState } from "react";
import { Button, Text, View } from "react-native";
import { checkHealth } from "../src/services/api";

export default function Foundation() {
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<string>();
  useEffect(() => {
    let active = true;
    checkHealth().then((result) => {
      if (active) setStatus(result);
    });
    return () => {
      active = false;
    };
  }, [attempt]);

  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        padding: 28,
        gap: 14,
        backgroundColor: "#101426",
      }}
    >
      <Text style={{ color: "#ffffff", fontSize: 30, fontWeight: "700" }}>
        Midnight Society
      </Text>
      <Text style={{ color: "#bbaaff", marginBottom: 24 }}>
        Project Foundation
      </Text>
      <Text style={{ color: "white" }}>Application Status · Çalışıyor</Text>
      <Text accessibilityLiveRegion="polite" style={{ color: "white" }}>
        Backend Connection Status · {status ?? "Kontrol ediliyor…"}
      </Text>
      <Button
        title="Tekrar kontrol et"
        disabled={!status}
        onPress={() => {
          setStatus(undefined);
          setAttempt((n) => n + 1);
        }}
      />
    </View>
  );
}
