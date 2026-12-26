import classNames from "classnames";
import Item from "components/bookmarks/item";
import { BookmarkGear, useBookmarkEditing } from "spdpage/components/bookmark-controls";

import { columnMap } from "../../utils/layout/columns";

export default function List({ bookmarks, layout, bookmarksStyle, groupName }) {
  const edit = useBookmarkEditing(Boolean(groupName));
  let classes = layout?.style === "row" ? `grid ${columnMap[layout?.columns]} gap-x-2` : "flex flex-col bookmark-list";
  const style = {};
  if (layout?.iconsOnly || bookmarksStyle === "icons") {
    classes = "grid gap-2 bookmark-list";
    style.gridTemplateColumns = "repeat(auto-fill, minmax(60px, 1fr))";
  }
  return (
    <>
      {groupName && edit.allowed && <BookmarkGear edit={edit} />}
      <ul className={classNames(classes, "mb-2", layout?.header === false ? "" : "mt-3")} style={style}>
        {bookmarks.map((bookmark) => (
          <Item
            key={`${bookmark.name}-${bookmark.href}`}
            bookmark={bookmark}
            groupName={groupName}
            editing={edit.editing}
            iconOnly={layout?.iconsOnly || bookmarksStyle === "icons"}
          />
        ))}
      </ul>
    </>
  );
}
