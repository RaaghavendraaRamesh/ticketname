import { defineConfig } from "@playwright/test";

export const CAMERA_FILE = "test-results/camera.y4m";

export default defineConfig({
  testDir: "tests",
  testMatch: "*.spec.ts",
  timeout: 90_000,
  use: {
    actionTimeout: 10_000,
    baseURL: "http://localhost:3000",
    launchOptions: {
      args: [
        "--use-fake-ui-for-media-stream",
        "--use-fake-device-for-media-stream",
        `--use-file-for-fake-video-capture=${CAMERA_FILE}`,
      ],
    },
  },
  webServer: { command: "npm run build && npm start", url: "http://localhost:3000", reuseExistingServer: true, timeout: 180_000 },
});
