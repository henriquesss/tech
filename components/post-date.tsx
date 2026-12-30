/** "2026-11-14" as "14.11.26", which machines can still read in full. */
export function PostDate({ date }: { date: string }) {
  return <time dateTime={date}>{date.slice(2).split("-").reverse().join(".")}</time>;
}
