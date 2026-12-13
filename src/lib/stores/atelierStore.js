/**
 * Spec import path shim: the runes-based store lives in
 * `atelierStore.svelte.js` (Svelte 5 compiles `$state` only in `.svelte.js`
 * modules). This module re-exports the same singleton.
 */
export * from './atelierStore.svelte.js';
