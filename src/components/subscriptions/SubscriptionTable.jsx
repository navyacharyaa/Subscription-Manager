import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { UNCATEGORIZED, formatPrice, monthlyCost, statusOf } from "../../utils";
import Avatar from "../ui/Avatar";
import Badge from "../ui/Badge";
import Menu from "../ui/Menu";
import { cn } from "../ui/cn";
import { STATUS_BADGES, actionsButtonId, menuItemsFor, periodLabel, renewalInfo } from "./display";

// Sortable columns map onto the existing sort options. Price toggles high/low.
const COLUMN_SORT = {
  name: { asc: "name" },
  price: { desc: "price-desc", asc: "price-asc" },
  renewal: { asc: "renewal" },
};

const ariaSortFor = (column, sortBy) => {
  const s = COLUMN_SORT[column];
  if (s.asc === sortBy) return "ascending";
  if (s.desc === sortBy) return "descending";
  return "none";
};

function SortHeader({ column, label, sortBy, onSort, className }) {
  const sort = ariaSortFor(column, sortBy);
  const next =
    column === "price"
      ? sortBy === "price-desc"
        ? "price-asc"
        : "price-desc"
      : COLUMN_SORT[column].asc;
  const Icon = sort === "ascending" ? ArrowUp : sort === "descending" ? ArrowDown : ArrowUpDown;
  return (
    <th scope="col" aria-sort={sort} className={cn("px-4 py-3 font-medium", className)}>
      <button
        type="button"
        onClick={() => onSort(next)}
        className={cn(
          "-mx-1.5 inline-flex cursor-pointer items-center gap-1.5 rounded-md px-1.5 py-0.5 transition-colors hover:bg-subtle hover:text-fg",
          sort !== "none" && "text-fg",
        )}
      >
        {label}
        <Icon className={cn("size-3.5", sort === "none" && "opacity-60")} aria-hidden="true" />
      </button>
    </th>
  );
}

// The subscriptions as a table (wider screens). `actions` = { onEdit, onDelete, onStatus }.
export default function SubscriptionTable({ subs, sortBy, onSort, actions }) {
  return (
    <div className="rounded-xl border border-line bg-surface shadow-card">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Your subscriptions</caption>
        <thead className="border-b border-line text-xs text-fg-muted">
          <tr>
            <SortHeader column="name" label="Subscription" sortBy={sortBy} onSort={onSort} />
            <SortHeader column="price" label="Price" sortBy={sortBy} onSort={onSort} />
            <SortHeader column="renewal" label="Next renewal" sortBy={sortBy} onSort={onSort} />
            <th scope="col" className="px-4 py-3 font-medium">
              Status
            </th>
            <th scope="col" className="w-14 px-4 py-3">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {subs.map((s) => {
            const status = statusOf(s);
            const badge = STATUS_BADGES[status];
            const renewal = renewalInfo(s);
            const cancelled = status === "CANCELLED";
            return (
              <tr
                key={s.id}
                className={cn(
                  "transition-colors duration-150 hover:bg-subtle/60",
                  renewal.urgent && "bg-danger-soft/50",
                )}
              >
                <th scope="row" className="px-4 py-3 font-normal">
                  <div className="flex items-center gap-3">
                    <Avatar name={s.name} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate font-medium text-fg">{s.name}</p>
                      <p className="truncate text-xs text-fg-muted">
                        {s.type?.trim() || UNCATEGORIZED}
                      </p>
                    </div>
                  </div>
                </th>
                <td className="px-4 py-3 whitespace-nowrap">
                  <p
                    className={cn("font-medium text-fg tabular-nums", cancelled && "line-through")}
                  >
                    {formatPrice(s.price)}
                  </p>
                  <p className="text-xs text-fg-muted">
                    {periodLabel(s)}
                    {periodLabel(s) === "per year" && ` · ${formatPrice(monthlyCost(s))}/mo`}
                  </p>
                </td>
                <td className="px-4 py-3">
                  {renewal.date && <p className="text-fg">{renewal.date}</p>}
                  <p
                    className={cn(
                      "text-xs",
                      renewal.urgent ? "font-semibold text-danger-soft-fg" : "text-fg-muted",
                    )}
                  >
                    {renewal.text}
                  </p>
                </td>
                <td className="px-4 py-3">
                  <Badge tone={badge.tone}>{badge.label}</Badge>
                </td>
                <td className="px-4 py-3 text-right">
                  <Menu
                    id={actionsButtonId(s)}
                    label={`Actions for ${s.name}`}
                    items={menuItemsFor(s, actions)}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
