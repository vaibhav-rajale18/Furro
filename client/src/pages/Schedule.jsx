import { readPreference, savePreference } from "../utils/storage";
import PetImage from "../components/PetImage";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BellRing,
  Check,
  Plus,
  Pencil,
  Trash2,
  CalendarDays,
  Utensils,
  AlarmClock,
} from "lucide-react";
import { api } from "../services/api";
import { useApp } from "../context/App";
import { useSchedule } from "../context/Schedule";
import { alarmKey, localDate } from "../utils/alarms";
import Editor, { days, categories } from "../components/ScheduleEditor";
function Alarms() {
  const { user, toast } = useApp(),
    { refresh } = useSchedule();
  const key = alarmKey(user._id);
  const [enabled, set] = useState(readPreference(key) === "on");
  async function change() {
    if (!enabled) {
      if (!window.Notification)
        return toast("Browser notifications are unavailable here.");
      try {
        if ((await Notification.requestPermission()) !== "granted")
          return toast(
            "Allow notifications in site settings to enable alarms.",
          );
      } catch {
        return toast("Browser notifications unavailable.");
      }
    }
    savePreference(key, enabled ? "off" : "on");
    set(!enabled);
    refresh();
  }
  return (
    <button onClick={change} aria-pressed={enabled} className="chip py-3">
      <BellRing size={17} />
      {enabled ? "Browser Alarms On" : "Enable Browser Alarms"}
    </button>
  );
}
function Row({ item, edit }) {
  const { toggle } = useSchedule();
  const [waiting, set] = useState(false);
  const label = item.mealName || item.title;
  const info = item.mealName
    ? [item.foodType, item.portion].join(" · ")
    : item.category;
  const rule = item.daysOfWeek
    ? item.daysOfWeek.length === 7
      ? "Daily"
      : item.daysOfWeek.map((i) => days[i]).join(", ")
    : [item.repeat, item.dueDate].filter(Boolean).join(" · ");
  return (
    <div className="plan-row">
      {!edit && (
        <button
          role="checkbox"
          aria-label={label + " for " + item.petId.name}
          aria-checked={item.isCompleted}
          className="tick"
          disabled={waiting}
          onClick={async () => {
            set(true);
            await toggle(item);
            set(false);
          }}
        >
          {item.isCompleted && <Check size={17} />}
        </button>
      )}
      <time className="font-semibold">{item.timeOfDay}</time>
      {item.petId.photo && (
        <PetImage
          className="size-11 rounded-full object-cover hidden sm:block"
          src={item.petId.photo}
          alt=""
        />
      )}
      <div className="flex-1 min-w-0">
        <strong
          className={item.isCompleted ? "line-through text-stone-500" : ""}
        >
          {label}
        </strong>
        <p>
          {item.petId.name}
          {edit ? " · " + rule : ""}
        </p>
        {item.notes && <small>{item.notes}</small>}
      </div>
      <span className="chip">{info}</span>
      {edit ? (
        <div className="flex gap-4 items-center">
          {!item.isActive && <small>Paused</small>}
          <button aria-label={"Edit " + label} onClick={() => edit(item)}>
            <Pencil size={17} />
          </button>
          <button
            aria-label={"Delete " + label}
            onClick={() => edit({ ...item, remove: true })}
          >
            <Trash2 size={17} />
          </button>
        </div>
      ) : (
        <span
          className={
            "status " +
            (item.isCompleted ? "done" : item.isOverdue ? "late" : "")
          }
        >
          {item.isCompleted ? "Done" : item.isOverdue ? "Overdue" : "Upcoming"}
        </span>
      )}
    </div>
  );
}
function Timeline({ items, compact }) {
  const { timeline, error, refresh } = useSchedule();
  if (error)
    return (
      <button className="accent p-6" onClick={refresh}>
        Retry loading schedule
      </button>
    );
  if (!timeline) return <div className="shimmer h-32" />;
  if (!items.length)
    return (
      <div className="p-6 text-center">
        <CalendarDays className="mx-auto accent mb-2" />
        <p>
          {compact && timeline.items.length
            ? "All caught up for today."
            : "Nothing scheduled for today. Add a meal or reminder to get started."}
        </p>
      </div>
    );
  return items.map((item) => <Row item={item} key={item._id} />);
}
export function UpNext() {
  const { timeline } = useSchedule();
  const pending = timeline?.items.filter((i) => !i.isCompleted) || [];
  const next = [
    ...pending.filter((i) => !i.isOverdue),
    ...pending.filter((i) => i.isOverdue),
  ].slice(0, 4);
  return (
    <section className="panel mb-8">
      <div className="flex items-center justify-between p-5">
        <h3>Today’s Up Next</h3>
        <Link className="accent" to="/schedule">
          View schedule
        </Link>
      </div>
      <Timeline items={next} compact />
    </section>
  );
}
function Manager({ type, petId, edit, revision }) {
  const { toast } = useApp();
  const [retry, bump] = useState(0),
    [list, set] = useState(),
    [category, filter] = useState("");
  const meal = type === "meal";
  useEffect(() => {
    let live = true;
    set(undefined);
    api
      .get("/" + type + "s", {
        params: { petId: petId || undefined, category: category || undefined },
      })
      .then(({ data }) => {
        if (live) set(data);
      })
      .catch((e) => {
        if (live) {
          toast(e);
          set(null);
        }
      });
    return () => {
      live = false;
    };
  }, [type, petId, category, revision, retry]);
  return (
    <section className="panel mt-5">
      <div className="p-5 flex gap-4 items-center justify-between flex-wrap">
        <h3>{meal ? "Meal schedules" : "Reminders"}</h3>
        {!meal && (
          <select
            aria-label="Filter category"
            style={{ width: "auto", margin: 0 }}
            value={category}
            onChange={(e) => filter(e.target.value)}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        )}
        <button
          className="accent flex gap-1"
          onClick={() => edit({ itemType: type })}
        >
          <Plus size={20} />
          Add {meal ? "Meal" : "Reminder"}
        </button>
      </div>
      {list === undefined ? (
        <div className="shimmer h-28" />
      ) : list === null ? (
        <button className="p-6 accent" onClick={() => bump((n) => n + 1)}>
          Retry loading schedules
        </button>
      ) : list.length ? (
        list.map((item) => (
          <Row key={item._id} edit={edit} item={{ ...item, itemType: type }} />
        ))
      ) : (
        <div className="p-6 text-center">
          {meal ? (
            <Utensils className="mx-auto accent" />
          ) : (
            <AlarmClock className="mx-auto accent" />
          )}
          <p className="mt-3">
            {meal
              ? "Add a meal to track portions and feeding days."
              : "Add a reminder or choose another category."}
          </p>
        </div>
      )}
    </section>
  );
}
export default function Schedule({ pet }) {
  const { pets } = useApp(),
    { timeline, refresh } = useSchedule();
  const [filter, setFilter] = useState(""),
    [tab, setTab] = useState(0),
    [entry, edit] = useState(),
    [revision, bump] = useState(0);
  const petId = pet?._id || filter;
  const items =
    timeline?.items.filter((i) => !petId || i.petId._id === petId) || [];
  const completed = items.filter((i) => i.isCompleted).length;
  const date = new Date((timeline?.date || localDate()) + "T12:00:00");
  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex justify-between items-center flex-wrap gap-4">
        <div>
          <p>
            {date.toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </p>
          <h2>{pet ? pet.name + "’s routine" : "Schedule"}</h2>
        </div>
        <Alarms />
      </div>
      <p className="mt-2">Keep PlawPlus open for browser alarms.</p>
      {!pets.length ? (
        <div className="panel mt-6 p-8 space-y-4">
          <CalendarDays />
          <p>Add your first pet to plan meals and reminders.</p>
          <Link className="btn" to="/pets/new">
            Add Pet
          </Link>
        </div>
      ) : (
        <>
          {!pet && (
            <div className="flex gap-3 flex-wrap mt-6">
              {[{ name: "All Pets", _id: "" }, ...pets].map((p) => (
                <button
                  key={p._id}
                  aria-pressed={filter === p._id}
                  className="pet-pill"
                  onClick={() => setFilter(p._id)}
                >
                  {p.photo && (
                    <PetImage
                      src={p.photo}
                      className="size-7 rounded-full object-cover"
                      alt=""
                    />
                  )}
                  {p.name}
                </button>
              ))}
            </div>
          )}
          <div className="panel my-6 p-6">
            <div className="flex flex-wrap gap-4 justify-between items-center">
              <strong>
                {completed} of {items.length} completed today
              </strong>
              <div className="flex gap-4 items-center flex-wrap">
                <button
                  className="accent flex gap-1"
                  onClick={() => edit({ itemType: "meal" })}
                >
                  <Plus size={20} />
                  Add Meal
                </button>
                <button
                  className="btn small"
                  onClick={() => edit({ itemType: "reminder" })}
                >
                  <Plus size={17} />
                  Add Reminder
                </button>
              </div>
            </div>
            <div className="h-2 bg-stone-100 rounded-full mt-5">
              <div
                className="h-full bg-brand rounded-full transition-all"
                style={{ width: (100 * completed) / (items.length || 1) + "%" }}
              />
            </div>
          </div>
          {!pet && (
            <div className="flex gap-3 text-sm sm:text-base sm:gap-6 overflow-x-auto whitespace-nowrap mb-5">
              {["Today’s Timeline", "Food Habits", "All Alarms"].map(
                (name, i) => (
                  <button
                    key={name}
                    className={"pb-3 " + (i === tab ? "accent border-b-2" : "")}
                    onClick={() => setTab(i)}
                  >
                    {name}
                  </button>
                ),
              )}
            </div>
          )}
          {tab === 0 && (
            <section className="panel">
              <Timeline items={items} />
            </section>
          )}
          {["meal", "reminder"].map(
            (type, i) =>
              (pet || tab === i + 1) && (
                <Manager key={type} {...{ type, petId, edit, revision }} />
              ),
          )}
          {entry && (
            <Editor
              {...{ entry, petId }}
              close={() => edit(null)}
              updated={() => {
                refresh();
                bump((n) => n + 1);
              }}
            />
          )}
        </>
      )}
    </div>
  );
}
