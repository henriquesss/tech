import { Row } from "@/components/row";
import type { ListedPost } from "@/lib/post-list";

/** "2026-11-14" as "14.11.26". */
const shortDate = (date: string) => date.slice(2).split("-").reverse().join(".");

/** Posts as rows, in the given order. One in the other language shows its tag before the date. */
export function PostRows({ posts }: { posts: ListedPost[] }) {
  return (
    <ul className="mt-4">
      {posts.map(({ slug, locale, title, date, href, tag }) => (
        <Row
          key={slug}
          icon={<PostIcon />}
          title={tag ? <span lang={locale}>{title}</span> : title}
          label={
            <>
              {tag && <span className="text-text">{tag}</span>}
              <time dateTime={date}>{shortDate(date)}</time>
            </>
          }
          href={href}
          hrefLang={tag && locale}
        />
      ))}
    </ul>
  );
}

/** A page with lines of text. */
function PostIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-3.5"
    >
      <path d="M3 3h18v18H3ZM7 8h10M7 12h10M7 16h6" />
    </svg>
  );
}
