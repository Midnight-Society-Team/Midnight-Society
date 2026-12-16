import { Stack } from "expo-router";
import { useEffect } from "react";
import { restore, useSession } from "../src/features/identity/session";
import { Frame, Action, useTask } from "../src/features/identity/ui";
export default function Layout() {
  const { phase, user } = useSession();
  const task = useTask();
  useEffect(() => {
    void restore();
  }, []);
  if (phase !== "ready")
    return (
      <Frame
        title={
          phase === "starting"
            ? "Oturum kontrol ediliyor…"
            : "Bağlantı kurulamadı"
        }
        busy={phase === "starting" || task.busy}
      >
        {phase === "offline" && (
          <Action label="Tekrar dene" onPress={() => task.run(restore)} />
        )}
      </Frame>
    );
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: "#101426" },
        headerTintColor: "#fff",
        headerBackTitle: "Geri",
      }}
    >
      <Stack.Protected guard={!!user}>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="profile" options={{ title: "Profil" }} />
        <Stack.Screen name="edit" options={{ title: "Profili düzenle" }} />
      </Stack.Protected>
      <Stack.Protected guard={!user}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="register" options={{ title: "Kayıt" }} />
      </Stack.Protected>
    </Stack>
  );
}
