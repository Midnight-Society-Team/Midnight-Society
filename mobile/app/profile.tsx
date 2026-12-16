import { router } from "expo-router";
import { Text } from "react-native";
import { logout, useSession } from "../src/features/identity/session";
import { Action, avatars, Frame, useTask } from "../src/features/identity/ui";
export default function Profile() {
  const { user } = useSession();
  const task = useTask();
  if (!user) return null;
  return (
    <Frame title={user.username} {...task}>
      <Text style={{ color: "white", fontSize: 26 }}>
        {avatars[user.avatarId]}
      </Text>
      <Text style={{ color: "white", fontSize: 17 }}>{user.email}</Text>
      <Action
        label="Profili düzenle"
        onPress={() => router.navigate("/edit")}
      />
      <Action secondary label="Çıkış yap" onPress={() => task.run(logout)} />
    </Frame>
  );
}
