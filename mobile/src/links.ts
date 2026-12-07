import { Alert, Linking } from "react-native";
import { apiUrl } from "./config";

export async function openExternalUrl(url: string) {
  try {
    const target = new URL(url);
    if (target.protocol !== "https:" && target.protocol !== "http:") return;
    await Linking.openURL(target.toString());
  } catch {
    Alert.alert("Không mở được liên kết", "Vui lòng thử lại sau.");
  }
}

/** Only open backend paths; never follow a server-supplied javascript/custom scheme. */
export async function openSite(path: string, onError?: () => void) {
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\"))
    return;
  try {
    const target = new URL(path, apiUrl);
    if (target.origin !== new URL(apiUrl).origin) return;
    await Linking.openURL(target.toString());
  } catch {
    if (onError) onError();
    else Alert.alert("Không mở được liên kết", "Vui lòng thử lại sau.");
  }
}
