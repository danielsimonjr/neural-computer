// SPDX-License-Identifier: Apache-2.0

/**
 * Caps for catalog strings and staging-bound input. Unbounded LLM-emitted
 * or user-pasted strings otherwise become unbounded IntentEvent snapshots
 * and observer JSON (see docs/audits NC-016).
 */
export const NC_FIELD_ID_MAX_LENGTH = 128;
/**
 * Max characters of one catalog string value.
 * The catalog schema rejects a longer value. A text field cuts typed or pasted
 * text to this length.
 */
export const NC_STRING_MAX_LENGTH = 8192;
/**
 * Max keys in the `params` of a Button action.
 * The catalog schema rejects an action that has more keys.
 */
export const NC_ACTION_PARAM_MAX_KEYS = 32;
/** Max staging field ids on a single IntentEvent snapshot. */
export const NC_STAGING_MAX_FIELDS = 64;
/** Max JSON.stringify byte length of staging_snapshot + action_params. */
export const NC_SNAPSHOT_MAX_BYTES = 256 * 1024;
/** Max options on a Select component. */
export const NC_SELECT_MAX_OPTIONS = 64;
/** Max characters of a durable_write path (including slashes). */
export const NC_DURABLE_PATH_MAX_LENGTH = 256;
/** Max non-empty segments in a durable_write path. */
export const NC_DURABLE_PATH_MAX_SEGMENTS = 16;
/** Max JSON.stringify bytes of a durable_write value. */
export const NC_DURABLE_VALUE_MAX_BYTES = 64 * 1024;

/** Consecutive observer failures before the runtime logs a stale warning. */
export const NC_OBSERVER_STALE_THRESHOLD = 3;

/**
 * The action names that a Button of the starter catalog can fire.
 * The name `submit_form` flushes the staging buffer as an intent. The name
 * `cancel` ends the intent. The catalog schema rejects any other name.
 */
export const NC_STARTER_ACTIONS = ["submit_form", "cancel"] as const;
/** The action names that the starter catalog allows on a Button. */
export type NCStarterActionName = (typeof NC_STARTER_ACTIONS)[number];

/**
 * Names that no field id, durable path segment or action param key can use.
 * Each name gives access to `Object.prototype`. `isSafeFieldId`,
 * `isSafeDurablePath` and the catalog schema refuse these names.
 */
export const NC_RESERVED_FIELD_IDS: ReadonlySet<string> = new Set([
  "__proto__",
  "constructor",
  "prototype",
]);
