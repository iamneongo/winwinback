import "./global.css";
import { useCallback, useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, View } from "react-native";
import { NavigationContainer, DefaultTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import {
  createBottomTabNavigator,
  type BottomTabBarProps,
} from "@react-navigation/bottom-tabs";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useFonts } from "expo-font";
import { Arimo_400Regular } from "@expo-google-fonts/arimo/400Regular";
import { Arimo_700Bold } from "@expo-google-fonts/arimo/700Bold";
import { StatusBar } from "expo-status-bar";
import * as Linking from "expo-linking";
import * as SplashScreen from "expo-splash-screen";
import * as WebBrowser from "expo-web-browser";
import type { CustomerTabs, RootStack } from "./src/navigation";
import { authClient } from "./src/auth";
import { configurationError } from "./src/config";
import { CustomerDock } from "./src/CustomerDock";
import { CustomerHeader } from "./src/Header";
import { Button, Notice } from "./src/ui";
import { AuthScreen } from "./src/screens/AuthScreen";
import { OverviewScreen } from "./src/screens/OverviewScreen";
import { OrderDetailScreen, OrdersScreen } from "./src/screens/OrdersScreen";
import { ArticlesScreen } from "./src/screens/ArticlesScreen";
import {
  TransactionScreen,
  WalletScreen,
  WithdrawalScreen,
} from "./src/screens/WalletScreen";
import { AccountScreen } from "./src/screens/AccountScreen";
import { MissionsScreen } from "./src/screens/MissionsScreen";
import { DrawScreen } from "./src/screens/DrawScreen";
import {
  NotificationScreen,
  NotificationsScreen,
} from "./src/screens/NotificationsScreen";
import { ContactScreen, PolicyScreen } from "./src/screens/SupportScreen";
import { LinkScreen } from "./src/screens/LinkScreen";
import { ResourceProvider } from "./src/ResourceProvider";
import { api } from "./src/api";
import { LaunchScreen } from "./src/LaunchScreen";
import { useReducedMotion } from "./src/useReducedMotion";
import { PushProvider } from "./src/PushNotifications";
import { pushNavigation } from "./src/push-navigation";
import { IncomingShareProvider, useIncomingProduct } from "./src/IncomingShareProvider";
import { isIncomingShareUrl } from "./src/incoming-share";

void SplashScreen.preventAutoHideAsync().catch(() => {});
WebBrowser.maybeCompleteAuthSession();
SplashScreen.setOptions({ duration: 250, fade: true });
const Stack = createNativeStackNavigator<RootStack>();
const Tabs = createBottomTabNavigator<CustomerTabs>();
const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: "#ffffff",
    card: "#ffffff",
    text: "#0d315d",
    border: "#e4edf8",
    primary: "#188437",
  },
};

