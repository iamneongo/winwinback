import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
} from "react";
import { AppState, Linking, Platform, Pressable, View } from "react-native";
import { requireOptionalNativeModule, isRunningInExpoGo } from "expo";
import Constants from "expo-constants";
import * as SecureStore from "expo-secure-store";
import type * as Notifications from "expo-notifications";
import type { MobileNotification } from "../../shared/mobile";
import { pushNotificationId, type PushDeviceStatus } from "../../shared/push";
import { api } from "./api";
import { AppToggle } from "./AppToggle";
import { ConfirmDialog } from "./ConfirmDialog";
import { Label, Notice, Title } from "./ui";
import { useResourceStore } from "./ResourceProvider";
import { pushNavigation } from "./push-navigation";

type PushState = {
  enabled: boolean;
  busy: boolean;
  blocked: boolean;
  error: string;
  available: boolean;
  change: (enabled: boolean) => Promise<void>;
};
const Context = createContext<PushState | null>(null);
const nativeAvailable =
  Platform.OS !== "web" &&
  !isRunningInExpoGo() &&
  !!requireOptionalNativeModule("ExpoPushTokenManager") &&
  !!requireOptionalNativeModule("ExpoCrypto");
const keyName = "wwb.push.installation.v1";
const promptName = "wwb.push.prompt.v1";
const desiredName = "wwb.push.desired.v1";
let keyPromise: Promise<string> | undefined;
function installationKey() {
  return (keyPromise ??= (async () => {
    const saved = await SecureStore.getItemAsync(keyName);
    if (saved) return saved;
    const crypto = await import("expo-crypto");
    const key = crypto.randomUUID() + crypto.randomUUID();
    await SecureStore.setItemAsync(keyName, key);
    return key;
  })().catch((error) => {
    keyPromise = undefined;
    throw error;
  }));
}
function permissionGranted(
  permission: Notifications.NotificationPermissionsStatus,
) {
  return permission.granted || permission.ios?.status === 3; // iOS provisional authorization
}

