import { useRef, useEffect, useState } from "react";
import { X } from "lucide-react";
import { useApp } from "../context/App";
import { localDate } from "../utils/alarms";
import { api } from "../services/api";
export const categories = [
  "Feeding",
  "Walk",
  "Medication",
  "Grooming",
  "Vet",
  "Other",
];
export const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export default function ScheduleEditor({ entry, petId, close, updated }) {
  const { pets, toast } = useApp();
  const dialog = useRef();
  const [error, setError] = useState("");
  const [repeat, setRepeat] = useState(entry.repeat || "DAILY"),
    [saving, setSaving] = useState(false);
  const meal = entry.itemType === "meal",
    noun = meal ? "Meal" : "Reminder";
  const name = meal ? "mealName" : "title";
  const path = "/" + entry.itemType + "s" + (entry._id ? "/" + entry._id : "");
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  async function submit(e) {
    e.preventDefault();
    if (saving) return;
    const form = new FormData(e.target);
    const body = {
      ...Object.fromEntries(form),
      isActive: form.has("isActive"),
    };
    if (meal && !entry.remove) {
      body.daysOfWeek = form.getAll("daysOfWeek").map(Number);
      if (!body.daysOfWeek.length) {
        setError("Choose at least one day");
        return;
      }
    } else if (!body.dueDate) body.dueDate = null;
    setSaving(true);
    try {
      if (entry.remove) await api.delete(path);
      else if (entry._id) await api.patch(path, body);
      else await api.post(path, body);
      updated();
      close();
      toast(noun + (entry.remove ? " deleted" : " saved"));
    } catch (err) {
      setSaving(false);
      setError(err.response?.data?.message || err.message);
    }
  }
  return (
    <dialog
      ref={dialog}
      onCancel={close}
      className="panel m-auto w-[min(92%,520px)] backdrop:bg-stone-900/40"
    >
      <form className="p-6 space-y-4" onSubmit={submit}>
        {error && (
          <p role="alert" className="danger">
            {error}
          </p>
        )}
        <div className="flex justify-between">
          <h3>
            {entry.remove ? "Delete" : entry._id ? "Edit" : "Add"} {noun}
          </h3>
          <button type="button" onClick={close} aria-label="Close">
            <X />
          </button>
        </div>
        {entry.remove ? (
          <p>
            Remove {entry[name]} and its completion history for{" "}
            {entry.petId.name}?
          </p>
        ) : (
          <>
            <label>
              Pet
              <select
                name="petId"
                defaultValue={entry.petId?._id || petId || pets[0]._id}
              >
                {pets
                  .filter((p) => !petId || p._id === petId)
                  .map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              {meal ? "Meal name" : "Title"}
              <input name={name} defaultValue={entry[name]} required />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label>
                Time
                <input
                  type="time"
                  required
                  name="timeOfDay"
                  defaultValue={entry.timeOfDay || "08:00"}
                />
              </label>
              {meal ? (
                <label>
                  Portion
                  <input
                    required
                    name="portion"
                    placeholder="120 g"
                    defaultValue={entry.portion}
                  />
                </label>
              ) : (
                <label>
                  Category
                  <select
                    name="category"
                    defaultValue={entry.category || "Other"}
                  >
                    {categories.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
              )}
            </div>
            {meal ? (
              <>
                <label>
                  Food type
                  <select name="foodType" defaultValue={entry.foodType}>
                    {[
                      "Dry Kibble",
                      "Wet Food",
                      "Home-Cooked",
                      "Raw",
                      "Treats",
                      "Supplements",
                    ].map((f) => (
                      <option key={f}>{f}</option>
                    ))}
                  </select>
                </label>
                <fieldset>
                  <legend className="text-sm mb-2">Repeat on</legend>
                  <div className="flex flex-wrap gap-2">
                    {days.map((day, i) => (
                      <label key={day} className="day">
                        <input
                          type="checkbox"
                          name="daysOfWeek"
                          value={i}
                          defaultChecked={
                            !entry.daysOfWeek || entry.daysOfWeek.includes(i)
                          }
                        />
                        {day}
                      </label>
                    ))}
                  </div>
                </fieldset>
              </>
            ) : (
              <>
                <label>
                  Repeat
                  <select
                    name="repeat"
                    value={repeat}
                    onChange={(e) => setRepeat(e.target.value)}
                  >
                    {["DAILY", "WEEKLY", "ONCE"].map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                </label>
                <label>
                  {repeat === "ONCE" ? "Due date" : "Start date"}
                  <input
                    type="date"
                    name="dueDate"
                    required={repeat !== "DAILY"}
                    defaultValue={entry.dueDate || localDate()}
                  />
                </label>
              </>
            )}
            <label>
              Notes
              <textarea name="notes" defaultValue={entry.notes} />
            </label>
            <label className="inline-check">
              <input
                type="checkbox"
                name="isActive"
                defaultChecked={entry.isActive ?? true}
              />
              Active
            </label>
          </>
        )}
        <div className="flex justify-end items-center gap-5">
          <button type="button" onClick={close}>
            Cancel
          </button>
          <button
            disabled={saving}
            className={entry.remove ? "danger" : "btn small"}
          >
            {saving ? "Saving…" : entry.remove ? "Delete" : "Save " + noun}
          </button>
        </div>
      </form>
    </dialog>
  );
}
