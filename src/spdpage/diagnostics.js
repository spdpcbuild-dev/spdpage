// Only these codes cross the boundary between widget data and the report.
export function widgetState({ error, problem, ready, keyDays, loading }) {
  const code = Number(error?.status ?? error?.code ?? (typeof error === "object" ? 0 : error));
  if (problem === "key" || code === 401 || code === 403) return "auth";
  if (problem || error) return "down";
  if (!ready) return loading ? "pending" : "empty";
  if (Number.isFinite(keyDays) && keyDays <= 7) return keyDays < 0 ? "auth" : "expiry";
  return "ok";
}

export function portainerState(counts, error, loading = counts.includes(undefined)) {
  const invalid = counts.find((value) => value !== undefined && !Number.isFinite(value));
  return widgetState({
    error: error || (invalid !== undefined ? invalid || true : null),
    ready: counts.every(Number.isFinite),
    loading,
  });
}

// Of several questions of one tile; each comes with a check that accepts its answer.
export function answersState(answers) {
  const wrong = answers.some(([{ data }, accepted]) => data != null && !accepted(data));
  return widgetState({
    error: answers.map(([{ error }]) => error).find(Boolean) ?? wrong,
    ready: answers.every(([{ data }, accepted]) => data != null && accepted(data)),
    loading: answers.some(([{ data, isLoading }]) => data === undefined && isLoading !== false),
  });
}

export const monitored = ["PSN", "Portainer", "Sonarr", "Radarr", "Lidarr", "Seerr"];

export function diagnosticReport(info, widgets) {
  return {
    version: info.version,
    arch: info.arch,
    uptimeSeconds: info.uptimeSeconds,
    memoryMiB: info.memoryMiB,
    yamlErrors: info.yamlErrors,
    backupAvailable: Boolean(info.lastBackup),
    widgets: widgets
      .filter(
        ({ type, state }) =>
          monitored.includes(type) && ["pending", "empty", "ok", "expiry", "auth", "down"].includes(state),
      )
      .map(({ type, state }) => ({ type, state })),
  };
}
