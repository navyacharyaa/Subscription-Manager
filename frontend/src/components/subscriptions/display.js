import { CirclePause, CirclePlay, Pencil, RotateCcw, Trash2, XCircle } from "lucide-react";
import {
  billingPeriodOf,
  daysUntilRenewal,
  describeRenewal,
  isUrgent,
  nextRenewalDate,
  parseLocalDate,
  statusOf,
} from "../../utils";

// Presentation shared by the table rows and the mobile cards, so both say the same thing.

export const STATUS_BADGES = {
  ACTIVE: { tone: "success", label: "Active" },
  PAUSED: { tone: "warning", label: "Paused" },
  CANCELLED: { tone: "neutral", label: "Cancelled" },
};

const INACTIVE_NOTES = {
  PAUSED: "Won't renew until resumed",
  CANCELLED: "No further charges",
};

const sameYearFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" });
const otherYearFormat = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

// Next renewal as shown in the list: a date ("16 Oct", or "1 Feb 2027" in another year), a
// relative description, and whether it's urgent. Paused and cancelled ones don't renew.
export const renewalInfo = (sub, today = new Date()) => {
  const status = statusOf(sub);
  if (status !== "ACTIVE") return { date: null, text: INACTIVE_NOTES[status], urgent: false };
  const days = daysUntilRenewal(sub, today);
  const next = parseLocalDate(nextRenewalDate(sub, today));
  const format = next?.getFullYear() === today.getFullYear() ? sameYearFormat : otherYearFormat;
  return {
    date: next ? format.format(next) : null,
    text: describeRenewal(days),
    urgent: isUrgent(days),
  };
};

export const periodLabel = (sub) => (billingPeriodOf(sub) === "year" ? "per year" : "per month");

// The id of a subscription's actions button, so focus can be returned to it.
export const actionsButtonId = (sub) => `sub-actions-${sub.id}`;

// Actions menu items for a subscription. `actions` = { onEdit, onDelete, onStatus }.
export const menuItemsFor = (sub, { onEdit, onDelete, onStatus }) => {
  const status = statusOf(sub);
  return [
    { label: "Edit", icon: Pencil, onSelect: () => onEdit(sub) },
    status === "ACTIVE" && {
      label: "Pause",
      icon: CirclePause,
      onSelect: () => onStatus(sub, "PAUSED"),
    },
    status === "PAUSED" && {
      label: "Resume",
      icon: CirclePlay,
      onSelect: () => onStatus(sub, "ACTIVE"),
    },
    status === "CANCELLED"
      ? { label: "Reactivate", icon: RotateCcw, onSelect: () => onStatus(sub, "ACTIVE") }
      : { label: "Mark as cancelled", icon: XCircle, onSelect: () => onStatus(sub, "CANCELLED") },
    { label: "Delete", icon: Trash2, danger: true, onSelect: () => onDelete(sub) },
  ].filter(Boolean);
};
