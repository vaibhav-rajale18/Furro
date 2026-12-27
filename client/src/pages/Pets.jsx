import PetImage from "../components/PetImage";
import Health from "./Health";
import { useHealth } from "../services/health";
import Schedule, { UpNext } from "./Schedule";
import { useSchedule } from "../context/Schedule";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
  PawPrint,
  Plus,
  BellRing,
  Syringe,
  Pill,
  TriangleAlert,
  Pencil,
  Trash2,
} from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { useApp } from "../context/App";
import { api } from "../services/api";
import { age, weight } from "../utils/pet";
import { AssistantPreview } from "./Assistant";
export function Pets({ dashboard }) {
  const healthData = useHealth(dashboard ? "" : null, 0, true);
  const health = healthData?.summary;
  const { timeline } = useSchedule();
  const { user, pets, choose } = useApp();
  return (
    <>
      {dashboard && (
        <>
          <h2>Welcome back, {user.name.split(" ")[0]}!</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 my-8">
            {[
              [PawPrint, "Total Pets"],
              [BellRing, "Due Today"],
              [Syringe, "Upcoming Vaccines"],
              [Pill, "Active Meds"],
            ].map(([Icon, title], i) => (
              <div className="panel p-5" key={title}>
                <span className={"tile tone" + i}>
                  <Icon />
                </span>
                <p className="mt-4">{title}</p>
                <h2>
                  {[
                    pets.length,
                    timeline?.summary.pending,
                    health && health.overdueVaccines + health.dueSoonVaccines,
                    health?.activeMedications,
                  ][i] ?? "…"}
                </h2>
                {i === 2 && health?.overdueVaccines > 0 && (
                  <Link className="status late inline-block mt-1" to="/health">
                    {health.overdueVaccines} overdue
                  </Link>
                )}
              </div>
            ))}
          </div>
          {healthData?.error && (
            <button className="accent mb-4" onClick={healthData.retry}>
              Retry loading health counts
            </button>
          )}
          {pets.length > 0 && <UpNext />}
        </>
      )}
      <div className="flex items-center justify-between mb-5">
        <h2>My Pets</h2>
        {dashboard && (
          <Link className="accent" to="/pets">
            View all
          </Link>
        )}
      </div>
      <div
        className={
          dashboard
            ? "flex overflow-x-auto gap-5 pb-4 rowpets"
            : "grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
        }
      >
        {pets.map((p) => (
          <Link
            className="panel group p-4"
            key={p._id}
            onClick={() => choose(p._id)}
            to={"/pets/" + p._id}
          >
            <div className="h-52 rounded-2xl overflow-hidden">
              <div className="h-full group-hover:scale-105 transition duration-300">
                <PetImage src={p.photo} />
              </div>
            </div>
            <h3 className="mt-4">{p.name}</h3>
            <p>{p.breed || p.species}</p>
            <p>
              {age(p.dateOfBirth)} · {weight(p)}
            </p>
          </Link>
        ))}
        <Link
          className="panel flex flex-col items-center justify-center min-h-64 p-5 text-center gap-3 hover:bg-teal-50"
          style={{ borderStyle: "dashed" }}
          to="/pets/new"
        >
          <Plus className="accent" />
          <h3>Add Pet</h3>
          {!pets.length && (
            <p>Create your first profile to start tracking care.</p>
          )}
        </Link>
      </div>
    </>
  );
}
export function Profile({ pet: p }) {
  const [deleting, setDeleting] = useState(false),
    [tab, setTab] = useState(0),
    dialog = useRef(),
    go = useNavigate();
  const { toast, reload } = useApp();
  async function destroy() {
    if (deleting) return;
    setDeleting(true);
    try {
      await api.delete("/pets/" + p._id);
      go("/pets");
      reload();
      toast("Pet deleted");
    } catch (e) {
      setDeleting(false);
      dialog.current.close();
      toast(e);
    }
  }
  return (
    <>
      <div className="panel p-6 flex flex-wrap items-center gap-8">
        <div className="w-full sm:w-64 h-64 rounded-2xl overflow-hidden">
          <PetImage src={p.photo} />
        </div>
        <div className="space-y-4">
          <h2>{p.name}</h2>
          <span className="chip">{p.breed || p.species}</span>
          <p>
            {age(p.dateOfBirth)} · {weight(p)} · {p.gender}
          </p>
          {p.allergies.map((tag) => (
            <span className="chip alert" key={tag}>
              <TriangleAlert size={15} />
              {tag}
            </span>
          ))}
        </div>
      </div>
      <div className="flex gap-6 overflow-auto my-6 whitespace-nowrap">
        {["Overview", "Food & Alarms", "Health Vault", "AI Assistant"].map(
          (t, i) => (
            <button
              key={t}
              className={tab === i ? "accent border-b-2 py-3" : ""}
              onClick={() => setTab(i)}
            >
              {t}
            </button>
          ),
        )}
      </div>
      {tab === 1 ? (
        <Schedule pet={p} />
      ) : tab === 2 ? (
        <Health pet={p} />
      ) : tab ? (
        <AssistantPreview pet={p} />
      ) : (
        <section className="panel p-7 grid sm:grid-cols-2 gap-6">
          {Object.entries({
            Bio: p.bio,
            Species: p.species,
            Birthday: p.dateOfBirth?.slice(0, 10),
            Color: p.color,
            "Microchip ID": p.microchipId,
            "Diet notes": p.dietNotes,
            "Grooming style": p.groomingStyle,
          }).map(([k, v]) => (
            <div key={k}>
              <strong>{k}</strong>
              <p className="whitespace-pre-line">{v || "Not recorded"}</p>
            </div>
          ))}
          <div className="flex gap-5 items-center">
            <Link className="btn" to="edit">
              <Pencil size={16} />
              Edit
            </Link>
            <button
              className="danger flex gap-2"
              onClick={() => dialog.current.showModal()}
            >
              <Trash2 size={18} />
              Delete
            </button>
          </div>
        </section>
      )}
      <dialog ref={dialog} className="panel m-auto p-8 backdrop:bg-black/40">
        <h3>Delete {p.name}?</h3>
        <p>This permanently removes the profile and photo.</p>
        <div className="flex gap-6 mt-6">
          <button onClick={() => dialog.current.close()}>Cancel</button>
          <button className="danger" disabled={deleting} onClick={destroy}>
            Delete permanently
          </button>
        </div>
      </dialog>
    </>
  );
}
export function WithPet({ component: Page }) {
  const { id } = useParams(),
    { pets, active, choose } = useApp();
  const pet = pets.find((p) => p._id === id);
  useEffect(() => {
    if (pet && active?._id !== id) choose(id);
  }, [id, pet, active?._id]);
  return pet ? (
    <Page key={id} pet={pet} />
  ) : (
    <div className="panel p-8">
      <PawPrint />
      <h3>Profile unavailable</h3>
      <Link className="accent" to="/pets">
        Go to My Pets
      </Link>
    </div>
  );
}
