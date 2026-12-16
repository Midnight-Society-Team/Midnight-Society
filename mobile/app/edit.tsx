import { router } from "expo-router";
import { useState } from "react";
import { profile, useSession } from "../src/features/identity/session";
import { invalidName } from "../src/features/identity/forms";
import {
  Action,
  avatars,
  Field,
  Frame,
  useTask,
} from "../src/features/identity/ui";
export default function Edit() {
  const { user } = useSession();
  const [username, setName] = useState(user?.username ?? ""),
    [avatarId, setAvatar] = useState(user?.avatarId ?? "moon");
  const task = useTask();
  return (
    <Frame title="Ad ve avatar" {...task}>
      <Field
        placeholder="Kullanıcı adı"
        value={username}
        onChangeText={setName}
      />
      {Object.entries(avatars).map(([id, label]) => (
        <Action
          key={id}
          secondary
          label={label + (id === avatarId ? " ✓" : "")}
          onPress={() => setAvatar(id)}
        />
      ))}
      <Action
        label="Kaydet"
        onPress={() =>
          task.run(async () => {
            await profile({ username, avatarId });
            router.back();
          }, invalidName(username))
        }
      />
    </Frame>
  );
}
