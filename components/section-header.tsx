type SectionHeaderProps = {
  title: string;
  /** The letter shown as `[W]`. Decorative, so screen readers skip it. */
  label: string;
  /** Lets the section point to its title with aria-labelledby. */
  id?: string;
  /** 1 when it is the title of the whole page. */
  level?: 1 | 2;
};

export function SectionHeader({ title, label, id, level = 2 }: SectionHeaderProps) {
  const Heading = `h${level}` as const;

  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-border pb-2">
      <Heading id={id} className="type-section-title">
        {title}
      </Heading>
      <span aria-hidden="true" className="type-mono-label text-muted">
        [{label}]
      </span>
    </div>
  );
}
