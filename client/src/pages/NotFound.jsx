import PetImage from "../components/PetImage";
import { Link } from "react-router-dom";
import { ArrowRight, PawPrint } from "lucide-react";
import { useApp } from "../context/App";
export default function NotFound() {
  const { user } = useApp();
  return (
    <main className="wrap py-12 md:py-20">
      <section className="panel max-w-3xl mx-auto grid sm:grid-cols-2 overflow-hidden">
        <PetImage
          src="/maple.jpg"
          alt="Maple carrying a flower"
          className="w-full object-cover object-[center_35%] h-56 sm:h-96"
        />
        <div className="flex flex-col justify-center items-start gap-5 p-8">
          <div className="eyebrow">
            <PawPrint size={18} />
            404 · Page not found
          </div>
          <h2>We lost the trail</h2>
          <p>This page may have moved, or the address may be incomplete.</p>
          <Link className="btn" to={user ? "/dashboard" : "/"}>
            {user ? "Open Dashboard" : "Back home"}
            <ArrowRight size={18} />
          </Link>
        </div>
      </section>
    </main>
  );
}
