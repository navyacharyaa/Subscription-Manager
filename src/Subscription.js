import React, { useState, useEffect, useRef } from "react";
import { getSubscriptions, createSubscription, deleteSubscription } from "./api";
import { PieChart, Pie, Cell, Tooltip, Legend } from "recharts";
import {
  daysUntil,
  describeRenewal,
  formatPrice,
  groupSpendByType,
  sumPrices,
  typeKey,
  UNCATEGORIZED,
  validateSubscription,
} from "./utils";

const COLORS = ["#6366f1", "#22c55e", "#f97316", "#ef4444"];
const EMPTY_FORM = { name: "", type: "", price: "", renewalDate: "" };
const ALL_TYPES = "__all__";

const inputStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "10px",
  margin: "4px 0 0",
};
const labelStyle = { display: "block", marginTop: "12px" };
const fieldErrorStyle = { color: "#fca5a5", margin: "4px 0 0", fontSize: "0.9em" };
const bannerStyle = {
  maxWidth: "400px",
  margin: "0 auto 20px",
  padding: "12px",
  borderRadius: "8px",
  background: "#7f1d1d",
  color: "#fee2e2",
};

const Subscription = () => {
  const [subs, setSubs] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [filter, setFilter] = useState(ALL_TYPES);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [confirmingId, setConfirmingId] = useState(null);
  // Card whose Delete button should get focus back after the confirmation is cancelled.
  const returnFocusTo = useRef(null);

  const fetchData = async () => {
    try {
      setSubs(await getSubscriptions());
      setError(null);
    } catch (err) {
      console.error(err);
      setError("Couldn't load subscriptions. Check that the server is running.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const updateField = (field) => (e) => {
    setForm({ ...form, [field]: e.target.value });
    if (formErrors[field]) setFormErrors({ ...formErrors, [field]: undefined });
  };

  const addSub = async (e) => {
    e.preventDefault();
    const errors = validateSubscription(form);
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      await createSubscription({
        name: form.name.trim(),
        type: form.type.trim(),
        price: Number(form.price),
        renewalDate: form.renewalDate || null,
      });
      setForm(EMPTY_FORM);
      setError(null);
      await fetchData();
    } catch (err) {
      console.error(err);
      setError("Couldn't add the subscription. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const cancelDelete = () => {
    returnFocusTo.current = confirmingId;
    setConfirmingId(null);
  };

  const deleteSub = async (id) => {
    setDeletingId(id);
    try {
      await deleteSubscription(id);
      await fetchData();
    } catch (err) {
      console.error(err);
      setError("Couldn't delete the subscription. Please try again.");
    } finally {
      setDeletingId(null);
      setConfirmingId(null);
    }
  };

  const total = sumPrices(subs);

  // One entry per type; drives the chart, the filter options and the type suggestions.
  const typeGroups = groupSpendByType(subs);

  // Fall back to "All" if the selected type no longer exists (e.g. its last subscription was deleted).
  const activeFilter = typeGroups.some((t) => t.key === filter) ? filter : ALL_TYPES;

  const filteredSubs =
    activeFilter === ALL_TYPES ? subs : subs.filter((s) => typeKey(s.type) === activeFilter);

  const fieldProps = (field) => ({
    id: `sub-${field}`,
    value: form[field],
    onChange: updateField(field),
    style: inputStyle,
    "aria-invalid": Boolean(formErrors[field]),
    "aria-describedby": formErrors[field] ? `sub-${field}-error` : undefined,
  });

  const fieldError = (field) =>
    formErrors[field] && (
      <p id={`sub-${field}-error`} style={fieldErrorStyle}>
        {formErrors[field]}
      </p>
    );

  return (
    <div style={{ padding: "20px", background: "#0f172a", color: "white", minHeight: "100vh" }}>
      <h1 style={{ textAlign: "center", color: "#38bdf8" }}>
        <span aria-hidden="true">🚀 </span>Subscription Manager
      </h1>

      <h2 style={{ textAlign: "center" }}>Total: {formatPrice(total)}</h2>

      <div role="alert">
        {error && (
          <div style={bannerStyle}>
            {error}{" "}
            <button type="button" onClick={fetchData}>
              Retry
            </button>
          </div>
        )}
      </div>

      {/* FILTER */}
      <div style={{ textAlign: "center", margin: "20px" }}>
        <label htmlFor="sub-filter">Filter by type: </label>
        <select
          id="sub-filter"
          value={activeFilter}
          onChange={(e) => setFilter(e.target.value)}
          disabled={typeGroups.length === 0}
        >
          <option value={ALL_TYPES}>All ({subs.length})</option>
          {typeGroups.map((t) => (
            <option key={t.key} value={t.key}>
              {t.name} ({t.count})
            </option>
          ))}
        </select>
      </div>

      {/* FORM */}
      <form onSubmit={addSub} noValidate style={{ maxWidth: "400px", margin: "auto" }}>
        <label htmlFor="sub-name" style={labelStyle}>
          Name
        </label>
        <input {...fieldProps("name")} required autoComplete="off" />
        {fieldError("name")}

        <label htmlFor="sub-type" style={labelStyle}>
          Type
        </label>
        <input
          {...fieldProps("type")}
          required
          list="sub-type-options"
          autoComplete="off"
          placeholder="e.g. OTT, Music, Gaming"
        />
        <datalist id="sub-type-options">
          {typeGroups
            .filter((t) => t.key)
            .map((t) => (
              <option key={t.key} value={t.name} />
            ))}
        </datalist>
        {fieldError("type")}

        <label htmlFor="sub-price" style={labelStyle}>
          Price (₹)
        </label>
        <input
          {...fieldProps("price")}
          type="number"
          inputMode="decimal"
          min="0"
          step="0.01"
          required
        />
        {fieldError("price")}

        <label htmlFor="sub-renewalDate" style={labelStyle}>
          Renewal date
        </label>
        <input {...fieldProps("renewalDate")} type="date" />
        {fieldError("renewalDate")}

        <button
          type="submit"
          disabled={submitting}
          style={{
            ...inputStyle,
            marginTop: "16px",
            background: "#38bdf8",
            cursor: submitting ? "wait" : "pointer",
          }}
        >
          {submitting ? "Adding…" : "Add"}
        </button>
      </form>

      {loading ? (
        <p role="status" style={{ textAlign: "center", marginTop: "30px" }}>
          Loading subscriptions…
        </p>
      ) : subs.length === 0 ? (
        !error && (
          <p style={{ textAlign: "center", marginTop: "30px", color: "#cbd5e1" }}>
            No subscriptions yet. Add your first one above.
          </p>
        )
      ) : (
        <>
          {/* CHART */}
          <div style={{ display: "flex", justifyContent: "center", marginTop: "30px" }}>
            <PieChart width={300} height={300}>
              <Pie data={typeGroups} dataKey="value" nameKey="name" outerRadius={100}>
                {typeGroups.map((entry, index) => (
                  <Cell key={entry.key} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => formatPrice(value)} />
              <Legend />
            </PieChart>
          </div>

          {/* CARDS */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
              gap: "20px",
              marginTop: "30px",
            }}
          >
            {filteredSubs.map((s) => {
              const days = daysUntil(s.renewalDate);
              const urgent = days !== null && days <= 3;

              return (
                <div
                  key={s.id}
                  style={{
                    background: urgent ? "#7f1d1d" : "#1e293b",
                    padding: "20px",
                    borderRadius: "10px",
                    transition: "0.3s",
                  }}
                >
                  <h2>{s.name}</h2>
                  <p>{s.type?.trim() || UNCATEGORIZED}</p>
                  <p>{formatPrice(s.price)}</p>
                  {s.renewalDate && (
                    <p>
                      <span aria-hidden="true">📅 </span>
                      {s.renewalDate}
                    </p>
                  )}

                  <p
                    style={{
                      color: urgent ? "#fecaca" : "#86efac",
                      fontWeight: urgent ? "bold" : "normal",
                    }}
                  >
                    {urgent && <span aria-hidden="true">⚠ </span>}
                    {describeRenewal(days)}
                  </p>

                  {confirmingId === s.id ? (
                    <div
                      role="group"
                      aria-label={`Confirm deleting ${s.name}`}
                      onKeyDown={(e) => e.key === "Escape" && deletingId !== s.id && cancelDelete()}
                    >
                      <p style={{ margin: "0 0 8px" }}>Delete {s.name}?</p>
                      <button
                        type="button"
                        onClick={() => deleteSub(s.id)}
                        disabled={deletingId === s.id}
                        style={{ color: "#b91c1c", marginRight: "8px" }}
                      >
                        {deletingId === s.id ? "Deleting…" : "Yes, delete"}
                      </button>
                      <button
                        type="button"
                        onClick={cancelDelete}
                        disabled={deletingId === s.id}
                        autoFocus
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmingId(s.id)}
                      aria-label={`Delete ${s.name}`}
                      style={{ color: "#b91c1c" }}
                      ref={(el) => {
                        if (el && returnFocusTo.current === s.id) {
                          returnFocusTo.current = null;
                          el.focus();
                        }
                      }}
                    >
                      Delete
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};

export default Subscription;
