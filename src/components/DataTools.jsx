import { useEffect, useRef, useState } from "react";
import { CircleAlert, Download, FileCheck2, Upload } from "lucide-react";
import { parseCsv, prepareImport, toCsv } from "../csv";
import Button from "./ui/Button";
import Card from "./ui/Card";
import Modal from "./ui/Modal";
const MAX_LISTED = 10;

// Excel needs a byte-order mark to read UTF-8 CSV files correctly; the importer strips it.
const BYTE_ORDER_MARK = String.fromCharCode(0xfeff);

const today = () => {
  const d = new Date();
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()]
    .map((n) => String(n).padStart(2, "0"))
    .join("-");
};

const downloadCsv = (subs) => {
  const blob = new Blob([BYTE_ORDER_MARK + toCsv(subs)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `subscriptions-${today()}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

// Server errors for the import are keyed by item position, e.g. "[2].price".
const describeServerErrors = (fieldErrors, items) =>
  Object.entries(fieldErrors).map(([key, message]) => {
    const match = key.match(/^\[(\d+)\]/);
    const item = match ? items[Number(match[1])] : null;
    return item ? `${item.name}: ${message}` : message;
  });

function PreviewBody({ preview, count, serverErrors, failed }) {
  const alertRef = useRef(null);
  // The dialog body scrolls; make sure a failure message isn't left out of view.
  useEffect(() => {
    if (failed || serverErrors.length > 0) alertRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [failed, serverErrors]);

  if (preview.fatal) {
    return (
      <p className="flex items-start gap-2 text-sm text-danger-soft-fg">
        <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        {preview.fatal}
      </p>
    );
  }
  return (
    <div className="space-y-4 text-sm">
      <div role="alert" ref={alertRef}>
        {failed && (
          <p className="flex items-start gap-2 rounded-lg border border-danger/40 bg-danger-soft p-3 text-danger-soft-fg">
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            Couldn't import the subscriptions. Nothing was saved; try again.
          </p>
        )}
        {serverErrors.length > 0 && (
          <div className="rounded-lg border border-danger/40 bg-danger-soft p-3 text-danger-soft-fg">
            <p className="font-medium">The server rejected the import, so nothing was saved:</p>
            <ul className="mt-1 list-disc pl-5">
              {serverErrors.map((text) => (
                <li key={text}>{text}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <p className="flex items-center gap-2 font-medium text-fg">
        <FileCheck2 className="size-4 shrink-0 text-success" aria-hidden="true" />
        {count === 0
          ? "Nothing to import."
          : `Ready to import ${count} subscription${count === 1 ? "" : "s"}.`}
      </p>

      {preview.duplicates.length > 0 && (
        <p className="text-fg-muted">
          Skipping {preview.duplicates.length} already in your list:{" "}
          {preview.duplicates.slice(0, MAX_LISTED).join(", ")}
          {preview.duplicates.length > MAX_LISTED && ", …"}
        </p>
      )}

      {preview.errors.length > 0 && (
        <div className="rounded-lg border border-warning/40 bg-warning-soft p-3">
          <p className="font-medium text-warning-soft-fg">
            {preview.errors.length} row{preview.errors.length === 1 ? "" : "s"} can't be imported
            and will be skipped:
          </p>
          <ul className="mt-1 list-disc pl-5 text-warning-soft-fg">
            {preview.errors.slice(0, MAX_LISTED).map((e) => (
              <li key={e.row}>
                Row {e.row}: {e.message}
              </li>
            ))}
            {preview.errors.length > MAX_LISTED && (
              <li>and {preview.errors.length - MAX_LISTED} more</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

// Export and import. `onImport(items)` resolves to { ok, fieldErrors } and saves all or
// nothing; the caller confirms success (a toast). The import preview is a dialog.
export default function DataTools({ subs, onImport }) {
  const fileInputRef = useRef(null);
  const importButtonRef = useRef(null);
  const [preview, setPreview] = useState(null);
  const [importing, setImporting] = useState(false);
  const [serverErrors, setServerErrors] = useState([]);
  const [failed, setFailed] = useState(false);

  const chooseFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // so choosing the same file again still triggers a change
    if (!file) return;
    setServerErrors([]);
    setFailed(false);
    // The dialog returns focus to whatever had it when it opened: make that the Import button,
    // not the hidden file input.
    importButtonRef.current?.focus();
    let rows;
    try {
      rows = parseCsv(await file.text());
    } catch {
      setPreview({ fileName: file.name, fatal: "The file couldn't be read." });
      return;
    }
    setPreview({ fileName: file.name, ...prepareImport(rows, subs) });
  };

  const close = () => {
    if (importing) return;
    setPreview(null);
  };

  const confirmImport = async () => {
    setImporting(true);
    setServerErrors([]);
    setFailed(false);
    const result = await onImport(preview.items);
    setImporting(false);
    if (result.ok) setPreview(null);
    else if (result.fieldErrors)
      setServerErrors(describeServerErrors(result.fieldErrors, preview.items));
    else setFailed(true);
  };

  const count = preview?.items?.length ?? 0;
  const canImport = preview && !preview.fatal && count > 0;

  return (
    <Card className="mt-4">
      <div className="flex flex-wrap items-center justify-between gap-4 p-5">
        <p className="max-w-md text-sm text-fg-muted">
          Download everything as a CSV file, or add many subscriptions at once from one. You'll see
          a preview before anything is saved.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => downloadCsv(subs)} disabled={subs.length === 0}>
            <Download aria-hidden="true" />
            Export CSV
          </Button>
          <Button ref={importButtonRef} onClick={() => fileInputRef.current?.click()}>
            <Upload aria-hidden="true" />
            Import CSV
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={chooseFile}
            className="hidden"
            data-testid="csv-file-input"
          />
        </div>
      </div>

      <Modal
        open={Boolean(preview)}
        onClose={close}
        title={preview ? `Import from ${preview.fileName}` : ""}
        footer={
          preview && (
            <>
              <Button variant="ghost" onClick={close} disabled={importing}>
                {/* Not "Close": the dialog's X button already has that name. */}
                {canImport ? "Cancel" : "Done"}
              </Button>
              {canImport && (
                <Button
                  variant="primary"
                  onClick={confirmImport}
                  aria-busy={importing}
                  disabled={importing}
                  data-autofocus
                >
                  {importing ? "Importing…" : `Import ${count}`}
                </Button>
              )}
            </>
          )
        }
      >
        {preview && (
          <PreviewBody
            preview={preview}
            count={count}
            serverErrors={serverErrors}
            failed={failed}
          />
        )}
      </Modal>
    </Card>
  );
}
