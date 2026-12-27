import { readPreference, savePreference } from "../utils/storage";
import { createContext, useContext, useState, useEffect, useRef } from "react";
import { api, setToken } from "../services/api";
const Context = createContext();
export const useApp = () => useContext(Context);
export function Provider({ children }) {
  const [user, setUser] = useState(),
    [pets, setPets] = useState([]),
    [id, select] = useState(),
    [message, show] = useState(""),
    [busy, setBusy] = useState(false),
    [failed, setFailed] = useState(false);
  const timer = useRef(),
    generation = useRef(0);
  function toast(value) {
    show(value.response?.data?.message || value.message || value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => show(""), 3400);
  }
  function clear() {
    generation.current++;
    setBusy(false);
    setFailed(false);
    setToken(null);
    setUser(null);
    setPets([]);
    select(null);
  }
  async function reload(accountId = user?._id) {
    const ticket = ++generation.current;
    setBusy(true);
    setFailed(false);
    try {
      const { data } = await api.get("/pets");
      if (ticket !== generation.current) return;
      const preferred = readPreference(accountId);
      const selected =
        data.find((p) => p._id === preferred)?._id ?? data[0]?._id ?? null;
      if (selected !== preferred) savePreference(accountId, selected);
      select(selected);
      setPets(data);
    } catch (e) {
      if (ticket !== generation.current) return;
      toast(e);
      setFailed(true);
    } finally {
      if (ticket === generation.current) setBusy(false);
    }
  }
  function enter({ user, accessToken }) {
    setToken(accessToken, user._id);
    setPets([]);
    setUser(user);
    reload(user._id);
  }
  useEffect(() => {
    api
      .post("/auth/refresh", null, { params: { optional: "true" } })
      .then((r) => (r.status === 204 ? clear() : enter(r.data)))
      .catch((error) => {
        clear();
        if (error.response?.status !== 401)
          toast(
            "Could not restore your session. Check your connection and reload.",
          );
      });
    window.addEventListener("expired", clear);
    return () => window.removeEventListener("expired", clear);
  }, []);
  async function logout() {
    try {
      await api.post("/auth/logout");
      clear();
    } catch (e) {
      toast(e);
    }
  }
  function choose(value) {
    select(value);
    savePreference(user._id, value);
  }
  const active = pets.find((p) => p._id === id) || pets[0];
  return (
    <Context.Provider
      value={{
        user,
        enter,
        logout,
        pets,
        updateWeight: (id, weightKg) =>
          setPets((list) =>
            list.map((p) => (p._id === id ? { ...p, weightKg } : p)),
          ),
        reload: () => reload(),
        busy,
        failed,
        active,
        choose,
        toast,
      }}
    >
      {children}
      {message && (
        <div
          role="status"
          className="fixed z-50 bottom-6 left-1/2 -translate-x-1/2 rounded-xl bg-stone-900 text-white px-6 py-4 shadow-lg"
        >
          {message}
        </div>
      )}
    </Context.Provider>
  );
}
