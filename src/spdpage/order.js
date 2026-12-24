// The order of sections on the page: names in the layout first, then the rest as they stand in their files.
export function displayOrder(data) {
  const names = [...data.services, ...data.bookmarks].map((group) => group.name);
  return [...new Set([...data.order.filter((name) => names.includes(name)), ...names])];
}
