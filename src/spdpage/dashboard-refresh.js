// Configuration changes should update the dashboard data, never reload the document.
export async function refreshDashboardData(router, mutate) {
  await router.replace(router.asPath, undefined, { scroll: false });
  await Promise.all([
    ...["/api/services", "/api/bookmarks", "/api/widgets", "/api/validate"].map((key) => mutate(key)),
    mutate((key) => typeof key === "string" && key.startsWith("/api/spdpage/hosts")),
    // Editor probes still use legacy unversioned addresses. Drop stale results after saving.
    mutate(
      (key) =>
        typeof key === "string" &&
        /^(?:\/api\/spdpage\/(?:extended|netdata)|\/api\/services\/proxy)\?/.test(key) &&
        !new URLSearchParams(key.split("?")[1]).has("revision"),
      undefined,
      { revalidate: true },
    ),
  ]);
}
