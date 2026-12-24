// State shared by the background work and the API routes. Next.js bundles them separately, so a plain module
// variable would exist twice; the process has only one globalThis.
export const shared = (name, create) => {
  globalThis.__spdpage ??= {};
  globalThis.__spdpage[name] ??= create();
  return globalThis.__spdpage[name];
};

// Stands for a saved password or token in what the browser gets.
export const SAVED = "__saved__";
