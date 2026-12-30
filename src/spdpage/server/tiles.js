// The tiles with a widget, with their addresses and keys; only for work on the server.
import { servicesFromConfig, servicesFromDocker } from "utils/config/service-helpers";

const flat = (groups) =>
  (groups ?? []).flatMap((group) => [
    ...(group.services ?? []).map((service) => ({ ...service, group: group.name })),
    ...flat(group.groups),
  ]);

export async function tilesWithWidgets() {
  const lists = await Promise.all([servicesFromConfig().catch(() => []), servicesFromDocker().catch(() => [])]);
  const known = new Set();
  return lists
    .flatMap(flat)
    .map((service) => ({ ...service, widgets: [service.widget, ...(service.widgets ?? [])].filter(Boolean) }))
    .filter(({ group, name, widgets }) => {
      const key = JSON.stringify([group, name]);
      return widgets.length > 0 && !known.has(key) && known.add(key);
    });
}
