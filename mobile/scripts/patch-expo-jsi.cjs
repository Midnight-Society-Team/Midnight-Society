// https://github.com/expo/expo/issues/52754 — remove after upgrading to a fixed SDK.
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");

const root = path.join(__dirname, "../node_modules/expo-modules-jsi");
const { version } = require(path.join(root, "package.json"));
if (version !== "58.0.24") {
  throw new Error(
    "Review Expo #52754 before patching expo-modules-jsi " + version,
  );
}

const file = path.join(
  root,
  "apple/Sources/ExpoModulesJSI/Runtime/Values/JavaScriptObject.swift",
);
const source = fs.readFileSync(file, "utf8");
const hash = createHash("sha256").update(source).digest("hex");
if (hash === "359fecf245726afa3ab93830d8d9c3312f61e8148cd008bcba9e0ab9a25e5984")
  process.exit(0);
if (
  hash !== "0fd1f452d386038d596fe305e1367992dcda7f2e485004567fe0fdb40fa770a8"
) {
  throw new Error(
    "Unexpected JavaScriptObject.swift source. Review Expo #52754.",
  );
}

const result = source
  .replace(
    "nonisolated(unsafe) let slot = buffer.baseAddress!",
    `let slot = buffer.baseAddress!
    // Expo #52754: assumeIsolated is synchronous; the address never escapes this allocation.
    let slotAddress = UInt(bitPattern: slot)`,
  )
  .replace(
    "try encode(JavaScriptValue.Slot(slot), runtime)",
    `let slot = UnsafeMutablePointer<facebook.jsi.Value>(bitPattern: slotAddress)!
        try encode(JavaScriptValue.Slot(slot), runtime)`,
  );
fs.writeFileSync(file, result);
console.log("Applied Expo #52754 workaround to expo-modules-jsi " + version);
