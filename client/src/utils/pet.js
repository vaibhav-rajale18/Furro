export function age(date) {
  if (!date) return "Age unknown";
  const birth = new Date(date),
    now = new Date();
  const months =
    (now.getUTCFullYear() - birth.getUTCFullYear()) * 12 +
    now.getUTCMonth() -
    birth.getUTCMonth() -
    Number(now.getUTCDate() < birth.getUTCDate());
  if (months < 1) return "Under 1 month";
  if (months < 12) return months + (months === 1 ? " month" : " months");
  return Math.floor(months / 12) + (months < 24 ? " year" : " years");
}
export const weight = (p) =>
  p.weightKg != null ? p.weightKg + " kg" : "Weight unknown";
