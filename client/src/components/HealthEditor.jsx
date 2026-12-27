import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { api } from "../services/api";
import { localDate } from "../utils/alarms";
import { useApp } from "../context/App";
export const labels = {
  vaccinations: "Vaccination",
  medications: "Medication",
  weights: "Weight",
};
const fields = {
  vaccinations: [
    ["name", "Vaccine name", true],
    ["administeredDate", "Administered", true],
    ["nextDueDate", "Next due"],
    ["vetName", "Veterinarian"],
    ["clinic", "Clinic"],
    ["batchNumber", "Batch number"],
    ["notes", "Notes"],
  ],
  medications: [
    ["name", "Medication name", true],
    ["dosage", "Dosage", true],
    ["frequency", "Frequency", true],
    ["startDate", "Start date", true],
    ["endDate", "End date"],
    ["prescribedBy", "Prescribed by"],
    ["instructions", "Instructions"],
  ],
  weights: [
    ["weightKg", "Weight (kg)", true],
    ["recordedDate", "Recorded date", true],
    ["notes", "Notes"],
  ],
};
export default function HealthEditor({ entry, scope, close, saved }) {
  const { pets } = useApp();
  const dialog = useRef();
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const { type, row = {}, remove } = entry;
  const path = "/" + type + (row._id ? "/" + row._id : "");
  const action = remove
    ? "Delete"
    : row._id
      ? "Edit"
      : type === "weights"
        ? "Log"
        : "Add";
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const form = new FormData(e.target);
    const body = Object.fromEntries(form);
    if (type === "medications") body.isActive = form.has("isActive");
    setBusy(true);
    try {
      if (remove) await api.delete(path);
      else if (row._id) await api.patch(path, body);
      else await api.post(path, body);
      saved(
        type,
        row.petId || body.petId,
        remove ? "Record deleted" : "Record saved",
      );
    } catch (err) {
      setBusy(false);
      setError(err.response?.data?.message || err.message);
    }
  }
  return (
    <dialog
      ref={dialog}
      onCancel={close}
      className="panel m-auto w-[min(94%,540px)] backdrop:bg-stone-900/40"
    >
      <form onSubmit={submit} className="p-6 grid grid-cols-2 gap-x-4 gap-y-2">
        <div className="col-span-full flex justify-between mb-3">
          <h3>
            {action} {labels[type]}
          </h3>
          <button type="button" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {remove ? (
          <p className="col-span-full">
            Permanently remove{" "}
            {row.name || row.weightKg + " kg on " + row.recordedDate} for{" "}
            {pets.find((p) => p._id === row.petId)?.name}?
          </p>
        ) : (
          <>
            <label className="col-span-full">
              Pet
              <select
                name="petId"
                defaultValue={row.petId || scope || pets[0]._id}
              >
                {pets
                  .filter(
                    (p) =>
                      !(row.petId || scope) || p._id === (row.petId || scope),
                  )
                  .map((p) => (
                    <option value={p._id} key={p._id}>
                      {p.name}
                    </option>
                  ))}
              </select>
            </label>
            {fields[type].map(([name, label, required]) => {
              const date = name.endsWith("Date"),
                weight = name === "weightKg",
                area = ["notes", "instructions"].includes(name);
              return (
                <label
                  key={name}
                  className={area || name === "name" ? "col-span-full" : ""}
                >
                  {label}
                  {required ? " *" : ""}
                  {area ? (
                    <textarea name={name} defaultValue={row[name]} />
                  ) : (
                    <input
                      name={name}
                      type={date ? "date" : weight ? "number" : "text"}
                      required={required}
                      step={weight ? "any" : undefined}
                      min={weight ? "0.01" : undefined}
                      defaultValue={
                        row[name] ?? (date && required ? localDate() : "")
                      }
                    />
                  )}
                </label>
              );
            })}
            {type === "medications" && (
              <label className="inline-check col-span-full">
                <input
                  name="isActive"
                  type="checkbox"
                  defaultChecked={row.isActive ?? true}
                />
                Active course
              </label>
            )}
          </>
        )}
        {error && (
          <p role="alert" className="danger col-span-full">
            {error}
          </p>
        )}
        <div className="col-span-full flex justify-end items-center gap-5 mt-4">
          <button type="button" onClick={close}>
            Cancel
          </button>
          <button disabled={busy} className={remove ? "danger" : "btn small"}>
            {busy ? "Saving…" : remove ? "Delete" : "Save " + labels[type]}
          </button>
        </div>
      </form>
    </dialog>
  );
}
