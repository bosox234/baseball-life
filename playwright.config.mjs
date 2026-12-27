export default {
  testMatch: "mobile.spec.mjs",
  webServer: {
    command: "npm run preview -- --host 127.0.0.1 --port 4175",
    url: "http://127.0.0.1:4175",
  },
  use: { launchOptions: { executablePath: process.env.CHROMIUM } },
  fullyParallel: true,
};
