import mongoose from "mongoose";
import { scheduled } from "./scheduled.js";
export default mongoose.model(
  "MealSchedule",
  scheduled({
    mealName: { type: String, trim: true, required: true },
    portion: { type: String, trim: true, required: true },
    foodType: {
      type: String,
      required: true,
      enum: [
        "Dry Kibble",
        "Wet Food",
        "Home-Cooked",
        "Raw",
        "Treats",
        "Supplements",
      ],
      default: "Dry Kibble",
    },
    daysOfWeek: {
      type: [Number],
      default: [0, 1, 2, 3, 4, 5, 6],
      required: true,
      validate: (days) =>
        days.length > 0 &&
        days.every((d) => Number.isInteger(d) && d >= 0 && d <= 6) &&
        new Set(days).size === days.length,
    },
  }),
);
