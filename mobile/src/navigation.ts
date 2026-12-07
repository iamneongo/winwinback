import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { NavigatorScreenParams } from "@react-navigation/native";
import type {
  MobileNotification,
  MobileTransaction,
} from "../../shared/mobile";

export type CustomerTabs = {
  Overview: { url?: string } | undefined;
  Orders: undefined;
  Articles: undefined;
  Wallet: undefined;
  Missions: undefined;
};
export type RootStack = {
  Customer: NavigatorScreenParams<CustomerTabs> | undefined;
  Account: undefined;
  Notifications: undefined;
  Draw: undefined;
  Contact: undefined;
  Link: { code: string };
  Order: { id: string };
  Transaction: { transaction: MobileTransaction };
  Withdrawal: { id: string };
  Notification: { notification: MobileNotification };
  Policy: { kind: "privacy" | "terms" | "activity" | "faq" };
};
export type CustomerNavigation = NativeStackNavigationProp<RootStack>;
