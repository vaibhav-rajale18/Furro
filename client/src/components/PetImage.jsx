import { useState } from "react";
import { PawPrint } from "lucide-react";
import { photoUrl } from "../services/api";

export default function PetImage({
  src,
  alt = "",
  className = "w-full h-full object-cover",
}) {
  const [failed, setFailed] = useState(null);
  if (!src || failed === src)
    return (
      <span
        role="img"
        aria-label="Pet photo unavailable"
        className={className + " bg-teal-50 text-brand grid place-items-center"}
      >
        <PawPrint className="w-1/2 h-1/2 max-w-12 max-h-12" />
      </span>
    );
  return (
    <img
      src={photoUrl(src)}
      alt={alt}
      className={className}
      onError={() => setFailed(src)}
    />
  );
}
