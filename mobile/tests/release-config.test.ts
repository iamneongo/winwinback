import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { ConfigContext } from "expo/config";
import appConfig from "../app.config";

test("remote preview and production builds declare the established HTTPS backend", () => {
  const eas = JSON.parse(
    readFileSync(new URL("../eas.json", import.meta.url), "utf8"),
  );
  for (const profile of ["preview", "production"])
    assert.equal(
      eas.build[profile].env.EXPO_PUBLIC_API_URL,
      "https://winwinback.com",
    );
});

test("incoming shares register only text/URLs on both platforms and use the app identity", () => {
  const config = JSON.parse(readFileSync(new URL("../app.json", import.meta.url), "utf8")).expo;
  const sharing = config.plugins.find((plugin: unknown) => Array.isArray(plugin) && plugin[0] === "expo-sharing")[1];
  assert.equal(sharing.android.enabled, true);
  assert.deepEqual(sharing.android.singleShareMimeTypes, ["text/plain", "text/uri-list"]);
  assert.equal(sharing.android.multipleShareMimeTypes, undefined);
  assert.equal(sharing.ios.enabled, true);
  assert.equal(sharing.ios.appGroupId, `group.${config.ios.bundleIdentifier}`);
  assert.equal(sharing.ios.extensionBundleIdentifier, `${config.ios.bundleIdentifier}.ShareExtension`);
  assert.equal(sharing.ios.activationRule.supportsText, true);
  assert.equal(sharing.ios.activationRule.supportsWebUrlWithMaxCount, 1);
});

test("missing Firebase config fails Android production early without blocking iOS", () => {
  const keys = [
    "GOOGLE_SERVICES_JSON",
    "EAS_BUILD_PROFILE",
    "EAS_BUILD_PLATFORM",
  ] as const;
  const previous = keys.map((key) => process.env[key]);
  const context = {
    config: { name: "Win-Win Back", slug: "winwin-back" },
  } as ConfigContext;
  try {
    process.env.GOOGLE_SERVICES_JSON =
      "./missing-release-fixture-google-services.json";
    process.env.EAS_BUILD_PROFILE = "production";
    process.env.EAS_BUILD_PLATFORM = "android";
    assert.throws(() => appConfig(context), /require the Firebase/);
    process.env.EAS_BUILD_PLATFORM = "ios";
    assert.doesNotThrow(() => appConfig(context));
    assert.ok(
      appConfig(context).android?.blockedPermissions?.includes(
        "android.permission.SYSTEM_ALERT_WINDOW",
      ),
    );
    process.env.EAS_BUILD_PLATFORM = "android";
    process.env.EAS_BUILD_PROFILE = "development";
    assert.doesNotThrow(() => appConfig(context));
  } finally {
    keys.forEach((key, index) => {
      if (previous[index] === undefined) delete process.env[key];
      else process.env[key] = previous[index];
    });
  }
});
