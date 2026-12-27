import { seedHealth } from "./utils/seedHealth.js";
import Meal from "./models/MealSchedule.js";
import Reminder from "./models/Reminder.js";
import { connect } from "./config/db.js";
import User from "./models/User.js";
import Pet from "./models/Pet.js";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
await connect();
try {
  const email = "demo@plawplus.test";
  let user = await User.findOne({ email });
  if (!user)
    user = await User.create({
      name: "Demo Owner",
      email,
      passwordHash: await bcrypt.hash("MapleMilo42!", 12),
    });
  else if (
    !(await bcrypt.compare(
      "MapleMilo42!",
      (await User.findById(user.id).select("+passwordHash")).passwordHash,
    ))
  )
    throw Error("Demo address already in use");
  for (const pet of [
    {
      name: "Milo",
      species: "Cat",
      breed: "Domestic Shorthair",
      color: "Orange tabby",
      gender: "Male",
      weightKg: 4.8,
      dateOfBirth: "2023-08-10",
      photo: "/milo.jpg",
      bio: "Window watcher and expert napper.",
      dietNotes: "Wet food twice a day",
      groomingStyle: "Weekly brushing",
    },
    {
      name: "Maple",
      species: "Dog",
      breed: "Golden Retriever",
      gender: "Female",
      weightKg: 26,
      dateOfBirth: "2022-04-15",
      photo: "/maple.jpg",
      color: "Golden",
      allergies: ["Chicken"],
      bio: "Loves long walks and collecting sticks.",
      dietNotes: "Salmon and rice kibble",
      groomingStyle: "Brush daily",
    },
  ])
    await Pet.updateOne(
      { ownerId: user.id, name: pet.name },
      { $setOnInsert: pet },
      { upsert: true },
    );
  for (const [
    name,
    portion,
    foodType,
    morning,
    evening,
    title,
    category,
    timeOfDay,
  ] of [
    [
      "Maple",
      "120 g",
      "Dry Kibble",
      "07:30",
      "18:00",
      "Evening walk",
      "Walk",
      "18:45",
    ],
    [
      "Milo",
      "85 g",
      "Wet Food",
      "08:00",
      "18:30",
      "Brush coat",
      "Grooming",
      "20:00",
    ],
  ]) {
    const pet = await Pet.findOne({ ownerId: user.id, name });
    const scope = { ownerId: user.id, petId: pet.id };
    await seedHealth(scope, pet);
    for (const [mealName, time] of [
      ["Breakfast", morning],
      ["Dinner", evening],
    ]) {
      await Meal.updateOne(
        { ...scope, mealName },
        { $setOnInsert: { portion, foodType, timeOfDay: time } },
        { upsert: true },
      );
    }
    await Reminder.updateOne(
      { ...scope, title },
      { $setOnInsert: { category, timeOfDay } },
      { upsert: true },
    );
  }
  console.info(
    "Demo ready:",
    await Pet.countDocuments({ ownerId: user.id }),
    "pets",
  );
} finally {
  await mongoose.disconnect();
}
