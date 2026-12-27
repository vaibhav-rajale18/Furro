import { readPreference, savePreference } from "./storage";
import { photoUrl } from "../services/api";
export const localDate = (now = new Date()) =>
  [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
export const alarmKey = (user) => "plawplus:alarms:" + user;
export function checkAlarms(user, timeline, toast) {
  const now = new Date();
  const key = alarmKey(user);
  if (readPreference(key) !== "on" || timeline.date !== localDate(now)) return;
  const due = [];
  for (const item of timeline.items) {
    if (item.isCompleted || item.timeOfDay !== now.toTimeString().slice(0, 5))
      continue;
    const tag = key + ":" + item._id;
    if (readPreference(tag) === timeline.date) continue;
    savePreference(tag, timeline.date);
    const message = [item.petId.name, item.title || item.mealName, item.portion]
      .filter(Boolean)
      .join(" · ");
    due.push(message);
    if (window.Notification?.permission === "granted") {
      try {
        new Notification("PlawPlus · " + item.timeOfDay, {
          tag,
          body: message,
          icon: photoUrl(item.petId.photo),
        });
      } catch {}
    }
  }
  if (due.length) toast(due.join(" • "));
}
