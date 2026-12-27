import { resources, syncWeight } from "../controllers/health.js";
import { localClock } from "./request.js";
export async function seedHealth(scope, pet) {
  const dog = pet.name === "Maple";
  const anchor = Date.parse(localClock().day);
  const day = (n) => new Date(anchor + n * 86400000).toISOString().slice(0, 10);
  async function insert(type, key, fields) {
    await resources[type].updateOne(
      { ...scope, ...key },
      { $setOnInsert: fields },
      { upsert: true },
    );
  }
  for (const [name, due] of dog
    ? [
        ["Rabies", 14],
        ["DHPP", 120],
      ]
    : [
        ["FVRCP", -8],
        ["Rabies", null],
      ]) {
    await insert(
      "vaccinations",
      { name },
      {
        administeredDate: day((due ?? 0) - 365),
        nextDueDate: due === null ? null : day(due),
        vetName: "Dr. Patel",
        clinic: "Willow Veterinary Clinic",
      },
    );
  }
  await insert(
    "medications",
    { name: dog ? "Heartgard Plus" : "Revolution Plus" },
    {
      dosage: dog ? "1 chew" : "1 tube",
      frequency: "Monthly",
      prescribedBy: "Dr. Patel",
      startDate: day(-62),
    },
  );
  const weights = dog
    ? [24.6, 25.1, 25.6, 25.4, 26]
    : [4.4, 4.6, 4.5, 4.7, 4.8];
  if (!(await resources.weights.exists(scope))) {
    await resources.weights.insertMany(
      weights.map((weightKg, i) => ({
        ...scope,
        weightKg,
        recordedDate: day((i - 4) * 28),
      })),
    );
    await syncWeight(scope);
  }
}
