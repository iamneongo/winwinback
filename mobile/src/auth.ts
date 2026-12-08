import { createAuthClient } from "better-auth/react";
import { expoClient } from "@better-auth/expo/client";
import * as SecureStore from "expo-secure-store";
import { apiUrl } from "./config";

export const authClient = createAuthClient({
  baseURL: apiUrl,
  fetchOptions: { timeout: 25_000 },
  plugins: [
    expoClient({
      scheme: "winwinback",
      storagePrefix: "winwinback",
      storage: SecureStore,
    }),
  ],
});
