import { createContext, useContext, useEffect, useState, useRef } from "react";
import { api } from "../services/api";
import { useApp } from "./App";
import { checkAlarms, localDate } from "../utils/alarms";
const Context = createContext();
export const useSchedule = () => useContext(Context);
export function ScheduleProvider({ children }) {
  const { user, pets, toast } = useApp();
  const [timeline, setTimeline] = useState(),
    [error, setError] = useState(false);
  const seq = useRef(0);
  async function refresh() {
    const ticket = ++seq.current;
    try {
      const { data } = await api.get("/schedule/today", {
        params: {
          date: localDate(),
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        },
      });
      if (seq.current !== ticket) return;
      setTimeline(data);
      setError(false);
      const check = () => {
        if (seq.current === ticket) checkAlarms(user._id, data, toast);
      };
      if (navigator.locks)
        await navigator.locks.request("plawplus-alarms", check);
      else check();
    } catch {
      if (ticket === seq.current) setError(true);
    }
  }
  useEffect(() => {
    if (!user) return;
    refresh();
    const timer = setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    return () => {
      seq.current++;
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [user, pets]);
  async function toggle(item) {
    try {
      await api.patch("/" + item.itemType + "s/" + item._id + "/toggle", {
        date: timeline.date,
      });
      await refresh();
    } catch (err) {
      toast(err);
    }
  }
  return (
    <Context.Provider value={{ timeline, refresh, toggle, error }}>
      {children}
    </Context.Provider>
  );
}
