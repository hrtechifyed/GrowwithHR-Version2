import { defineConfig, devices } from "@playwright/test";
import base from "./playwright.config";

export default defineConfig({
    ...base,
    testMatch: ["founder-toolkit", "decision-review", "decision-scenario-studio", "global-strategy",
        "global-work-design", "global-board-readiness", "india-policy-boundary", "guided-hero", "navigation-first-paint", "site-brand", "site-help", "public-help-integration"].map(name => `**/${name}.spec.ts`),
    retries: 0,
    projects: [
        { name: "mobile-webkit", use: { ...devices["iPhone 13"], browserName: "webkit" } }
    ]
});
