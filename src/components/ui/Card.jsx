import { cn } from "./cn";

// A surface panel. With `title`, renders a header (title, optional description and action)
// and labels the section by it, so screen-reader users can navigate between cards.
export default function Card({
  title,
  description,
  action,
  as: Tag = "section",
  className,
  children,
  id,
}) {
  const headingId = id ? `${id}-title` : undefined;
  return (
    <Tag
      id={id}
      aria-labelledby={title && headingId ? headingId : undefined}
      className={cn("rounded-xl border border-line bg-surface shadow-card", className)}
    >
      {title && (
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            <h2 id={headingId} className="text-base font-semibold text-fg">
              {title}
            </h2>
            {description && <p className="mt-0.5 text-sm text-fg-muted">{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </Tag>
  );
}
