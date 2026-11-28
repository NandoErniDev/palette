import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Hosts supplied per process (for example by a preview environment) are allowed
// without writing machine-specific hostnames into this file.
const serverEnv = (
  globalThis as { process?: { env?: Record<string, string | undefined> } }
).process?.env;
const extraHosts = (serverEnv?.__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS ?? "")
  .split(",")
  .map((host: string) => host.trim())
  .filter(Boolean);

export default defineConfig({
  plugins: [react()],
  server: extraHosts.length > 0 ? { allowedHosts: extraHosts } : undefined,
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
