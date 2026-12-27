import PetImage from "../components/PetImage";
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Syringe,
  Pill,
  Scale,
  Plus,
  Pencil,
  Trash2,
  ShieldPlus,
  CalendarClock,
  TriangleAlert,
} from "lucide-react";
import { useApp } from "../context/App";
import { useHealth } from "../services/health";
import { api } from "../services/api";
import HealthEditor, { labels } from "../components/HealthEditor";
import WeightChart, { prettyDate } from "../components/WeightChart";
const sections = {
  vaccinations: "Vaccinations",
  medications: "Medications",
  weights: "Weight Tracker",
};
const statuses = {
  OVERDUE: "Overdue",
  DUE_SOON: "Due soon",
  UPCOMING: "Upcoming",
  COMPLETED: "Completed",
};
function Strip({ summary }) {
  return (
    <div className="panel grid grid-cols-3 my-6 divide-x divide-stone-200">
      {[
        [
          TriangleAlert,
          "Overdue Vaccines",
          summary.overdueVaccines,
          "bg-[#FFE4E6] text-[#E11D48]",
        ],
        [
          CalendarClock,
          "Due Soon",
          summary.dueSoonVaccines,
          "bg-[#FEF3C7] text-[#D97706]",
        ],
        [
          Pill,
          "Active Medications",
          summary.activeMedications,
          "bg-teal-50 text-brand",
        ],
      ].map(([Icon, title, count, color]) => (
        <div
          key={title}
          className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4 p-3 sm:p-6 text-center sm:text-left"
        >
          <span className={"rounded-2xl p-3 " + color}>
            <Icon size={22} />
          </span>
          <div>
            <h3>{count}</h3>
            <small>{title}</small>
          </div>
        </div>
      ))}
    </div>
  );
}
function Records({ type, rows, scope, compact, edit, saved }) {
  const { pets, toast } = useApp();
  const [past, setPast] = useState(false);
  const meds = type === "medications",
    weights = type === "weights";
  const visible = meds ? rows.filter((r) => r.isActive !== past) : rows;
  const Icon = weights ? Scale : meds ? Pill : Syringe;
  async function toggle(row) {
    try {
      await api.patch("/medications/" + row._id, { isActive: !row.isActive });
      saved(
        type,
        row.petId,
        row.isActive ? "Course completed" : "Course activated",
      );
    } catch (e) {
      toast(e);
    }
  }
  function actions(row) {
    const title = row.name || row.recordedDate;
    return (
      <div className="flex items-center gap-3 text-stone-500">
        <button
          aria-label={"Edit " + title}
          onClick={() => edit({ type, row })}
        >
          <Pencil size={17} />
        </button>
        <button
          aria-label={"Delete " + title}
          onClick={() => edit({ type, row, remove: true })}
        >
          <Trash2 size={17} />
        </button>
      </div>
    );
  }
  return (
    <section className="panel mb-6">
      <div className="flex items-center justify-between p-5 gap-4 flex-wrap border-b border-stone-200">
        <h3 className="flex items-center gap-2">
          <Icon className="accent" size={21} />
          {sections[type]}
        </h3>
        {meds && (
          <div className="flex gap-3 text-sm">
            {["Active", "Past courses"].map((s, i) => (
              <button
                key={s}
                className={Boolean(i) === past ? "accent" : ""}
                onClick={() => setPast(Boolean(i))}
              >
                {s}
              </button>
            ))}
          </div>
        )}
        <button className="btn small" onClick={() => edit({ type })}>
          <Plus size={16} />
          {weights ? "Log" : "Add"} {labels[type]}
        </button>
      </div>
      {!visible.length ? (
        <div className="p-8 text-center">
          <Icon className="mx-auto mb-3 accent" />
          <p>
            {weights
              ? "Log a weight to start tracking changes."
              : meds
                ? past
                  ? "Completed courses will appear here."
                  : "Add a medication to track an active course."
                : "Add a vaccination to track the next due date."}
          </p>
          {meds && past && (
            <button className="accent mt-2" onClick={() => setPast(false)}>
              View active courses
            </button>
          )}
        </div>
      ) : weights ? (
        <>
          <WeightChart logs={rows} compact={compact} />
          <div className="overflow-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr>
                  {["Recorded", "Weight", "Notes", ""].map((t) => (
                    <th className="p-3 sm:px-6" key={t}>
                      {t}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows
                  .slice()
                  .reverse()
                  .map((r) => (
                    <tr key={r._id} className="border-t border-stone-100">
                      <td className="p-3 sm:px-6">
                        {prettyDate(r.recordedDate)}
                      </td>
                      <td className="p-3 sm:px-6">{r.weightKg} kg</td>
                      <td className="p-3 sm:px-6">{r.notes || "—"}</td>
                      <td className="p-3 sm:px-6">{actions(r)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        visible.map((row) => {
          const pet = pets.find((p) => p._id === row.petId);
          return (
            <article
              key={row._id}
              className="flex items-center flex-wrap gap-4 p-5 sm:p-6 border-b last:border-0 border-stone-100"
            >
              {pet?.photo && (
                <PetImage
                  src={pet.photo}
                  className="size-12 rounded-full object-cover"
                  alt=""
                />
              )}
              <div className="flex-1 min-w-40">
                <strong>{row.name}</strong>
                <p>
                  {[
                    pet?.name,
                    meds ? row.prescribedBy : row.vetName,
                    row.clinic,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                {row.batchNumber && <small>Batch {row.batchNumber}</small>}
                <small>{row.notes || row.instructions}</small>
              </div>
              <div className="sm:w-56">
                {meds ? (
                  <>
                    <span className="chip">
                      {row.dosage} · {row.frequency}
                    </span>
                    <small className="mt-1">
                      {prettyDate(row.startDate)} –{" "}
                      {row.endDate ? prettyDate(row.endDate) : "No end date"}
                    </small>
                  </>
                ) : (
                  <>
                    <small>
                      Administered {prettyDate(row.administeredDate)}
                    </small>
                    <div className="text-sm font-medium">
                      {row.nextDueDate
                        ? "Due " + prettyDate(row.nextDueDate)
                        : "No further date set"}
                    </div>
                  </>
                )}
              </div>
              <div className="flex gap-5 items-center justify-between ml-auto">
                {meds ? (
                  <button
                    className="accent text-sm"
                    onClick={() => toggle(row)}
                  >
                    {past ? "Mark active" : "Mark completed"}
                  </button>
                ) : (
                  <span
                    className={
                      "status " +
                      (row.status === "OVERDUE"
                        ? "late"
                        : row.status === "COMPLETED"
                          ? "done"
                          : "")
                    }
                  >
                    {statuses[row.status]}
                  </span>
                )}
                {actions(row)}
              </div>
            </article>
          );
        })
      )}
    </section>
  );
}
export default function Health({ pet }) {
  const { pets, active, toast, updateWeight } = useApp();
  const [filter, select] = useState(""),
    [tab, setTab] = useState("vaccinations"),
    [entry, edit] = useState(),
    [revision, bump] = useState(0);
  const scope = pet?._id || filter;
  const data = useHealth(scope, revision);
  async function saved(type, id, message) {
    edit(null);
    toast(message);
    bump((n) => n + 1);
    if (type === "weights") {
      try {
        const { data } = await api.get("/pets/" + id);
        updateWeight(id, data.weightKg);
      } catch (e) {
        toast(e);
      }
    }
  }
  return (
    <div className="max-w-5xl mx-auto">
      {!pet && (
        <>
          <h2>Health Vault</h2>
          <p className="mt-2">
            Track vaccinations, medication courses, and changes in weight.
          </p>
          <div className="flex gap-3 flex-wrap mt-6">
            {[{ name: "All Pets", _id: "" }, ...pets].map((p) => (
              <button
                key={p._id}
                className="pet-pill"
                aria-pressed={scope === p._id}
                onClick={() => select(p._id)}
              >
                {p.photo && (
                  <PetImage
                    className="size-7 object-cover rounded-full"
                    alt=""
                    src={p.photo}
                  />
                )}
                {p.name}
              </button>
            ))}
          </div>
        </>
      )}
      {!pets.length ? (
        <div className="panel p-8 mt-6 space-y-4">
          <ShieldPlus />
          <p>Create a pet profile to start a health record.</p>
          <Link to="/pets/new" className="btn">
            Add Pet
          </Link>
        </div>
      ) : !data ? (
        <div className="shimmer h-60 mt-6" />
      ) : data.error ? (
        <button onClick={data.retry} className="btn mt-6">
          Retry loading health records
        </button>
      ) : (
        <>
          <Strip summary={data.summary} />
          {!pet && (
            <div className="flex gap-4 sm:gap-8 mb-5 overflow-x-auto whitespace-nowrap text-sm sm:text-base">
              {Object.entries(sections).map(([key, label]) => (
                <button
                  key={key}
                  className={"pb-3 " + (tab === key ? "accent border-b-2" : "")}
                  onClick={() => {
                    setTab(key);
                    if (key === "weights" && !scope) select(active._id);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          {(pet ? Object.keys(sections) : [tab]).map((type) =>
            type === "weights" && !scope ? (
              <div key={type} className="panel p-8 space-y-3">
                <Scale />
                <p>Choose a pet to view their weight history.</p>
                {pets.map((p) => (
                  <button
                    className="chip"
                    key={p._id}
                    onClick={() => select(p._id)}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            ) : (
              <Records
                key={type + scope}
                type={type}
                rows={data[type]}
                compact={!!pet}
                {...{ scope, edit, saved }}
              />
            ),
          )}
          {entry && (
            <HealthEditor
              {...{ entry, scope, saved }}
              close={() => edit(null)}
            />
          )}
        </>
      )}
    </div>
  );
}
