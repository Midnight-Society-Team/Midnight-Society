import { router } from "expo-router";
import { ReactNode, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  TextInputProps,
} from "react-native";
import { message, validate } from "./forms";
import { authenticate, useSession } from "./session";

export const avatars: Record<string, string> = {
  moon: "🌙 Ay",
  wolf: "🐺 Kurt",
  bat: "🦇 Yarasa",
};
export function useTask() {
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run(fn: () => Promise<void>, invalid?: string) {
    if (lock.current) return;
    setError(invalid ?? "");
    if (invalid) return;
    lock.current = true;
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      setError(message(e));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return { busy, error, run };
}
export function Frame({
  title,
  busy,
  error,
  children,
}: {
  title: string;
  busy?: boolean;
  error?: string;
  children: ReactNode;
}) {
  return (
    <ScrollView
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      style={{ backgroundColor: "#101426" }}
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: "center",
        padding: 28,
        paddingVertical: 62,
        gap: 15,
      }}
      pointerEvents={busy ? "none" : "auto"}
    >
      <Text style={{ color: "#bbaaff", letterSpacing: 3, fontWeight: "700" }}>
        MIDNIGHT SOCIETY
      </Text>
      <Text
        style={{
          color: "white",
          fontSize: 29,
          fontWeight: "700",
          marginBottom: 10,
        }}
      >
        {title}
      </Text>
      {children}
      {busy && <ActivityIndicator color="#bbaaff" />}
      {!!error && (
        <Text accessibilityLiveRegion="polite" style={{ color: "#ffacbd" }}>
          {error}
        </Text>
      )}
    </ScrollView>
  );
}
export function Field(props: TextInputProps) {
  return (
    <TextInput
      accessibilityLabel={props.placeholder}
      autoCapitalize="none"
      autoCorrect={false}
      placeholderTextColor="#adb3cc"
      style={{
        backgroundColor: "#212940",
        color: "white",
        padding: 16,
        borderRadius: 12,
        fontSize: 16,
      }}
      {...props}
    />
  );
}
export function Action({
  label,
  onPress,
  secondary = false,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        backgroundColor: secondary ? "#252d49" : "#bbaaff",
        opacity: pressed ? 0.65 : 1,
        borderRadius: 12,
        padding: 15,
      })}
    >
      <Text
        style={{
          textAlign: "center",
          fontSize: 16,
          fontWeight: "600",
          color: secondary ? "white" : "#101426",
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
export function Credentials({ register = false }: { register?: boolean }) {
  const [email, setEmail] = useState(""),
    [name, setName] = useState(""),
    [password, setPassword] = useState(""),
    [confirm, setConfirm] = useState(""),
    [show, setShow] = useState(false);
  const task = useTask();
  const { notice } = useSession();
  return (
    <Frame
      title={register ? "Hesap oluştur" : "Giriş yap"}
      busy={task.busy}
      error={task.error || (!register ? notice : undefined)}
    >
      <Field
        placeholder="E-posta"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      {register && (
        <Field
          placeholder="Kullanıcı adı"
          value={name}
          onChangeText={setName}
        />
      )}
      <Field
        placeholder="Parola"
        secureTextEntry={!show}
        value={password}
        onChangeText={setPassword}
      />
      {register && (
        <Field
          placeholder="Parola tekrarı"
          secureTextEntry={!show}
          value={confirm}
          onChangeText={setConfirm}
        />
      )}
      <Action
        secondary
        label={show ? "Parolayı gizle" : "Parolayı göster"}
        onPress={() => setShow(!show)}
      />
      <Action
        label={register ? "Kayıt ol" : "Giriş yap"}
        onPress={() =>
          task.run(
            () =>
              authenticate(register ? "register" : "login", {
                email: email.trim(),
                password,
                username: register ? name : undefined,
              }),
            validate(email, password, register ? name : undefined, confirm),
          )
        }
      />
      <Action
        secondary
        label={register ? "Giriş ekranına dön" : "Yeni hesap oluştur"}
        onPress={() =>
          register ? router.replace("/login") : router.navigate("/register")
        }
      />
    </Frame>
  );
}
