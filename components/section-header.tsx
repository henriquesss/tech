type SectionHeaderProps = {
  title: string;
  /** The letter shown as `[W]`. Decorative, so screen readers skip it. */
  label: string;
  /** Lets the section point to its title with aria-labelledby. */
  id?: string;
};

export function SectionHeader({ title, label, id }: SectionHeaderProps) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-border pb-2">
      <h2 id={id} className="type-section-title">
        {title}
      </h2>
      <span aria-hidden="true" className="type-mono-label text-muted">
        [{label}]
      </span>
    </div>
  );
}
