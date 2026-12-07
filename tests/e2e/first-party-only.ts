import type { Page } from "@playwright/test";

// These interactive planning journeys have no third-party prerequisites.
// Isolate them from optional fonts/CDNs; legacy PDF/report acceptance still
// exercises its own real asset and rendering dependencies.
export async function blockThirdPartyAssets(page: Page, baseURL?: string) {
    if (!baseURL) throw new Error("The test fixture requires a configured app origin.");
    const origin = new URL(baseURL).origin;
    await page.route(url => ["http:", "https:"].includes(url.protocol) && url.origin !== origin,
        route => route.abort("blockedbyclient"));
}
