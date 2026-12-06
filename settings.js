/**
 * Shared, non-secret configuration helpers.
 *
 * API keys are stored in chrome.storage.local by options.js. This file contains
 * defaults and validation only, so it is safe to publish.
 */
var YTD_SETTINGS = (() => {
  const STORAGE_KEY = "subshift_settings";
  // Keys used by earlier versions of the extension (ytd_* / digest_*). When a
  // legacy key still holds data it is copied to its replacement and removed by
  // migrateLegacyStorage(), so existing users keep their settings and notes.
  const LEGACY_STORAGE_KEY_MAP = Object.freeze({
    ytd_settings: STORAGE_KEY,
    ytd_notes: "subshift_notes",
    ytd_options_language: "subshift_options_language",
    ytd_display_language_modes_by_video:
      "subshift_display_language_modes_by_video",
    ytd_transcript_view_state: "subshift_transcript_view_state",
  });
  const LEGACY_CACHE_KEY_PREFIX = "digest_";
  const CACHE_KEY_PREFIX = "subshift_cache_";
  const DEFAULTS = Object.freeze({
    provider: "deepseek",
    aiApiKey: "",
    aiBaseUrl: "https://api.deepseek.com",
    aiModel: "deepseek-v4-flash",
    supadataApiKey: "",
  });

  function isLegacyCustom(input) {
    return !!input && input.provider === "custom";
  }

  function normalize(input = {}) {
    return {
      provider: DEFAULTS.provider,
      aiApiKey: isLegacyCustom(input)
        ? ""
        : typeof input.aiApiKey === "string"
          ? input.aiApiKey.trim()
          : "",
      aiBaseUrl: DEFAULTS.aiBaseUrl,
      aiModel: DEFAULTS.aiModel,
      supadataApiKey:
        typeof input.supadataApiKey === "string"
          ? input.supadataApiKey.trim()
          : "",
    };
  }

  function migrateLegacyCustom(input = {}) {
    return {
      settings: normalize(input),
      migrated: isLegacyCustom(input),
    };
  }

  function chatCompletionsUrl() {
    return `${DEFAULTS.aiBaseUrl}/chat/completions`;
  }

  function canonicalYouTubeUrl(videoId) {
    const normalized = String(videoId || "").trim();
    if (!/^[A-Za-z0-9_-]{6,20}$/.test(normalized)) {
      throw new Error("Invalid YouTube video ID.");
    }
    return `https://www.youtube.com/watch?v=${normalized}`;
  }

  /**
   * Copies any remaining legacy (ytd_* / digest_*) storage entries to their
   * subshift_* replacements and removes the legacy keys. Idempotent; safe to
   * call from the background worker, options, or side panel at startup.
   * Never overwrites a newer value that already exists under the new key.
   *
   * @returns {Promise<boolean>} true when at least one legacy key was migrated
   */
  async function migrateLegacyStorage() {
    if (
      typeof chrome === "undefined" ||
      !chrome.storage ||
      !chrome.storage.local
    ) {
      return false;
    }
    try {
      const all = await chrome.storage.local.get(null);
      const writes = {};
      const removals = [];

      for (const [legacyKey, newKey] of Object.entries(
        LEGACY_STORAGE_KEY_MAP,
      )) {
        if (!Object.prototype.hasOwnProperty.call(all, legacyKey)) continue;
        if (all[newKey] === undefined) writes[newKey] = all[legacyKey];
        removals.push(legacyKey);
      }

      for (const legacyKey of Object.keys(all)) {
        if (!legacyKey.startsWith(LEGACY_CACHE_KEY_PREFIX)) continue;
        const newKey =
          CACHE_KEY_PREFIX + legacyKey.slice(LEGACY_CACHE_KEY_PREFIX.length);
        if (all[newKey] === undefined) writes[newKey] = all[legacyKey];
        removals.push(legacyKey);
      }

      if (Object.keys(writes).length) {
        await chrome.storage.local.set(writes);
      }
      if (removals.length) {
        await chrome.storage.local.remove(removals);
      }
      return removals.length > 0;
    } catch (error) {
      console.warn("[YouTube SubShift] Storage migration skipped:", error);
      return false;
    }
  }

  return {
    STORAGE_KEY,
    LEGACY_STORAGE_KEY_MAP,
    CACHE_KEY_PREFIX,
    LEGACY_CACHE_KEY_PREFIX,
    DEFAULTS,
    isLegacyCustom,
    normalize,
    migrateLegacyCustom,
    migrateLegacyStorage,
    chatCompletionsUrl,
    canonicalYouTubeUrl,
  };
})();

if (typeof module !== "undefined" && module.exports) {
  module.exports = YTD_SETTINGS;
}
