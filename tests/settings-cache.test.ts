import assert from "node:assert/strict";
import test from "node:test";
import { fetchSettingsCached } from "../src/lib/settings-cache";

test("refreshes cached site settings before returning them", async () => {
  const cachedEntry = JSON.stringify({
    data: { socialLinks: [{ platform: "instagram", url: "https://instagram.com/old" }] },
    expiresAt: Date.now() + 60_000,
  });
  const storage = {
    getItem: () => cachedEntry,
    setItem: () => undefined,
    removeItem: () => undefined,
  };
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: { localStorage: storage },
  });
  let requests = 0;

  try {
    const settings = await fetchSettingsCached(async () => {
      requests += 1;
      return new Response(JSON.stringify({
        socialLinks: [{ platform: "tiktok", url: "https://www.tiktok.com/@transferfortaleza" }],
      }));
    });

    assert.equal(requests, 1);
    assert.deepEqual(settings, {
      socialLinks: [{ platform: "tiktok", url: "https://www.tiktok.com/@transferfortaleza" }],
    });
  } finally {
    if (previousWindow) {
      Object.defineProperty(globalThis, "window", previousWindow);
    } else {
      delete (globalThis as { window?: unknown }).window;
    }
  }
});
