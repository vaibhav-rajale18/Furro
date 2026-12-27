import { status } from "../utils/vaccineStatus.js";
import Vaccination from "../models/Vaccination.js";
import Medication from "../models/Medication.js";
import WeightLog from "../models/WeightLog.js";
import Pet from "../models/Pet.js";
import { id, scope, localClock } from "../utils/request.js";
import { fail } from "../middleware/errors.js";
export const resources = {
  vaccinations: Vaccination,
  medications: Medication,
  weights: WeightLog,
};
const order = { recordedDate: 1, createdAt: 1, _id: 1 };
const newest = { recordedDate: -1, createdAt: -1, _id: -1 };
export async function syncWeight({ ownerId, petId }) {
  const log = await WeightLog.findOne({ ownerId, petId }).sort(newest);
  if (log)
    await Pet.updateOne(
      { _id: petId, ownerId },
      { $set: { weightKg: log.weightKg } },
    );
}
async function vaccines(filter, zone) {
  const today = localClock(zone).day;
  const rows = await Vaccination.find(filter).sort({ nextDueDate: 1 }).lean();
  return rows
    .sort((a, b) => Number(!a.nextDueDate) - Number(!b.nextDueDate))
    .map((row) => ({ ...row, status: status(row.nextDueDate, today) }));
}
export async function summary(req, res) {
  const filter = await scope(req);
  const [rows, activeMedications, latestWeights] = await Promise.all([
    vaccines(filter, req.query.timeZone),
    Medication.countDocuments({ ...filter, isActive: true }),
    WeightLog.aggregate([
      {
        $match: {
          ...filter,
          ...(filter.petId
            ? { petId: Pet.schema.path("_id").cast(filter.petId) }
            : {}),
        },
      },
      { $sort: newest },
      {
        $group: {
          _id: "$petId",
          weightKg: { $first: "$weightKg" },
          recordedDate: { $first: "$recordedDate" },
        },
      },
      { $project: { _id: 0, petId: "$_id", weightKg: 1, recordedDate: 1 } },
    ]),
  ]);
  res.json({
    overdueVaccines: rows.filter((v) => v.status === "OVERDUE").length,
    dueSoonVaccines: rows.filter((v) => v.status === "DUE_SOON").length,
    activeMedications,
    latestWeights,
  });
}
export function actions(Model) {
  const key = (req) => ({ ownerId: req.user._id, _id: id(req.params.id) });
  return {
    async list(req, res) {
      const filter = await scope(req);
      if (Model === Vaccination)
        return res.json(await vaccines(filter, req.query.timeZone));
      if (Model === Medication && req.query.activeOnly === "true")
        filter.isActive = true;
      res.json(
        await Model.find(filter).sort(
          Model === WeightLog ? order : { startDate: -1 },
        ),
      );
    },
    async save(req, res) {
      const body = req.body || {};
      const ownerId = req.user._id;
      const item = req.params.id
        ? await Model.findOne(key(req))
        : new Model({ ownerId, petId: id(body.petId) });
      if (
        !item ||
        (body.petId !== undefined && String(item.petId) !== id(body.petId)) ||
        !(await Pet.exists({ _id: item.petId, ownerId }))
      )
        fail(404, "Record or pet not found");
      for (const field of Object.keys(Model.schema.paths)) {
        if (
          ["ownerId", "petId", "_id", "__v", "createdAt", "updatedAt"].includes(
            field,
          ) ||
          !Object.hasOwn(body, field)
        )
          continue;
        item[field] = body[field] === "" ? undefined : body[field];
      }
      if (
        item.nextDueDate < item.administeredDate ||
        item.endDate < item.startDate
      )
        fail(400, "End or due date cannot precede the first date");
      await item.save();
      if (Model === WeightLog) await syncWeight(item);
      res.status(req.params.id ? 200 : 201).json(item);
    },
    async destroy(req, res) {
      const item = await Model.findOneAndDelete(key(req));
      if (!item) fail(404, "Record not found");
      if (Model === WeightLog) await syncWeight(item);
      res.sendStatus(204);
    },
  };
}
