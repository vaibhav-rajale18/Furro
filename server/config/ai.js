// Configure live credentials only in server/.env or the API host's environment.
export function aiKey() {
  const key = process.env.AI_API_KEY?.trim();
  return key && key !== "your-api-key-here" ? key : "";
}
