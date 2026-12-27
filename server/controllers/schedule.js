import { id, scope, localClock } from "../utils/request.js";
import Pet from "../models/Pet.js";
import Meal from "../models/MealSchedule.js";
import Reminder from "../models/Reminder.js";
import { validDate } from "../models/scheduled.js";
import { fail } from "../middleware/errors.js";
function date(value) {
  if (!validDate(value)) fail(400, "Use a valid YYYY-MM-DD date");
  return value;
}
function find(Model, filter) {
  return Model.find(filter)
    .sort({ timeOfDay: 1, _id: 1 })
    .populate({
      path: "petId",
      select: "name photo species",
      match: { ownerId: filter.ownerId },
    })
    .lean();
}
export function actions(Model) {
  const fields = [
    "petId",
    "timeOfDay",
    "notes",
    "isActive",
    ...(Model === Meal
      ? ["mealName", "portion", "foodType", "daysOfWeek"]
      : ["title", "category", "repeat", "dueDate"]),
  ];
  const key = (req) => ({ _id: id(req.params.id), ownerId: req.user._id });
  return {
    async list(req, res) {
      const filter = await scope(req);
      if (Model === Reminder && req.query.category !== undefined) {
        if (typeof req.query.category !== "string")
          fail(400, "Invalid category");
        filter.category = req.query.category;
      }
      res.json(await find(Model, filter));
    },
    async save(req, res) {
      const item = req.params.id
        ? await Model.findOne(key(req))
        : new Model({ ownerId: req.user._id });
      if (!item) fail(404, "Schedule not found");
      const body = req.body || {};
      if (
        Object.hasOwn(body, "petId") &&
        !(await Pet.exists({ _id: id(body.petId), ownerId: req.user._id }))
      )
        fail(404, "Pet not found");
      for (const field of fields)
        if (Object.hasOwn(body, field)) item[field] = body[field];
      await item.save();
      res.status(req.params.id ? 200 : 201).json(item);
    },
    async toggle(req, res) {
      const day = date(req.body?.date);
      const dates = "$completedDates";
      const item = await Model.findOneAndUpdate(
        key(req),
        [
          {
            $set: {
              completedDates: {
                $cond: [
                  { $in: [day, dates] },
                  { $setDifference: [dates, [day]] },
                  { $setUnion: [dates, [day]] },
                ],
              },
            },
          },
        ],
        { updatePipeline: true, returnDocument: "after" },
      );
      if (!item) fail(404, "Schedule not found");
      res.json(item);
    },
    async destroy(req, res) {
      if (!(await Model.findOneAndDelete(key(req))))
        fail(404, "Schedule not found");
      res.sendStatus(204);
    },
  };
}
export async function today(req, res) {
  const now = localClock(req.query.timeZone);
  const day = date(req.query.date ?? now.day);
  const weekday = new Date(day).getUTCDay();
  const filter = { ...(await scope(req)), isActive: true };
  const [meals, reminders] = await Promise.all([
    find(Meal, { ...filter, daysOfWeek: weekday }),
    find(Reminder, filter),
  ]);
  function occurs(r) {
    if (r.repeat === "ONCE") return day === r.dueDate;
    if (r.dueDate && day < r.dueDate) return false;
    return r.repeat === "DAILY" || new Date(r.dueDate).getUTCDay() === weekday;
  }
  const items = [...meals, ...reminders.filter(occurs)]
    .filter((r) => r.petId)
    .sort((a, b) => a.timeOfDay.localeCompare(b.timeOfDay))
    .map(({ completedDates, ...item }) => {
      const isCompleted = completedDates.includes(day);
      return {
        ...item,
        itemType: item.mealName ? "meal" : "reminder",
        isCompleted,
        isOverdue:
          !isCompleted &&
          (day < now.day || (day === now.day && item.timeOfDay < now.time)),
      };
    });
  const total = items.length,
    completed = items.filter((i) => i.isCompleted).length,
    overdue = items.filter((i) => i.isOverdue).length;
  res.json({
    date: day,
    items,
    summary: { total, completed, pending: total - completed, overdue },
  });
}
