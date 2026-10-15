import { CalendarDays } from "lucide-react";
import { UNCATEGORIZED, formatPrice, monthlyCost, statusOf } from "../../utils";
import Avatar from "../ui/Avatar";
import Badge from "../ui/Badge";
import Menu from "../ui/Menu";
import { cn } from "../ui/cn";
import { STATUS_BADGES, actionsButtonId, menuItemsFor, periodLabel, renewalInfo } from "./display";

// One subscription as a card (narrow screens). `actions` = { onEdit, onDelete, onStatus }.
export default function SubscriptionCard({ subscription: s, actions }) {
  const status = statusOf(s);
  const badge = STATUS_BADGES[status];
  const renewal = renewalInfo(s);
  const headingId = `sub-${s.id}-name`;

  return (
    <article
      aria-labelledby={headingId}
      className={cn(
        "rounded-xl border bg-surface p-4 shadow-card",
        renewal.urgent ? "border-danger/40" : "border-line",
        status !== "ACTIVE" && "border-dashed",
      )}
    >
      <div className="flex items-start gap-3">
        <Avatar name={s.name} />
        <div className="min-w-0 flex-1">
          <h3 id={headingId} className="truncate text-base font-semibold text-fg">
            {s.name}
          </h3>
          <p className="truncate text-sm text-fg-muted">{s.type?.trim() || UNCATEGORIZED}</p>
        </div>
        <Menu
          id={actionsButtonId(s)}
          label={`Actions for ${s.name}`}
          items={menuItemsFor(s, actions)}
        />
      </div>

      <div className="mt-4 flex items-end justify-between gap-3">
        <div>
          <p
            className={cn(
              "text-lg font-semibold text-fg tabular-nums",
              status === "CANCELLED" && "line-through",
            )}
          >
            {formatPrice(s.price)}
          </p>
          <p className="text-xs text-fg-muted">
            {periodLabel(s)}
            {periodLabel(s) === "per year" && ` · ${formatPrice(monthlyCost(s))}/mo`}
          </p>
        </div>
        <Badge tone={badge.tone}>{badge.label}</Badge>
      </div>

      <p
        className={cn(
          "mt-3 flex items-center gap-1.5 border-t border-line pt-3 text-sm",
          renewal.urgent ? "font-semibold text-danger-soft-fg" : "text-fg-muted",
        )}
      >
        <CalendarDays className="size-4 shrink-0" aria-hidden="true" />
        {renewal.date && <span className="text-fg">{renewal.date}</span>}
        {renewal.date && <span aria-hidden="true">·</span>}
        {renewal.text}
      </p>
    </article>
  );
}
