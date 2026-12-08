import type { ConfigContext, ExpoConfig } from "expo/config";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

/** Local/EAS Firebase configuration stays out of git. */
export default ({ config }: ConfigContext): ExpoConfig => {
  const services = process.env.GOOGLE_SERVICES_JSON ?? "./google-services.json";
  return {
    ...config,
    name: config.name ?? "Win-Win Back",
    slug: config.slug ?? "winwin-back",
    android: {
      ...config.android,
      ...(existsSync(resolve(services))
        ? { googleServicesFile: services }
        : {}),
    },
  };
};
