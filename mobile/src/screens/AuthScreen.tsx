import { GoogleIcon } from "../GoogleIcon";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import {
  AppState,
  ImageBackground,
  Keyboard,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { Eye, EyeOff, HelpCircle } from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Linking from "expo-linking";
import Constants, { ExecutionEnvironment } from "expo-constants";
import { requireOptionalNativeModule } from "expo";
import { authClient } from "../auth";
import { apiUrl, images } from "../config";
import { Brand, Button, Field, Label, Notice } from "../ui";

type Mode = "login" | "register" | "forgot" | "reset";
export function AuthScreen() {
  const url = Linking.useURL();
  const parsed = url ? Linking.parse(url) : null;
  const token =
    typeof parsed?.queryParams?.token === "string"
      ? parsed.queryParams.token
      : undefined;
  const [mode, setMode] = useState<Mode>("login");
  const [consumedToken, setConsumedToken] = useState<string | undefined>();
  const currentMode = token && token !== consumedToken ? "reset" : mode;
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const passwordInput = useRef<ComponentRef<typeof TextInput>>(null);
  const confirmInput = useRef<ComponentRef<typeof TextInput>>(null);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [attempted, setAttempted] = useState(false);
  const [busyAction, setBusyAction] = useState<"email" | "google" | "apple">("email");
  const [message, setMessage] = useState<{ error?: string; success?: string }>(
    {},
  );
  const [unverified, setUnverified] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const [appleEnabled, setAppleEnabled] = useState(false);
  const [apple, setApple] = useState<typeof import("expo-apple-authentication") | null>(null);
  useEffect(() => {
    let active = true;
    if (Platform.OS === "ios" &&
      Constants.executionEnvironment !== ExecutionEnvironment.StoreClient &&
      requireOptionalNativeModule("ExpoAppleAuthentication")) {
      void import("expo-apple-authentication").then(async (module) => {
        if (await module.isAvailableAsync() && active) setApple(module);
      }).catch(() => {});
    }
    return () => { active = false; };
  }, []);
  const [googleConfigError, setGoogleConfigError] = useState(false);
  const [googleConfigAttempt, setGoogleConfigAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const timeout = setTimeout(() => controller.abort(), 15_000);
    void fetch(`${apiUrl}/api/mobile-config`, {
      signal: controller.signal,
      cache: "no-store",
      headers: { "Cache-Control": "no-cache" },
    })
      .then((response) =>
        response.ok
          ? (response.json() as Promise<{ googleEnabled?: boolean; appleEnabled?: boolean }>)
          : Promise.reject(new Error("CONFIG_UNAVAILABLE")),
      )
      .then((config) => {
        if (!active) return;
        setGoogleEnabled(config?.googleEnabled === true);
        setAppleEnabled(config?.appleEnabled === true);
        setGoogleConfigError(false);
      })
      .catch(() => {
        if (active) setGoogleConfigError(true);
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      active = false;
      controller.abort();
      clearTimeout(timeout);
    };
  }, [googleConfigAttempt]);
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") setGoogleConfigAttempt((attempt) => attempt + 1);
    });
    return () => subscription.remove();
  }, []);
  const active = currentMode;
  const title = {
    login: "Đăng nhập",
    register: "Tạo tài khoản",
    forgot: "Quên mật khẩu",
    reset: "Đặt lại mật khẩu",
  }[active];
  function switchMode(next: Mode) {
    if (locked.current) return;
    Keyboard.dismiss();
    setAttempted(false);
    setShow(false);
    scroll.current?.scrollTo({ y: 0, animated: true });
    setMode(next);
    setMessage({});
    setUnverified(false);
    setPassword("");
    setConfirm("");
  }
  async function run(operation: () => Promise<void>) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setMessage({});
    try {
      await operation();
    } catch {
      setMessage({ error: "Không kết nối được máy chủ. Vui lòng thử lại." });
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  async function signInWithGoogle() {
    if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) {
      setMessage({
        error:
          "Đăng nhập Google cần ứng dụng Win-Win Back cài trực tiếp. Bản xem thử Expo Go chỉ dùng đăng nhập email và mật khẩu.",
      });
      return;
    }
    setBusyAction("google");
    await run(async () => {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/dashboard",
      });
      if (result.error) {
        setMessage({ error: "Chưa thể đăng nhập Google. Vui lòng thử lại." });
        return;
      }
      const session = await authClient.getSession();
      if (!session.data?.user) {
        setMessage({
          error: "Đăng nhập Google chưa hoàn tất. Vui lòng thử lại.",
        });
      }
    });
  }
  async function signInWithApple() {
    if (!apple || locked.current) return;
    setBusyAction("apple");
    await run(async () => {
      try {
        const crypto = await import("expo-crypto");
        const nonce = crypto.randomUUID() + crypto.randomUUID();
        const hashedNonce = await crypto.digestStringAsync(crypto.CryptoDigestAlgorithm.SHA256, nonce);
        const credential = await apple.signInAsync({
          nonce: hashedNonce,
          requestedScopes: [apple.AppleAuthenticationScope.FULL_NAME, apple.AppleAuthenticationScope.EMAIL],
        });
        if (!credential.identityToken || !credential.authorizationCode) throw new Error("MissingAppleIdentity");
        const result = await authClient.signIn.social({
          provider: "apple",
          additionalData: { nativeAuthorizationCode: credential.authorizationCode },
          idToken: {
            token: credential.identityToken,
            nonce,
            ...(credential.fullName ? { user: { name: {
              firstName: credential.fullName.givenName ?? "",
              lastName: credential.fullName.familyName ?? "",
            } } } : {}),
          },
        });
        if (result.error || !(await authClient.getSession()).data?.user)
          setMessage({ error: "Chưa thể đăng nhập Apple. Vui lòng thử lại." });
      } catch (error) {
        if (error && typeof error === "object" && "code" in error && error.code === "ERR_REQUEST_CANCELED") return;
        setMessage({ error: "Chưa thể đăng nhập Apple. Kiểm tra kết nối và thử lại." });
      }
    });
  }
  async function submit() {
    if (locked.current) return;
    setAttempted(true);
    setBusyAction("email");
    setUnverified(false);
    setMessage({});
    const mail = email.trim();
    if (active !== "reset" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) {
      setMessage({ error: "Vui lòng nhập email hợp lệ." });
      return;
    }
    if (
      (active === "register" || active === "reset") &&
      (password.length < 6 || password !== confirm)
    ) {
      setMessage({
        error: "Mật khẩu cần ít nhất 6 ký tự và xác nhận trùng khớp.",
      });
      return;
    }
    if (active === "register" && !name.trim()) {
      setMessage({ error: "Vui lòng nhập họ và tên." });
      return;
    }
    if (active === "login" && !password) {
      passwordInput.current?.focus();
      return;
    }
    Keyboard.dismiss();
    await run(async () => {
      if (active === "login") {
        const result = await authClient.signIn.email({ email: mail, password });
        if (result.error) {
          setUnverified(result.error.code === "EMAIL_NOT_VERIFIED");
          setMessage({
            error:
              result.error.code === "EMAIL_NOT_VERIFIED"
                ? "Email chưa được xác thực. Kiểm tra hộp thư hoặc gửi lại bên dưới."
                : "Email hoặc mật khẩu không đúng. Vui lòng thử lại.",
          });
        }
      } else if (active === "register") {
        const result = await authClient.signUp.email({
          name: name.trim(),
          email: mail,
          password,
          callbackURL: `${apiUrl}/dashboard`,
        });
        setMessage(
          result.error
            ? { error: result.error.message ?? "Chưa thể tạo tài khoản." }
            : {
                success:
                  "Đã tạo tài khoản. Kiểm tra email để xác thực, sau đó quay lại app đăng nhập.",
              },
        );
        if (!result.error) setUnverified(true);
      } else if (active === "forgot") {
        const result = await authClient.requestPasswordReset({
          email: mail,
          redirectTo: "winwinback://reset-password",
        });
        setMessage(
          result.error
            ? { error: "Chưa gửi được email. Vui lòng thử lại." }
            : {
                success:
                  "Nếu email đã đăng ký, bạn sẽ nhận được hướng dẫn đặt lại mật khẩu.",
              },
        );
      } else {
        const result = await authClient.resetPassword({
          token,
          newPassword: password,
        });
        if (result.error)
          setMessage({
            error: "Link đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.",
          });
        else {
          setConsumedToken(token);
          setMode("login");
          setPassword("");
          setMessage({ success: "Đã đổi mật khẩu. Bạn có thể đăng nhập." });
        }
      }
    });
  }
  return (
    <ImageBackground
      source={images.sky}
      resizeMode="cover"
      className="flex-1 overflow-hidden bg-[#d8f3f8]"
    >
      <LinearGradient
        pointerEvents="none"
        colors={[
          "rgba(237,249,255,0.72)",
          "rgba(237,249,255,0.58)",
          "rgba(237,249,255,0)",
        ]}
        locations={[0, 0.68, 1]}
        style={{ position: "absolute", inset: 0 }}
      />
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <ScrollView
            ref={scroll}
            keyboardDismissMode="on-drag"
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              flexGrow: 1,
              padding: 20,
              paddingBottom: 32,
            }}
          >
            <View className="mb-7 flex-row items-center justify-between">
              <Brand />
              <View className="flex-row items-center gap-3">
                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel="Trung tâm hỗ trợ"
                  onPress={() => void Linking.openURL(`${apiUrl}/lien-he`)}
                  className="size-12 items-center justify-center"
                >
                  <HelpCircle color="#173b5e" size={20} />
                </Pressable>
              </View>
            </View>
            <View className="w-full max-w-[440px] self-center gap-4 pb-3 pt-5">
              <View className="gap-1">
                <Text
                  accessibilityRole="header"
                  className="font-bold text-[28px] leading-9 tracking-tight text-ink"
                >
                  {title}
                </Text>
                <Label className="text-muted">
                  {active === "login"
                    ? "Xem đơn hàng, nhận hoàn tiền và quản lý ví của bạn."
                    : active === "register"
                      ? "Nhập thông tin để tạo tài khoản."
                      : active === "forgot"
                        ? "Nhập email để nhận liên kết đặt lại mật khẩu."
                        : "Nhập mật khẩu mới cho tài khoản của bạn."}
                </Label>
              </View>
              {active === "register" && (
                <Field
                  label="Họ và tên"
                  returnKeyType="next"
                  editable={!busy}
                  value={name}
                  onChangeText={setName}
                  autoComplete="name"
                  maxLength={80}
                />
              )}
              {active !== "reset" && (
                <Field
                  label="Email"
                  autoCorrect={false}
                  textContentType="emailAddress"
                  returnKeyType={active === "forgot" ? "send" : "next"}
                  onSubmitEditing={() =>
                    active === "forgot"
                      ? void submit()
                      : passwordInput.current?.focus()
                  }
                  error={
                    attempted &&
                    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
                      ? "Nhập địa chỉ email hợp lệ."
                      : undefined
                  }
                  editable={!busy}
                  placeholder="Nhập email của bạn"
                  value={email}
                  onChangeText={(value) => {
                    setEmail(value);
                    setMessage({});
                  }}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                />
              )}
              {active !== "forgot" && (
                <View>
                  <Field
                    label="Mật khẩu"
                    inputRef={passwordInput}
                    returnKeyType={active === "login" ? "go" : "next"}
                    onSubmitEditing={() =>
                      active === "login"
                        ? void submit()
                        : confirmInput.current?.focus()
                    }
                    error={
                      attempted && !password
                        ? active === "login"
                          ? "Nhập mật khẩu để đăng nhập."
                          : "Nhập mật khẩu mới."
                        : undefined
                    }
                    editable={!busy}
                    rightAccessory={
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={
                          show ? "Ẩn mật khẩu" : "Hiện mật khẩu"
                        }
                        accessibilityState={{ disabled: busy }}
                        disabled={busy}
                        onPress={() => setShow(!show)}
                        className="size-12 items-center justify-center active:opacity-60"
                      >
                        {show ? (
                          <EyeOff size={18} color="#58749a" />
                        ) : (
                          <Eye size={18} color="#58749a" />
                        )}
                      </Pressable>
                    }
                    placeholder="Nhập mật khẩu"
                    value={password}
                    onChangeText={(value) => {
                      setPassword(value);
                      setMessage({});
                    }}
                    secureTextEntry={!show}
                    autoCapitalize="none"
                    autoComplete={
                      active === "login" ? "current-password" : "new-password"
                    }
                  />
                </View>
              )}
              {(active === "register" || active === "reset") && (
                <Field
                  label="Xác nhận mật khẩu"
                  inputRef={confirmInput}
                  editable={!busy}
                  returnKeyType="go"
                  onSubmitEditing={() => void submit()}
                  value={confirm}
                  onChangeText={setConfirm}
                  secureTextEntry
                  autoCapitalize="none"
                  autoComplete="new-password"
                />
              )}
              {active === "login" && (
                <Pressable
                  accessibilityRole="button"
                  disabled={busy}
                  onPress={() => switchMode("forgot")}
                  className="min-h-11 self-end justify-center"
                >
                  <Text className="font-bold text-sm text-link">
                    Quên mật khẩu?
                  </Text>
                </Pressable>
              )}
              <Notice {...message} />
              <Button
                title={title}
                pending={busy && busyAction === "email"}
                disabled={busy}
                onPress={() => void submit()}
              />
              {(googleEnabled || (appleEnabled && apple)) &&
                (active === "login" || active === "register") && (
                  <View className="gap-4">
                    <View className="flex-row items-center gap-3 py-1">
                      <View className="h-px flex-1 bg-line" />
                      <Text className="font-sans text-xs text-muted">
                        hoặc tiếp tục với
                      </Text>
                      <View className="h-px flex-1 bg-line" />
                    </View>
                    {googleEnabled && <Button
                      title="Đăng nhập với Google"
                      icon={<GoogleIcon />}
                      secondary
                      pending={busy && busyAction === "google"}
                      disabled={busy}
                      onPress={() => void signInWithGoogle()}
                    />}
                    {appleEnabled && apple && (
                      <View pointerEvents={busy ? "none" : "auto"} accessibilityState={{ disabled: busy, busy: busy && busyAction === "apple" }} style={{ opacity: busy ? 0.6 : 1 }}>
                        <apple.AppleAuthenticationButton
                          buttonType={apple.AppleAuthenticationButtonType.CONTINUE}
                          buttonStyle={apple.AppleAuthenticationButtonStyle.BLACK}
                          cornerRadius={16}
                          style={{ width: "100%", height: 52 }}
                          onPress={() => void signInWithApple()}
                        />
                      </View>
                    )}
                  </View>
                )}
              {googleConfigError &&
                (active === "login" || active === "register") && (
                  <>
                    <Notice error="Chưa tải được tùy chọn đăng nhập Google. Vui lòng thử lại." />
                    <Button
                      title="Tải lại đăng nhập Google"
                      secondary
                      onPress={() =>
                        setGoogleConfigAttempt((attempt) => attempt + 1)
                      }
                    />
                  </>
                )}
              {unverified && (
                <Button
                  title="Gửi lại email xác thực"
                  pending={busy}
                  secondary
                  onPress={() =>
                    void run(async () => {
                      const result = await authClient.sendVerificationEmail({
                        email: email.trim(),
                        callbackURL: `${apiUrl}/dashboard`,
                      });
                      setMessage(
                        result.error
                          ? { error: "Chưa gửi được email xác thực." }
                          : {
                              success:
                                "Đã gửi email xác thực. Vui lòng kiểm tra hộp thư.",
                            },
                      );
                    })
                  }
                />
              )}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  active === "login"
                    ? "Đăng ký tài khoản"
                    : "Quay lại đăng nhập"
                }
                disabled={busy}
                onPress={() =>
                  switchMode(active === "login" ? "register" : "login")
                }
                className="mt-2 min-h-11 w-full items-center justify-center px-2 py-2"
              >
                <Text className="text-center font-sans text-sm leading-6 text-muted">
                  {active === "login"
                    ? "Chưa có tài khoản? "
                    : "Đã có tài khoản? "}
                  <Text className="font-bold text-link">
                    {active === "login" ? "Đăng\u00a0ký" : "Đăng\u00a0nhập"}
                  </Text>
                </Text>
              </Pressable>
              {active === "register" && (
                <Label className="text-xs text-muted">
                  Khi đăng ký, bạn đồng ý với{" "}
                  <Text
                    accessibilityRole="link"
                    onPress={() => void Linking.openURL(`${apiUrl}/dieu-khoan`)}
                    className="text-link"
                  >
                    Điều khoản sử dụng
                  </Text>{" "}
                  và{" "}
                  <Text
                    onPress={() =>
                      void Linking.openURL(`${apiUrl}/chinh-sach-bao-mat`)
                    }
                    className="text-link"
                  >
                    Chính sách bảo mật
                  </Text>
                  .
                </Label>
              )}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ImageBackground>
  );
}
