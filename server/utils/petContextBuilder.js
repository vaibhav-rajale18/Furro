import { aiKey } from "../config/ai.js";
import Pet from "../models/Pet.js";
import Meal from "../models/MealSchedule.js";
import Medication from "../models/Medication.js";
import Vaccination from "../models/Vaccination.js";
import { status } from "./vaccineStatus.js";
import { localClock } from "./request.js";
import { fail } from "../middleware/errors.js";

function age(birth, day) {
  if (!birth) return "Age unknown";
  const now = new Date(day);
  const months =
    (now.getUTCFullYear() - birth.getUTCFullYear()) * 12 +
    now.getUTCMonth() -
    birth.getUTCMonth() -
    Number(now.getUTCDate() < birth.getUTCDate());
  if (months < 1) return "Under 1 month";
  if (months < 12) return months + (months === 1 ? " month" : " months");
  return Math.floor(months / 12) + (months < 24 ? " year" : " years");
}

export async function buildPetContext(ownerId, petId, timeZone) {
  const filter = { ownerId, petId };
  const day = localClock(timeZone).day;
  const [pet, meals, vaccines, medications] = await Promise.all([
    Pet.findOne(
      { _id: petId, ownerId },
      "-_id name photo species breed gender dateOfBirth weightKg allergies dietNotes groomingStyle bio",
    ).lean(),
    Meal.find(
      { ...filter, isActive: true },
      "-_id mealName foodType portion timeOfDay daysOfWeek",
    )
      .sort({ timeOfDay: 1 })
      .lean(),
    Vaccination.find(filter, "-_id name administeredDate nextDueDate")
      .sort({ nextDueDate: 1 })
      .lean(),
    Medication.find(
      { ...filter, isActive: true },
      "-_id name dosage frequency instructions",
    ).lean(),
  ]);
  if (!pet) fail(404, "Pet not found");
  const { photo, dateOfBirth, ...profile } = pet;
  profile.age = age(dateOfBirth, day);
  const vaccinations = vaccines.map((v) => ({
    ...v,
    status: status(v.nextDueDate, day),
  }));
  const summary = {
    ...profile,
    photo,
    allergiesCount: pet.allergies.length,
    activeMedsCount: medications.length,
    overdueVaccinesCount: vaccinations.filter((v) => v.status === "OVERDUE")
      .length,
    dailyMealsCount: meals.filter((m) =>
      m.daysOfWeek.includes(new Date(day).getUTCDay()),
    ).length,
    aiMode: aiKey() ? "live" : "fallback",
  };
  const text = Object.entries({
    today: day,
    profile,
    activeMeals: meals,
    vaccinations,
    activeMedications: medications,
  })
    .map(([label, value]) => label + ": " + JSON.stringify(value))
    .join("\n");
  return { summary, meals, vaccinations, medications, text };
}
