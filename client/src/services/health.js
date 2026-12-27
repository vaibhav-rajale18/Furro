import { useState, useEffect } from "react";
import { api } from "./api";
export function useHealth(petId, revision = 0, summaryOnly = false) {
  const [data, set] = useState(null);
  const [retry, again] = useState(0);
  useEffect(() => {
    if (petId === null) return;
    let live = true;
    const params = {
      petId: petId || undefined,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    };
    const paths = ["health-vault/summary"];
    if (!summaryOnly) paths.push("vaccinations", "medications", "weights");
    async function load() {
      try {
        const [summary, vaccinations, medications, weights] = await Promise.all(
          paths.map((path) =>
            api.get("/" + path, { params }).then((r) => r.data),
          ),
        );
        if (live) set({ petId, summary, vaccinations, medications, weights });
      } catch {
        if (live) set({ petId, error: true, retry: () => again((n) => n + 1) });
      }
    }
    load();
    window.addEventListener("focus", load);
    return () => {
      live = false;
      window.removeEventListener("focus", load);
    };
  }, [petId, revision, summaryOnly, retry]);
  return data?.petId === petId ? data : null;
}
