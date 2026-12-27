// These keys are persisted in alerts.json. Existing notifications stay on after upgrades.
export const hostEvents = ["offline", "cpu", "ram", "temperature", "disk", "smart", "recovery"];
export const discoveryEvents = ["bookmark", "widgetAvailable", "widgetAdded", "converted", "archived", "scanError"];
export const thresholds = { cpu: 90, ram: 90 };
