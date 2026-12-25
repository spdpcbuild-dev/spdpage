// A proposal of how to put bookmarks in order: by what the links are for, next to each other those that do the same,
// and those by name. Nothing is changed here; the proposal is shown first and can be altered.
import { plain, topicName, topics, whatIs } from "./link-topics";
import { matchingIcons, suggestIcons } from "./section-icons";

const byId = new Map(topics.map((topic) => [topic.id, topic]));
export const NEW = "new:"; // sections that do not exist yet

function namedFor(group, topic) {
  const beginnings = topic.words.split(" ");
  const words = plain(group.name)
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  return words.some((word) =>
    beginnings.some((beginning) => word === beginning || (beginning.length > 2 && word.startsWith(beginning))),
  );
}

const count = (items) => items.reduce((sum, item) => (item ? sum.set(item, (sum.get(item) ?? 0) + 1) : sum), new Map());

// Which section each topic goes to. A section of one's own is used when its name says so, or when most of its links are
// about that topic already; otherwise there is a new one.
function homes(groups, links, free) {
  const result = new Map();
  const taken = new Set();
  const topicsOf = groups.map((_, index) =>
    count(links.filter(({ from }) => from === index).map(({ topic }) => topic)),
  );
  const amounts = count(free.map(({ topic }) => topic));
  const order = topics.filter(({ id }) => amounts.has(id));
  const claim = (fits) =>
    order.forEach((topic) => {
      if (result.has(topic.id)) return;
      const best = groups
        .map((group, index) => ({ index, links: topicsOf[index].get(topic.id) ?? 0, group }))
        .filter(({ index }) => !taken.has(index))
        .filter((item) => fits(topic, item))
        .sort((left, right) => right.links - left.links || left.index - right.index)[0];
      if (!best) return;
      taken.add(best.index);
      result.set(topic.id, best.index);
    });
  claim((topic, { group, links: own }) => own > 0 && namedFor(group, topic));
  claim(
    (topic, { index, links: own }) =>
      own > 1 && own * 2 > links.filter(({ from, topic: known }) => known && from === index).length,
  );
  claim((topic, { group }) => namedFor(group, topic));
  // A new section for a single link would only make the page longer.
  order.forEach(({ id }) => {
    if (!result.has(id) && amounts.get(id) > 1) result.set(id, `${NEW}${id}`);
  });
  return result;
}

export function readLinks(bookmarks) {
  const groups = bookmarks.filter((group) => group.group).map(({ name, path }) => ({ name, index: path[0] }));
  const links = bookmarks
    .filter((group) => group.group)
    .flatMap((group, from) =>
      group.items
        .filter((item) => !item.group)
        .map((item, place) => {
          const found = whatIs({ name: item.name, href: item.main?.href });
          return {
            key: item.path.join("."),
            path: item.path,
            name: item.name,
            href: item.main?.href ?? "",
            from,
            place,
            topic: found?.topic ?? null,
            task: found?.task ?? 0,
          };
        }),
    );
  return { groups, links };
}

// Where each link goes: { key: section }. A section is the number of an own one, or "new:<topic>". Links put somewhere
// by hand, known by their names, stay there.
export function propose({ groups, links }, kept = []) {
  const free = links.filter(({ name }) => !kept.includes(name));
  const places = homes(groups, links, free);
  return Object.fromEntries(
    links.map((link) => [link.key, (free.includes(link) ? places.get(link.topic) : null) ?? link.from]),
  );
}

// An icon for each section that has none: { section: icon }. The name tells first, then what the links are for; two
// sections get the same picture only when there is no other.
export function chooseIcons(sections, iconOf) {
  const used = new Set(sections.map(iconOf).filter(Boolean));
  return Object.fromEntries(
    sections
      .filter((section) => !iconOf(section))
      .map(({ id, name, links }) => {
        const main = [...count(links.map(({ topic }) => topic))].sort((a, b) => b[1] - a[1])[0]?.[0];
        const own = String(id).startsWith(NEW) ? [byId.get(id.slice(NEW.length))?.icon] : [];
        const wanted = [...own, ...matchingIcons(name), byId.get(main)?.icon, ...suggestIcons("")].filter(Boolean);
        const icon = wanted.find((item) => !used.has(item)) ?? wanted[0];
        used.add(icon);
        return [id, icon];
      }),
  );
}

// The sections as they would look, with what is known first and in order, and the rest behind as it stood.
export function arrange({ groups, links }, places, language) {
  const wanted = [
    ...groups.map((group, id) => ({ id, name: group.name, index: group.index, icon: null })),
    ...topics
      .filter(({ id }) => Object.values(places).includes(`${NEW}${id}`))
      .map((topic) => ({ id: `${NEW}${topic.id}`, name: topicName(topic, language), index: null, icon: topic.icon })),
  ];
  const topicOrder = (link) => topics.indexOf(byId.get(link.topic));
  return wanted.map((group) => {
    const inside = links.filter(({ key }) => places[key] === group.id);
    const main = [...count(inside.map(({ topic }) => topic))].sort((a, b) => b[1] - a[1])[0]?.[0];
    const sorted = inside.toSorted((left, right) => {
      const known = Number(!left.topic) - Number(!right.topic);
      if (known) return known;
      if (!left.topic) return left.from - right.from || left.place - right.place;
      return (
        Number(left.topic !== main) - Number(right.topic !== main) ||
        topicOrder(left) - topicOrder(right) ||
        left.task - right.task ||
        left.name.localeCompare(right.name, language)
      );
    });
    return { ...group, links: sorted };
  });
}

// Whether anything would differ from what is there now.
export const isSorted = (arranged) =>
  arranged.every(
    ({ id, links }) => typeof id === "number" && links.every((link, place) => link.from === id && link.place === place),
  );
