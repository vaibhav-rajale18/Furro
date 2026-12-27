import PetImage from "../components/PetImage";
import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { X } from "lucide-react";
import { useApp } from "../context/App";
import { api } from "../services/api";
export default function Form({ pet = {} }) {
  const [tags, setTags] = useState(pet.allergies || []),
    [preview, setPreview] = useState(),
    [pending, setPending] = useState(""),
    [saving, setSaving] = useState(false);
  const { toast, reload, choose } = useApp(),
    go = useNavigate();
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  function photo(e) {
    const file = e.target.files[0];
    if (
      file &&
      (file.size > 5242880 ||
        !["image/jpeg", "image/webp", "image/png"].includes(file.type))
    ) {
      toast("Use JPEG, WebP or PNG up to 5 MB");
      e.target.value = "";
      setPreview(null);
      return;
    }
    setPreview(file && URL.createObjectURL(file));
  }
  const allTags = () => [...new Set([...tags, pending.trim()].filter(Boolean))];
  async function submit(e) {
    e.preventDefault();
    if (saving) return;
    const body = new FormData(e.target);
    if (!body.get("photo").size) body.delete("photo");
    body.set("allergies", JSON.stringify(allTags()));
    setSaving(true);
    try {
      const { data } = await (pet._id
        ? api.patch("/pets/" + pet._id, body)
        : api.post("/pets", body));
      choose(data._id);
      go("/pets/" + data._id);
      reload();
      toast("Profile saved");
    } catch (err) {
      toast(err);
      setSaving(false);
    }
  }
  function field(title, name, type = "text") {
    const props = {
      name,
      defaultValue: type === "date" ? pet[name]?.slice(0, 10) : pet[name],
    };
    return (
      <label>
        {title}
        {Array.isArray(type) ? (
          <select {...props}>
            {type.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        ) : type === "textarea" ? (
          <textarea {...props} />
        ) : (
          <input
            {...props}
            required={name === "name"}
            type={type}
            min={type === "number" ? 0 : undefined}
            step={type === "number" ? "any" : undefined}
            max={
              type === "date"
                ? new Date().toISOString().slice(0, 10)
                : undefined
            }
          />
        )}
      </label>
    );
  }
  return (
    <form className="max-w-3xl mx-auto space-y-6" onSubmit={submit}>
      <h2>{pet._id ? "Edit Pet" : "Add Pet"}</h2>
      <section className="panel p-6 flex items-center gap-5 flex-wrap">
        <div className="size-28 rounded-full overflow-hidden">
          <PetImage src={preview || pet.photo} />
        </div>
        <label>
          Pet photo
          <input
            name="photo"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={photo}
          />
          JPEG, PNG or WebP · 5 MB max
        </label>
      </section>
      <section className="fields">
        <h3>Basic Info</h3>
        {field("Name", "name")}
        {field("Species", "species", [
          "Dog",
          "Cat",
          "Bird",
          "Rabbit",
          "Fish",
          "Other",
        ])}
        {field("Breed", "breed")}
        {field("Gender", "gender", ["Unknown", "Male", "Female"])}
        {field("Date of birth", "dateOfBirth", "date")}
        {field("Bio", "bio", "textarea")}
      </section>
      <section className="fields">
        <h3>Physical & ID</h3>
        {field("Weight (kg)", "weightKg", "number")}
        {field("Color", "color")}
        {field("Microchip ID", "microchipId")}
      </section>
      <section className="fields">
        <h3>Allergies & care</h3>
        <div className="col-span-full">
          <label>
            Allergies
            <input
              placeholder="Type an allergy and press Enter"
              value={pending}
              onChange={(e) => setPending(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  setTags(allTags());
                  setPending("");
                }
              }}
            />
          </label>
          {tags.map((t) => (
            <button
              type="button"
              className="chip alert"
              key={t}
              onClick={() => setTags(tags.filter((v) => v !== t))}
            >
              {t}
              <X size={15} />
            </button>
          ))}
        </div>
        {field("Diet notes", "dietNotes", "textarea")}
        {field("Grooming style", "groomingStyle", "textarea")}
      </section>
      <button className="btn mr-5" disabled={saving}>
        {saving ? "Saving…" : "Save profile"}
      </button>
      <Link to={pet._id ? "/pets/" + pet._id : "/pets"}>Cancel</Link>
    </form>
  );
}
