import { useState } from "react";
import { Bell, Download, Plus, Trash2 } from "lucide-react";
import { THEME_PREFERENCES, useTheme } from "../hooks/useTheme";
import Avatar from "../components/ui/Avatar";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import { Field, Input, Select } from "../components/ui/Field";
import Modal from "../components/ui/Modal";
import Skeleton from "../components/ui/Skeleton";
import { useToast } from "../components/ui/useToast";

// Development-only gallery of the UI building blocks (open /?ui-preview). Not in production.

const SWATCHES = [
  ["canvas", "bg-canvas"],
  ["surface", "bg-surface"],
  ["subtle", "bg-subtle"],
  ["line", "bg-line"],
  ["primary", "bg-primary"],
  ["primary-soft", "bg-primary-soft"],
  ["secondary", "bg-secondary"],
  ["accent", "bg-accent"],
  ["success", "bg-success"],
  ["warning", "bg-warning"],
  ["danger", "bg-danger"],
  ["fg", "bg-fg"],
  ["fg-muted", "bg-fg-muted"],
];

function Section({ title, children }) {
  return (
    <Card title={title} id={title.toLowerCase().replace(/\W+/g, "-")}>
      <div className="p-5">{children}</div>
    </Card>
  );
}

export default function UiPreview() {
  const { preference, theme, setPreference } = useTheme();
  const toast = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  return (
    <div className="min-h-screen bg-canvas text-fg">
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-primary">Development preview</p>
            <h1 className="text-2xl font-semibold tracking-tight">UI building blocks</h1>
            <p className="mt-1 text-sm text-fg-muted">
              Showing the {theme} theme (preference: {preference}).
            </p>
          </div>
          <div role="group" aria-label="Theme" className="flex gap-1 rounded-lg bg-subtle p-1">
            {THEME_PREFERENCES.map((p) => (
              <Button
                key={p}
                size="sm"
                variant={preference === p ? "secondary" : "ghost"}
                aria-pressed={preference === p}
                onClick={() => setPreference(p)}
                className="capitalize"
              >
                {p}
              </Button>
            ))}
          </div>
        </header>

        <Section title="Colour tokens">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {SWATCHES.map(([label, cls]) => (
              <li key={label} className="overflow-hidden rounded-lg border border-line">
                <div className={`h-12 ${cls}`} />
                <p className="px-2 py-1.5 text-xs text-fg-muted">{label}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Typography">
          <div className="space-y-3">
            <p className="text-3xl font-semibold tracking-tight tabular-nums">₹1,24,999.00</p>
            <p className="text-2xl font-semibold tracking-tight">Page title</p>
            <p className="text-lg font-semibold">Section title</p>
            <p className="text-sm">Body text explains things in plain words.</p>
            <p className="text-sm font-medium">Label</p>
            <p className="text-xs text-fg-subtle">Caption and metadata</p>
            <div className="grid max-w-xs grid-cols-2 gap-x-6 text-sm tabular-nums">
              <span className="text-fg-muted">Netflix</span>
              <span className="text-right">₹649.00</span>
              <span className="text-fg-muted">Prime Video</span>
              <span className="text-right">₹1,499.00</span>
              <span className="text-fg-muted">Spotify</span>
              <span className="text-right">₹119.00</span>
            </div>
          </div>
        </Section>

        <Section title="Buttons">
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary">
              <Plus aria-hidden="true" />
              Add subscription
            </Button>
            <Button>
              <Download aria-hidden="true" />
              Export CSV
            </Button>
            <Button variant="ghost">Cancel</Button>
            <Button variant="danger">
              <Trash2 aria-hidden="true" />
              Delete
            </Button>
            <Button size="sm">Small</Button>
            <Button size="icon" variant="ghost" aria-label="Notifications">
              <Bell aria-hidden="true" />
            </Button>
            <Button variant="primary" disabled>
              Disabled
            </Button>
          </div>
        </Section>

        <Section title="Badges and avatars">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="success">Active</Badge>
            <Badge tone="warning">Paused</Badge>
            <Badge tone="neutral">Cancelled</Badge>
            <Badge tone="danger">Renews tomorrow</Badge>
            <Badge tone="primary">Yearly</Badge>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {["Netflix", "Spotify", "Prime Video", "iCloud", "YouTube Premium", "Xbox"].map((n) => (
              <span key={n} className="flex items-center gap-2 text-sm">
                <Avatar name={n} /> {n}
              </span>
            ))}
          </div>
        </Section>

        <Section title="Form fields">
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              setError(name.trim() ? "" : "Name is required");
            }}
            className="grid max-w-xl gap-4 sm:grid-cols-2"
          >
            <Field label="Name" htmlFor="pv-name" error={error} errorId="pv-name-error">
              <Input
                id="pv-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Netflix"
                aria-invalid={Boolean(error)}
                aria-describedby={error ? "pv-name-error" : undefined}
              />
            </Field>
            <Field label="Billed" htmlFor="pv-cycle">
              <Select id="pv-cycle">
                <option>Monthly</option>
                <option>Yearly</option>
              </Select>
            </Field>
            <Field label="Renewal date" htmlFor="pv-date" hint="Optional">
              <Input id="pv-date" type="date" />
            </Field>
            <Field label="Disabled" htmlFor="pv-disabled">
              <Input id="pv-disabled" disabled value="Read only" />
            </Field>
            <div className="sm:col-span-2">
              <Button type="submit" variant="primary">
                Validate
              </Button>
            </div>
          </form>
        </Section>

        <Section title="Modal and toasts">
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => setModalOpen(true)}>Open modal</Button>
            <Button onClick={() => toast("Subscription added")}>Success toast</Button>
            <Button onClick={() => toast("Couldn't save your changes. Try again.", "error")}>
              Error toast
            </Button>
            <Button onClick={() => toast("3 subscriptions renew this week", "info")}>
              Info toast
            </Button>
          </div>
          <Modal
            open={modalOpen}
            onClose={() => setModalOpen(false)}
            title="Delete Netflix?"
            description="This removes it from your list. You can't undo this."
            size="sm"
            footer={
              <>
                <Button variant="ghost" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button
                  variant="danger"
                  onClick={() => {
                    setModalOpen(false);
                    toast("Netflix deleted");
                  }}
                >
                  Delete
                </Button>
              </>
            }
          >
            <p className="text-sm text-fg-muted">Modal body content goes here.</p>
          </Modal>
        </Section>

        <Section title="Loading skeletons">
          <div className="space-y-3" role="status">
            <span className="sr-only">Loading subscriptions…</span>
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="size-10 rounded-lg" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3.5 w-1/3" />
                  <Skeleton className="h-3 w-1/5" />
                </div>
                <Skeleton className="h-4 w-20" />
              </div>
            ))}
          </div>
        </Section>
      </div>
    </div>
  );
}
