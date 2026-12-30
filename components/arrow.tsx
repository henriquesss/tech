/** Moves up and right when the link or button around it (`group/link`) is hovered or focused. */
export function Arrow() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="size-3.5 shrink-0 transition-[transform] duration-200 ease-out motion-safe:group-hover/link:transform-[translate(2px,-2px)] motion-safe:group-focus-visible/link:transform-[translate(2px,-2px)]"
    >
      <path d="M5 19 19 5M7 5h12v12" />
    </svg>
  );
}
