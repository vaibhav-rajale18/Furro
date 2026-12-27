import PetImage from "../components/PetImage";
import { useEffect, useRef, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import {
  PawPrint,
  Trash2,
  Utensils,
  Pill,
  Syringe,
  ArrowRight,
} from "lucide-react";
import { useApp } from "../context/App";
import { api } from "../services/api";
import { weight } from "../utils/pet";
import Chat, { Starters } from "../components/Chat";
const params = (petId) => ({
  petId,
  timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
});
const inFlight = new Map();
function ContextCard({ info: p }) {
  return (
    <section className="panel p-5 space-y-5">
      <div className="flex justify-between items-center gap-2 flex-wrap">
        <strong>Pet Context</strong>
        <span className={p.aiMode === "live" ? "chip" : "chip alert"}>
          {p.aiMode === "live" ? "Live AI" : "Local Demo Mode"}
        </span>
      </div>
      <div className="flex items-center gap-4">
        {p.photo ? (
          <PetImage
            src={p.photo}
            className="rounded-2xl object-cover size-20"
            alt=""
          />
        ) : (
          <PawPrint />
        )}
        <div>
          <h3>{p.name}</h3>
          <p>{p.breed || p.species}</p>
          <small>
            {p.age} · {weight(p)}
          </small>
        </div>
      </div>
      <div>
        <small>Allergies</small>
        {p.allergies.length ? (
          p.allergies.map((a) => (
            <span className="status late inline-block mt-1 mr-1" key={a}>
              {a}
            </span>
          ))
        ) : (
          <p>None recorded</p>
        )}
      </div>
      {[
        [Utensils, "Daily meals", p.dailyMealsCount],
        [Pill, "Active medications", p.activeMedsCount],
        [Syringe, "Overdue vaccines", p.overdueVaccinesCount],
      ].map(([Icon, label, n]) => (
        <div key={label} className="flex gap-3 items-center text-sm">
          <Icon size={18} className="text-brand" />
          {label}
          <b
            className={
              "ml-auto " +
              (Icon === Syringe && n
                ? "danger bg-rose-100 px-2 rounded-lg"
                : "")
            }
          >
            {n}
          </b>
        </div>
      ))}
      {p.dietNotes && (
        <div>
          <small>Diet notes</small>
          <p>{p.dietNotes}</p>
        </div>
      )}
    </section>
  );
}
function Conversation({ pet, preview = false }) {
  const { toast } = useApp(),
    go = useNavigate(),
    location = useLocation();
  const [data, setData] = useState(),
    [pending, setPending] = useState(""),
    [context, show] = useState(false),
    [retry, reload] = useState(0);
  const dialog = useRef();
  const id = pet._id,
    url = "/assistant?petId=" + id;
  useEffect(() => {
    let live = true;
    async function load() {
      try {
        await inFlight.get(id)?.catch(() => {});
        const result = await api.get("/assistant/history", {
          params: params(id),
        });
        if (live) setData(result.data);
      } catch {
        if (live) setData(null);
      }
    }
    load();
    return () => {
      live = false;
    };
  }, [id, retry]);
  async function send(message) {
    if (inFlight.has(id)) return false;
    setPending(message);
    const request = api.post(
      "/assistant/chat",
      { petId: id, message },
      { params: params(id) },
    );
    inFlight.set(id, request);
    try {
      const { data: result } = await request;
      setData((prev) => ({
        petContextSummary: result.petContextSummary,
        messages: [
          ...prev.messages,
          { _id: "user-" + result.message._id, role: "user", content: message },
          result.message,
        ],
      }));
      return true;
    } catch (err) {
      toast(err);
      reload((n) => n + 1);
      return false;
    } finally {
      inFlight.delete(id);
      setPending("");
    }
  }
  async function clear() {
    dialog.current.close();
    try {
      await api.delete("/assistant/history", { params: { petId: id } });
      setData({ ...data, messages: [] });
      toast("Chat cleared");
    } catch (err) {
      toast(err);
    }
  }
  if (data === undefined) return <div className="shimmer h-80" />;
  if (!data)
    return (
      <button className="btn" onClick={() => reload((n) => n + 1)}>
        Retry loading chat
      </button>
    );
  const info = data.petContextSummary;
  if (preview)
    return (
      <div className="grid md:grid-cols-[320px_1fr] gap-5">
        <ContextCard info={info} />
        <div className="panel p-6 space-y-6">
          <h3>Ask about {info.name}</h3>
          <Starters
            pet={info}
            onPick={(prompt) => go(url, { state: { prompt } })}
          />
          <Link className="btn" to={url}>
            Open Full Chat <ArrowRight size={18} />
          </Link>
        </div>
      </div>
    );
  return (
    <>
      <div className="flex gap-5 md:hidden mb-4">
        {["Chat", "Pet Context"].map((name, i) => (
          <button
            className={context === !!i ? "accent border-b-2 pb-1" : ""}
            key={name}
            onClick={() => show(!!i)}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="grid md:grid-cols-[minmax(280px,31%)_1fr] gap-5">
        <aside className={context ? "" : "hidden md:block"}>
          <ContextCard info={info} />
          <button
            className="mt-4 flex gap-2 items-center text-sm text-stone-600"
            disabled={!!pending || !data.messages.length}
            onClick={() => dialog.current.showModal()}
          >
            <Trash2 size={16} />
            Clear Chat
          </button>
        </aside>
        <div className={"min-w-0 " + (context ? "hidden md:block" : "")}>
          <Chat
            pet={info}
            messages={data.messages}
            pending={pending}
            send={send}
            initial={location.state?.prompt}
          />
        </div>
      </div>
      <dialog
        ref={dialog}
        className="panel m-auto p-7 backdrop:bg-stone-900/40"
      >
        <h3>Clear {info.name}’s chat?</h3>
        <p>All messages for this pet will be permanently deleted.</p>
        <div className="flex gap-6 mt-5 justify-end">
          <button onClick={() => dialog.current.close()}>Cancel</button>
          <button className="danger" onClick={clear}>
            Clear Chat
          </button>
        </div>
      </dialog>
    </>
  );
}
export function AssistantPreview({ pet }) {
  return <Conversation key={pet._id} pet={pet} preview />;
}
export default function Assistant() {
  const { pets, active, choose } = useApp();
  const [search, setSearch] = useSearchParams();
  const pet = search.has("petId")
    ? pets.find((p) => p._id === search.get("petId"))
    : active;
  useEffect(() => {
    if (pet && pet._id !== active?._id) choose(pet._id);
  }, [pet?._id, active?._id]);
  if (!pet && pets.length)
    return (
      <section className="panel p-8 space-y-4">
        <PawPrint />
        <h3>Pet unavailable</h3>
        <Link to="/assistant" className="btn">
          Open active pet chat
        </Link>
      </section>
    );
  if (!pet)
    return (
      <section className="panel p-8 space-y-4">
        <PawPrint />
        <h3>Who are we caring for?</h3>
        <p>Add a pet to start a personalized conversation.</p>
        <Link className="btn" to="/pets/new">
          Add Pet
        </Link>
      </section>
    );
  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <h2>AI Assistant</h2>
        <select
          className="bg-white"
          style={{ width: "auto", maxWidth: "100%", margin: 0 }}
          aria-label="Chat pet"
          value={pet._id}
          onChange={(e) => setSearch({ petId: e.target.value })}
        >
          {pets.map((p) => (
            <option key={p._id} value={p._id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>
      <Conversation key={pet._id} pet={pet} />
    </div>
  );
}