function FloatingDock({ state, navigation }: BottomTabBarProps) {
  return (
    <CustomerDock
      selected={state.routes[state.index].name as keyof CustomerTabs}
      onSelect={(name) => {
        const route = state.routes.find((item) => item.name === name)!;
        const event = navigation.emit({
          type: "tabPress",
          target: route.key,
          canPreventDefault: true,
        });
        if (!event.defaultPrevented) navigation.navigate(name, route.params);
      }}
    />
  );
}
function CustomerNavigator() {
  const reducedMotion = useReducedMotion();
  return (
    <Tabs.Navigator
      tabBar={(props) => <FloatingDock {...props} />}
      screenOptions={{
        header: () => <CustomerHeader />,
        animation: reducedMotion ? "none" : "fade",
        sceneStyle: { backgroundColor: "white" },
      }}
    >
      <Tabs.Screen name="Overview" component={OverviewScreen} />
      <Tabs.Screen name="Orders" component={OrdersScreen} />
      <Tabs.Screen name="Articles" component={ArticlesScreen} />
      <Tabs.Screen name="Wallet" component={WalletScreen} />
      <Tabs.Screen name="Missions" component={MissionsScreen} />
    </Tabs.Navigator>
  );
}
function AppContent() {
  const reducedMotion = useReducedMotion();
  const session = authClient.useSession();
  const { pending: incoming } = useIncomingProduct();
  const userId = session.data?.user.id;
  const openIncoming = useCallback(() => {
    if (incoming && userId && pushNavigation.isReady())
      pushNavigation.navigate("Customer", { screen: "Overview" });
  }, [incoming, userId]);
  useEffect(openIncoming, [openIncoming]);
  const [sessionChecked, setSessionChecked] = useState(false);
  // Latch the first resolved session before committing its screen. Later
  // anonymous-session revalidation must not unmount an in-progress auth form.
  if (!sessionChecked && !session.isPending && !session.error)
    setSessionChecked(true);
  const [fontsLoaded, fontError] = useFonts({
    Arimo: Arimo_400Regular,
    "Arimo-Bold": Arimo_700Bold,
  });
  useEffect(() => {
    if (fontsLoaded || fontError) void SplashScreen.hideAsync();
  }, [fontsLoaded, fontError]);
  if (!fontsLoaded && !fontError) return null;
  if (configurationError || fontError)
    return (
      <View className="flex-1 justify-center gap-4 bg-white p-6">
        <Notice
          error={
            configurationError ??
            "Không thể tải phông chữ. Vui lòng mở lại app."
          }
        />
      </View>
    );
  if (session.isPending && !session.data && !sessionChecked)
    return <LaunchScreen />;
  if (session.error && !session.data && !sessionChecked)
    return (
      <View className="flex-1 justify-center gap-4 bg-white p-6">
        <Notice error="Không thể kiểm tra phiên đăng nhập. Vui lòng kiểm tra mạng." />
        <Button title="Thử lại" onPress={() => void session.refetch()} />
      </View>
    );
  if (!session.data) return (
    <View style={{ flex: 1 }}>
      {incoming && (
        <View className="px-5 pt-3">
          <Notice success="Đăng nhập để kiểm tra link bạn vừa chia sẻ." />
        </View>
      )}
      <AuthScreen />
    </View>
  );
  return (
    <ResourceProvider
      key={session.data.user.id}
      load={(path, signal) => api(path, undefined, signal)}
    >
      <PushProvider key={session.data.user.id} userId={session.data.user.id}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <NavigationContainer<RootStack>
            ref={pushNavigation}
            onReady={openIncoming}
            theme={theme}
            linking={{
              prefixes: ["winwinback://", Linking.createURL("/")],
              async getInitialURL() {
                const url = await Linking.getInitialURL();
                return isIncomingShareUrl(url) ? null : url;
              },
              subscribe(listener) {
                const subscription = Linking.addEventListener("url", ({ url }) => {
                  if (!isIncomingShareUrl(url)) listener(url);
                });
                return () => subscription.remove();
              },
              config: {
                screens: {
                  Customer: {
                    screens: {
                      Overview: "dashboard",
                      Orders: "dashboard/don-hang",
                      Articles: "dashboard/bai-viet",
                      Wallet: "dashboard/vi",
                      Missions: "dashboard/nhiem-vu",
                    },
                  },
                  Account: "dashboard/tai-khoan",
                  Notifications: "dashboard/thong-bao",
                  Order: "dashboard/don-hang/:id",
                  Draw: "dashboard/rut-tham",
                  Contact: "dashboard/lien-he",
                  Link: "dashboard/link/:code",
                },
              },
            }}
          >
            <Stack.Navigator
              screenOptions={{
                animation: reducedMotion ? "fade" : "default",
                header: () => <CustomerHeader />,
                headerTintColor: "#0d315d",
                headerTitleStyle: { fontFamily: "Arimo-Bold", fontSize: 16 },
                contentStyle: { backgroundColor: "white" },
              }}
            >
              <Stack.Screen
                name="Customer"
                component={CustomerNavigator}
                options={{ headerShown: false }}
              />
              <Stack.Screen
                name="Account"
                component={AccountScreen}
                options={{ title: "Cài đặt" }}
              />
              <Stack.Screen
                name="Notifications"
                component={NotificationsScreen}
                options={{ title: "Thông báo" }}
              />
              <Stack.Screen
                name="Draw"
                component={DrawScreen}
                options={{ title: "Rút thăm may mắn" }}
              />
              <Stack.Screen
                name="Order"
                component={OrderDetailScreen}
                options={{ title: "Chi tiết đơn hàng" }}
              />
              <Stack.Screen
                name="Transaction"
                component={TransactionScreen}
                options={{ title: "Chi tiết giao dịch" }}
              />
              <Stack.Screen
                name="Withdrawal"
                component={WithdrawalScreen}
                options={{ title: "Yêu cầu rút tiền" }}
              />
              <Stack.Screen
                name="Notification"
                component={NotificationScreen}
                options={{ title: "Thông báo" }}
              />
              <Stack.Screen
                name="Contact"
                component={ContactScreen}
                options={{ title: "Liên hệ hỗ trợ" }}
              />
              <Stack.Screen
                name="Policy"
                component={PolicyScreen}
                options={{ title: "Chính sách & Hỗ trợ" }}
              />
              <Stack.Screen
                name="Link"
                component={LinkScreen}
                options={{ title: "Chi tiết link" }}
              />
            </Stack.Navigator>
          </NavigationContainer>
        </KeyboardAvoidingView>
      </PushProvider>
    </ResourceProvider>
  );
}
export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <IncomingShareProvider>
        <AppContent />
      </IncomingShareProvider>
    </SafeAreaProvider>
  );
}
