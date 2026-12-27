export function fail(status, message) {
  throw Object.assign(new Error(message), { status, safe: true });
}
export function errors(err, req, res, next) {
  if (res.headersSent) return next(err);
  const send = (status, message, errors = []) =>
    res.status(status).json({ message, errors });
  if (err.safe) return send(err.status, err.message);
  if (err.code === 11000) return send(409, "Record already exists");
  if (err.name === "VersionError")
    return send(409, "Profile changed. Reload and try again.");
  if (err.name === "ValidationError") {
    const fields = Object.keys(err.errors).filter(
      (key) => !["passwordHash", "refreshTokens"].includes(key),
    );
    return send(
      400,
      fields.length
        ? "Check the following fields: " + fields.join(", ")
        : "Invalid record",
      fields,
    );
  }
  if (err.name === "MulterError")
    return send(400, "Choose one JPEG, PNG or WebP image up to 5 MB.");
  if (err.status === 413) return send(413, "JSON request exceeds 1 MB.");
  if (err.status >= 400 && err.status < 500)
    return send(err.status, "Invalid request");
  console.error("Internal request error", req.method);
  return send(500, "Something went wrong");
}
