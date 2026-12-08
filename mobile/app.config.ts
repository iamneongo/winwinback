import type { ConfigContext, ExpoConfig } from "expo/config";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

/** Local/EAS Firebase configuration stays out of git. */
export default ({ config }: ConfigContext): ExpoConfig => {
  const services = process.env.GOOGLE_SERVICES_JSON ?? "./google-services.json";
  const hasServices = existsSync(resolve(services));
  if (
    process.env.EAS_BUILD_PROFILE === "production" &&
    process.env.EAS_BUILD_PLATFORM === "android" &&
    !hasServices
  ) {
    throw new Error(
      "Android production builds require the Firebase GOOGLE_SERVICES_JSON file.",
    );
  }
  return {
    ...config,
    name: config.name ?? "Win-Win Back",
    slug: config.slug ?? "winwin-back",
    android: {
      ...config.android,
      // Native in-app drawers/bubbles do not require permission to draw over
      // other apps. Keep the dev-client permission out of production binaries.
      ...(process.env.EAS_BUILD_PROFILE === "production"
        ? {
            blockedPermissions: [
              ...new Set([
                ...(config.android?.blockedPermissions ?? []),
                "android.permission.SYSTEM_ALERT_WINDOW",
              ]),
            ],
          }
        : {}),
      ...(hasServices ? { googleServicesFile: services } : {}),
    },
  };
};
