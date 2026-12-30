import { mainId } from "@/components/main";

/** The first thing keyboard users reach. Invisible until it has focus. */
export function SkipLink({ label }: { label: string }) {
  return (
    <a
      href={`#${mainId}`}
      className="fixed top-4 left-4 z-10 rounded-full bg-inverse-bg px-4 py-1.5 type-body font-medium text-inverse-text not-focus:sr-only"
    >
      {label}
    </a>
  );
}
