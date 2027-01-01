// Explicit modes are preferred; old YAML with a login or password keeps authenticated access.
export function dozzleAuthMode({ authMode, username, password }) {
  if (authMode === "none" || authMode === "simple") return authMode;
  return username || password ? "simple" : "none";
}
