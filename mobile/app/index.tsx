import { useState } from "react";
import { checkHealth } from "../src/services/api";
import { router } from "expo-router";
import { profile, useSession } from "../src/features/identity/session";
import { Action, Frame, useTask } from "../src/features/identity/ui";
export default function Menu() {
  const { user } = useSession();
  const [health, setHealth] = useState("");
  const task = useTask();
  return (
    <Frame title={"Hoş geldin, " + user?.username} {...task}>
      <Action
        label="Profilim"
        onPress={() =>
          task.run(async () => {
            await profile();
            router.navigate("/profile");
          })
        }
      />
      <Action
        secondary
        label={health ? "Bağlantı · " + health : "Bağlantıyı kontrol et"}
        onPress={() => task.run(async () => setHealth(await checkHealth()))}
      />
    </Frame>
  );
}
