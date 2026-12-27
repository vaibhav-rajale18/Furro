import PetImage from "../components/PetImage";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BellRing,
  ShieldPlus,
  Sparkles,
  Check,
  Heart,
} from "lucide-react";
import { useApp } from "../context/App";
const features = [
  [
    BellRing,
    "Daily Alarms & Feeding",
    "Keep meals, walks, and daily routines on track with timely reminders.",
  ],
  [
    ShieldPlus,
    "Health & Vaccine Vault",
    "Keep vaccinations, medications, and vet records together in one place.",
  ],
  [
    Sparkles,
    "Pet-Aware AI Care",
    "Ask questions and get guidance tailored to your pet’s unique needs.",
  ],
];
export default function Home() {
  const { user } = useApp();
  return (
    <main className="wrap">
      <section className="hero">
        <div>
          <div className="eyebrow">
            <Heart size={16} fill="currentColor" />
            Pet care, simplified
          </div>
          <h1>
            Every meal, vaccine,
            <br className="wide" /> and question—
            <br className="wide" />
            <em>
              organized around
              <br className="wide" /> your pet.
            </em>
          </h1>
          <p className="intro">
            From daily routines to health records and personalized guidance,
            keep everything your pet needs in one place.
          </p>
          <Link className="btn" to={user ? "/dashboard" : "/register"}>
            {user ? "Open Dashboard" : "Get Started"}
            <ArrowRight size={19} />
          </Link>
        </div>
        <div className="collage">
          <PetImage
            className="dog"
            src="/maple.jpg"
            alt="Maple carrying a flower"
          />
          <PetImage
            className="cat"
            src="/milo.jpg"
            alt="Milo the orange tabby"
          />
          <svg
            className="heart"
            viewBox="0 0 100 88"
            fill="none"
            stroke="currentColor"
            strokeWidth="5"
            strokeLinecap="round"
          >
            <path d="M55 79Q-10 50 12 21Q31 4 48 35C47 -6 106 2 80 44Q74 55 52 80" />
          </svg>
          <div className="reminder">
            <span className="tile">
              <BellRing size={20} />
            </span>
            <div>
              Morning feeding<small>Maple · 8:00 AM</small>
            </div>
            <Check
              className="rounded-full bg-teal-700 text-white p-1"
              size={23}
            />
          </div>
        </div>
      </section>
      <section className="grid md:grid-cols-3 gap-5 pb-12">
        {features.map(([Icon, title, copy], i) => (
          <article key={title} className="panel p-7">
            <span className={"tile tone" + i}>
              <Icon />
            </span>
            <h3 className="mt-5 mb-2">{title}</h3>
            <p>{copy}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