export function PushProvider({
  userId,
  children,
}: PropsWithChildren<{ userId: string }>) {
  const store = useResourceStore();
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [error, setError] = useState("");
  const [prompt, setPrompt] = useState(false);
  const alive = useRef(false);
  const locked = useRef(false);
  const optedIn = useRef(false);
  const module = useRef<typeof Notifications | null>(null);
  const pendingTap = useRef<Notifications.NotificationResponse | null>(null);
  const handled = useRef<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const post = useCallback(async (action: string, token?: string) => {
    const key = await installationKey();
    if (!alive.current) throw new Error("Disposed");
    const controller = new AbortController();
    const outer = abort.current?.signal;
    const cancel = () => controller.abort();
    outer?.addEventListener("abort", cancel);
    if (outer?.aborted) cancel();
    const timer = setTimeout(cancel, 15_000);
    try {
      return await api<PushDeviceStatus>(
        "push-device",
        { key, action, platform: Platform.OS, ...(token ? { token } : {}) },
        controller.signal,
      );
    } finally {
      clearTimeout(timer);
      outer?.removeEventListener("abort", cancel);
    }
  }, []);
  const register = useCallback(async () => {
    const notifications = module.current;
    if (!notifications) return;
    const projectId =
      Constants.easConfig?.projectId ??
      Constants.expoConfig?.extra?.eas?.projectId;
    if (!projectId) throw new Error("Missing project configuration");
    let timer: ReturnType<typeof setTimeout> | undefined;
    const token = await Promise.race([
      notifications.getExpoPushTokenAsync({ projectId }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error("PushRegistrationTimeout")),
          20_000,
        );
      }),
    ]).finally(() => {
      clearTimeout(timer);
    });
    const status = await post("enable", token.data);
    if (alive.current) {
      optedIn.current = status.enabled;
      setEnabled(status.enabled);
    }
  }, [post]);
  const change = useCallback(
    async (value: boolean) => {
      if (!nativeAvailable || locked.current || !module.current) return;
      locked.current = true;
      setBusy(true);
      setError("");
      try {
        const notifications = module.current;
        if (!value) {
          await SecureStore.setItemAsync(desiredName, "off");
          await post("disable");
          optedIn.current = false;
          if (alive.current) setEnabled(false);
          await notifications.dismissAllNotificationsAsync();
          await notifications.setBadgeCountAsync(0);
        } else {
          const status = await post("status");
          if (!status.configured) throw new Error("NotConfigured");
          if (Platform.OS === "android")
            await notifications.setNotificationChannelAsync("updates", {
              name: "Thông báo Win-Win Back",
              importance: notifications.AndroidImportance.DEFAULT,
              sound: "default",
            });
          await SecureStore.setItemAsync(promptName, "shown");
          let permission = await notifications.getPermissionsAsync();
          if (!permissionGranted(permission) && permission.canAskAgain)
            permission = await notifications.requestPermissionsAsync({
              ios: { allowAlert: true, allowBadge: true, allowSound: true },
            });
          const channelBlocked =
            Platform.OS === "android" &&
            (await notifications.getNotificationChannelAsync("updates"))
              ?.importance === notifications.AndroidImportance.NONE;
          if (!permissionGranted(permission) || channelBlocked) {
            if (alive.current) {
              setBlocked(channelBlocked || !permission.canAskAgain);
              setError(
                "Chưa được cấp quyền thông báo. Bạn có thể bật trong Cài đặt điện thoại.",
              );
            }
            return;
          }
          await register();
          await SecureStore.setItemAsync(desiredName, "on");
          if (alive.current) setBlocked(false);
        }
        await SecureStore.setItemAsync(promptName, "shown");
        if (alive.current) setPrompt(false);
      } catch (failure) {
        if (alive.current)
          setError(
            failure instanceof Error && failure.message === "NotConfigured"
              ? "Thông báo trên điện thoại chưa sẵn sàng. Vui lòng thử lại sau."
              : "Chưa cập nhật được thông báo. Kiểm tra kết nối và thử lại.",
          );
      } finally {
        locked.current = false;
        if (alive.current) setBusy(false);
      }
    },
    [post, register],
  );
  const openNotification = useCallback(
    async (response: Notifications.NotificationResponse) => {
      const id = pushNotificationId(
        response.notification.request.content.data,
        userId,
      );
      if (!id || handled.current === response.notification.request.identifier)
        return;
      if (!pushNavigation.isReady()) {
        pendingTap.current = response;
        return;
      }
      handled.current = response.notification.request.identifier;
      try {
        const notification = await api<MobileNotification>(
          `notification?id=${id}`,
          undefined,
          abort.current?.signal,
        );
        if (alive.current && pushNavigation.isReady()) {
          store.invalidate();
          pushNavigation.navigate("Notification", { notification });
          module.current?.clearLastNotificationResponse();
        }
      } catch {
        handled.current = null;
        if (alive.current && pushNavigation.isReady())
          pushNavigation.navigate("Notifications");
      }
    },
    [userId, store],
  );
  useEffect(() => {
    let disposed = false;
    alive.current = true;
    abort.current = new AbortController();
    if (!nativeAvailable)
      return () => {
        alive.current = false;
        abort.current?.abort();
      };
    const subscriptions: { remove: () => void }[] = [];
    let syncing = false;
    async function sync() {
      if (disposed || syncing || locked.current || !alive.current || !module.current)
        return;
      syncing = true;
      locked.current = true;
      setBusy(true);
      try {
        const permission = await module.current.getPermissionsAsync();
        const channelBlocked =
          Platform.OS === "android" &&
          (await module.current.getNotificationChannelAsync("updates"))
            ?.importance === module.current.AndroidImportance.NONE;
        const allowed = permissionGranted(permission) && !channelBlocked;
        const status = await post("status");
        if (disposed || !alive.current) return;
        setBlocked(channelBlocked || (!allowed && !permission.canAskAgain));
        const desired = await SecureStore.getItemAsync(desiredName);
        // A pending local opt-out must finish before considering re-registration.
        if ((desired === "off" || !allowed) && status.enabled) {
          await post("disable");
          optedIn.current = false;
          setEnabled(false);
        } else if (
          status.configured &&
          (status.enabled || desired === "on") &&
          allowed
        ) {
          await register();
        } else {
          optedIn.current = false;
          setEnabled(false);
        }
        if (
          status.configured &&
          desired !== "off" &&
          !(await SecureStore.getItemAsync(promptName)) &&
          alive.current
        )
          setPrompt(true);
      } catch {
        /* The switch action reports errors; background sync never interrupts use. */
      } finally {
        syncing = false;
        locked.current = false;
        if (alive.current) setBusy(false);
      }
    }
    void (async () => {
      const notifications = await import("expo-notifications");
      if (disposed || !alive.current) return;
      module.current = notifications;
      notifications.setNotificationHandler({
        handleNotification: async (notification) => {
          const show =
            alive.current &&
            optedIn.current &&
            !!pushNotificationId(notification.request.content.data, userId);
          return {
            shouldShowBanner: show,
            shouldShowList: show,
            shouldPlaySound: show,
            shouldSetBadge: false,
          };
        },
      });
      subscriptions.push(
        notifications.addNotificationReceivedListener((notification) => {
          if (pushNotificationId(notification.request.content.data, userId))
            store.invalidate();
        }),
      );
      subscriptions.push(
        notifications.addNotificationResponseReceivedListener((response) => {
          void openNotification(response);
        }),
      );
      subscriptions.push(
        notifications.addPushTokenListener(() => {
          if (optedIn.current) void sync();
        }),
      );
      subscriptions.push(
        AppState.addEventListener("change", (state) => {
          if (state === "active") void sync();
        }),
      );
      subscriptions.push({
        remove: pushNavigation.addListener("state", () => {
          const response = pendingTap.current;
          if (response) {
            pendingTap.current = null;
            void openNotification(response);
          }
        }),
      });
      subscriptions.push({
        remove: pushNavigation.addListener("ready", () => {
          const response = pendingTap.current;
          if (response) {
            pendingTap.current = null;
            void openNotification(response);
          }
        }),
      });
      const response = await notifications.getLastNotificationResponseAsync();
      if (response && !disposed && alive.current) void openNotification(response);
      await sync();
    })().catch(() => {
      if (alive.current)
        setError("Vui lòng cập nhật app để sử dụng thông báo trên điện thoại.");
    });
    return () => {
      disposed = true;
      alive.current = false;
      optedIn.current = false;
      abort.current?.abort();
      subscriptions.forEach((subscription) => subscription.remove());
      module.current?.setNotificationHandler(null);
      void module.current?.dismissAllNotificationsAsync().catch(() => {});
      void module.current?.setBadgeCountAsync(0).catch(() => {});
    };
  }, [post, register, openNotification, store, userId]);
  return (
    <Context.Provider
      value={{
        enabled,
        busy,
        blocked,
        error,
        available: nativeAvailable,
        change,
      }}
    >
      {children}
      <ConfirmDialog
        open={prompt}
        title="Bật thông báo?"
        description="Nhận cập nhật đơn hàng, hoàn tiền và rút tiền trên điện thoại này. Bạn có thể tắt trong Tài khoản."
        confirmLabel="Bật thông báo"
        cancelLabel="Để sau"
        pending={busy}
        error={error}
        onCancel={() => {
          setPrompt(false);
          void SecureStore.setItemAsync(promptName, "shown").catch(() => {});
        }}
        onConfirm={() => {
          void change(true);
        }}
      />
    </Context.Provider>
  );
}

export function PushPreferences() {
  const push = useContext(Context);
  if (!push || Platform.OS === "web") return null;
  return (
    <View className="gap-1 border-b border-line py-4">
      <Title>Thông báo trên điện thoại</Title>
      <View className="min-h-14 flex-row items-center gap-3 py-2">
        <View className="flex-1">
          <Label className="text-sm">Nhận thông báo</Label>
        </View>
        <AppToggle
          accessibilityLabel="Nhận thông báo trên điện thoại này"
          value={push.enabled}
          disabled={push.busy || !push.available}
          onValueChange={(value) => {
            void push.change(value);
          }}
        />
      </View>
      {!push.available && (
        <Label className="text-xs text-muted">
          Cập nhật bản cài app để bật thông báo.
        </Label>
      )}
      <Notice error={push.error} />
      {push.blocked && (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            void Linking.openSettings();
          }}
          className="min-h-11 justify-center"
        >
          <Label className="font-bold text-sm text-link">
            Mở Cài đặt điện thoại
          </Label>
        </Pressable>
      )}
    </View>
  );
}
