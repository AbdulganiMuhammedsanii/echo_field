#!/usr/bin/env node
/**
 * Adds background location + privacy strings to Capacitor iOS Info.plist.
 * Run after: npm run cap:add:ios
 */
import { readFileSync, writeFileSync, existsSync } from "fs";
import { join } from "path";

const plistPath = join(process.cwd(), "ios/App/App/Info.plist");
if (!existsSync(plistPath)) {
  console.error("ios/App/App/Info.plist not found — run: npm run cap:add:ios");
  process.exit(1);
}

let xml = readFileSync(plistPath, "utf8");

const privacyAlways =
  "FieldCall uses your location during active jobs to verify on-site arrival and place your confirmation call.";
const privacyWhenInUse =
  "FieldCall needs your location to verify when you arrive at a job site.";

function ensureKey(key, value, before = "</dict>") {
  if (xml.includes(`<key>${key}</key>`)) return;
  const insert = `\t<key>${key}</key>\n\t<string>${value}</string>\n`;
  xml = xml.replace(before, `${insert}${before}`);
}

function ensureBackgroundLocation() {
  if (xml.includes("<key>UIBackgroundModes</key>")) {
    if (!xml.includes("<string>location</string>")) {
      xml = xml.replace(
        /(<key>UIBackgroundModes<\/key>\s*<array>)/,
        "$1\n\t\t<string>location</string>",
      );
    }
    return;
  }
  const block = `\t<key>UIBackgroundModes</key>\n\t<array>\n\t\t<string>location</string>\n\t</array>\n`;
  xml = xml.replace("</dict>", `${block}</dict>`);
}

ensureKey("NSLocationAlwaysAndWhenInUseUsageDescription", privacyAlways);
ensureKey("NSLocationAlwaysUsageDescription", privacyAlways);
ensureKey("NSLocationWhenInUseUsageDescription", privacyWhenInUse);
ensureBackgroundLocation();

if (!xml.includes("NSAppTransportSecurity")) {
  const ats = `\t<key>NSAppTransportSecurity</key>\n\t<dict>\n\t\t<key>NSAllowsLocalNetworking</key>\n\t\t<true/>\n\t</dict>\n`;
  xml = xml.replace("</dict>", `${ats}</dict>`);
}

writeFileSync(plistPath, xml);
console.log("Patched", plistPath);
