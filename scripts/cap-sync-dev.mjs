#!/usr/bin/env node
/**
 * Sync Capacitor with your Mac's LAN IP so a physical iPhone can reach `next dev`.
 * Usage: npm run dev  (terminal 1)  +  npm run cap:sync:dev  (terminal 2)  → Run in Xcode
 */
import { networkInterfaces } from "os";
import { spawnSync } from "child_process";

function lanIp() {
  const nets = networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] ?? []) {
      if (net.family === "IPv4" && !net.internal) {
        return net.address;
      }
    }
  }
  return null;
}

const ip = lanIp();
if (!ip) {
  console.error("Could not detect LAN IP. Set NEXT_PUBLIC_APP_URL manually in .env");
  process.exit(1);
}

const url = `http://${ip}:3000`;
console.log(`\nCapacitor will load: ${url}`);
console.log("Make sure `npm run dev` is running on your Mac.\n");
console.log("iPhone must be on the same Wi-Fi as this Mac.\n");

const result = spawnSync("npx", ["cap", "sync"], {
  stdio: "inherit",
  env: { ...process.env, NEXT_PUBLIC_APP_URL: url },
});

process.exit(result.status ?? 1);
