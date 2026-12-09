const { withXcodeProject } = require("expo/config-plugins");
const fs = require("node:fs");
const path = require("node:path");

// expo-sharing's generated target otherwise displays its technical product name.
module.exports = function withShareBrand(config) {
  return withXcodeProject(config, (mod) => {
    const extension = mod.extra?.eas?.build?.experimental?.ios?.appExtensions?.find(
      (item) => item.bundleIdentifier === "vn.winwinback.app.ShareExtension",
    );
    if (!extension?.targetName || path.basename(extension.targetName) !== extension.targetName)
      throw new Error("Missing iOS share extension target");
    const file = path.join(mod.modRequest.platformProjectRoot, extension.targetName, "Info.plist");
    const source = fs.readFileSync(file, "utf8");
    const pattern = /(<key>CFBundleDisplayName<\/key>\s*<string>)[^<]*(<\/string>)/;
    if (!pattern.test(source)) throw new Error("Missing iOS share extension display name");
    fs.writeFileSync(file, source.replace(pattern, "$1Win-Win Back$2"));
    return mod;
  });
};
