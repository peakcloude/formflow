const express = require("express");
const cors = require("cors");
require("dotenv").config();
const { pool } = require("./db");

const app = express();
const PORT = process.env.PORT || 4000;
const FIELD_TYPES = new Set(["text", "textarea", "email", "number", "select", "checkbox", "date"]);
const asyncRoute = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
const badRequest = (message) => Object.assign(new Error(message), { status: 400 });

app.use(cors({ origin: process.env.FRONTEND_URL || "http://localhost:3000" }));
app.use(express.json({ limit: "1mb" }));

app.get("/", (req, res) => res.json({ message: "Welcome to FormFlow API", status: "running" }));
app.get("/api/health", (req, res) => res.status(200).json({
  service: "FormFlow Backend", status: "healthy",
  version: process.env.APP_VERSION || "development", timestamp: new Date().toISOString()
}));

function validateId(value) {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1) throw badRequest("A valid form ID is required");
  return id;
}
function validateField(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw badRequest("Field must be an object");
  const { label, type, required = false, options = [], position = 0 } = body;
  if (typeof label !== "string" || !label.trim() || label.length > 200) throw badRequest("Field label is required (max 200 characters)");
  if (!FIELD_TYPES.has(type)) throw badRequest(`Field type must be one of: ${[...FIELD_TYPES].join(", ")}`);
  if (typeof required !== "boolean") throw badRequest("required must be a boolean");
  if (!Array.isArray(options) || options.some((option) => typeof option !== "string")) throw badRequest("options must be an array of strings");
  if (!Number.isInteger(position) || position < 0) throw badRequest("position must be a non-negative integer");
  return { label: label.trim(), type, required, options, position };
}

app.post("/api/forms", asyncRoute(async (req, res) => {
  const { title, description = "" } = req.body || {};
  if (typeof title !== "string" || !title.trim() || title.length > 200) throw badRequest("title is required (max 200 characters)");
  if (typeof description !== "string") throw badRequest("description must be a string");
  const { rows } = await pool.query(
    "INSERT INTO forms (title, description) VALUES ($1, $2) RETURNING *", [title.trim(), description]
  );
  res.status(201).json(rows[0]);
}));

app.get("/api/forms", asyncRoute(async (req, res) => {
  const { rows } = await pool.query("SELECT * FROM forms ORDER BY created_at DESC");
  res.json(rows);
}));

app.get("/api/forms/:id", asyncRoute(async (req, res) => {
  const id = validateId(req.params.id);
  const formResult = await pool.query("SELECT * FROM forms WHERE id = $1", [id]);
  if (!formResult.rowCount) return res.status(404).json({ error: "Form not found" });
  const fields = await pool.query("SELECT * FROM form_fields WHERE form_id = $1 ORDER BY position, id", [id]);
  res.json({ ...formResult.rows[0], fields: fields.rows });
}));

app.post("/api/forms/:id/fields", asyncRoute(async (req, res) => {
  const id = validateId(req.params.id);
  const field = validateField(req.body);
  const { rows } = await pool.query(
    `INSERT INTO form_fields (form_id, label, type, required, options, position)
     SELECT $1, $2, $3, $4, $5::jsonb, $6 WHERE EXISTS (SELECT 1 FROM forms WHERE id = $1 AND published = FALSE)
     RETURNING *`, [id, field.label, field.type, field.required, JSON.stringify(field.options), field.position]
  );
  if (!rows.length) {
    const exists = await pool.query("SELECT 1 FROM forms WHERE id = $1", [id]);
    return res.status(exists.rowCount ? 409 : 404).json({ error: exists.rowCount ? "Published forms cannot be edited" : "Form not found" });
  }
  res.status(201).json(rows[0]);
}));

app.delete("/api/forms/:id/fields/:fieldId", asyncRoute(async (req, res) => {
  const id = validateId(req.params.id);
  const fieldId = validateId(req.params.fieldId);
  const result = await pool.query(
    `DELETE FROM form_fields ff USING forms f WHERE ff.id = $1 AND ff.form_id = $2 AND f.id = ff.form_id AND f.published = FALSE RETURNING ff.id`, [fieldId, id]
  );
  if (!result.rowCount) return res.status(404).json({ error: "Editable field not found" });
  res.status(204).end();
}));

app.post("/api/forms/:id/publish", asyncRoute(async (req, res) => {
  const id = validateId(req.params.id);
  const { rows } = await pool.query(
    `UPDATE forms SET published = TRUE, published_at = COALESCE(published_at, NOW())
     WHERE id = $1 AND EXISTS (SELECT 1 FROM form_fields WHERE form_id = $1) RETURNING *`, [id]
  );
  if (!rows.length) {
    const exists = await pool.query("SELECT 1 FROM forms WHERE id = $1", [id]);
    return res.status(exists.rowCount ? 400 : 404).json({ error: exists.rowCount ? "Add at least one field before publishing" : "Form not found" });
  }
  res.json(rows[0]);
}));

app.get("/api/forms/:id/published", asyncRoute(async (req, res) => {
  const id = validateId(req.params.id);
  const form = await pool.query("SELECT id, title, description, published_at FROM forms WHERE id = $1 AND published = TRUE", [id]);
  if (!form.rowCount) return res.status(404).json({ error: "Published form not found" });
  const fields = await pool.query("SELECT id, label, type, required, options, position FROM form_fields WHERE form_id = $1 ORDER BY position, id", [id]);
  res.json({ ...form.rows[0], fields: fields.rows });
}));

app.post("/api/forms/:id/submissions", asyncRoute(async (req, res) => {
  const id = validateId(req.params.id);
  const answers = req.body && req.body.answers;
  if (!answers || typeof answers !== "object" || Array.isArray(answers)) throw badRequest("answers must be an object keyed by field ID");
  const form = await pool.query("SELECT id FROM forms WHERE id = $1 AND published = TRUE", [id]);
  if (!form.rowCount) return res.status(404).json({ error: "Published form not found" });
  const fields = await pool.query("SELECT id, label, type, required, options FROM form_fields WHERE form_id = $1", [id]);
  const validIds = new Set(fields.rows.map((field) => String(field.id)));
  const fieldsById = new Map(fields.rows.map((field) => [String(field.id), field]));
  for (const [fieldId, value] of Object.entries(answers)) {
    const field = fieldsById.get(fieldId);
    if (!field) throw badRequest(`Unknown field ID: ${fieldId}`);
    if (value === null) continue;
    let valid = false;
    switch (field.type) {
      case "number": valid = typeof value === "number" && Number.isFinite(value); break;
      case "checkbox": valid = typeof value === "boolean"; break;
      case "email": valid = typeof value === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value); break;
      case "select": valid = typeof value === "string" && (!field.options.length || field.options.includes(value)); break;
      default: valid = typeof value === "string";
    }
    if (!valid) throw badRequest(`Invalid answer for ${field.type} field ${field.label}`);
  }
  for (const field of fields.rows) {
    const value = answers[field.id];
    if (field.required && (value === undefined || value === null || (typeof value === "string" && !value.trim()))) {
      throw badRequest(`Field is required: ${field.label}`);
    }
  }
  const { rows } = await pool.query("INSERT INTO submissions (form_id, answers) VALUES ($1, $2::jsonb) RETURNING id, form_id, submitted_at", [id, JSON.stringify(answers)]);
  res.status(201).json(rows[0]);
}));

app.get("/api/forms/:id/submissions", asyncRoute(async (req, res) => {
  const id = validateId(req.params.id);
  const form = await pool.query("SELECT 1 FROM forms WHERE id = $1", [id]);
  if (!form.rowCount) return res.status(404).json({ error: "Form not found" });
  const { rows } = await pool.query("SELECT id, form_id, answers, submitted_at FROM submissions WHERE form_id = $1 ORDER BY submitted_at DESC", [id]);
  res.json(rows);
}));

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid JSON body" });
  console.error("API request failed:", err.message);
  res.status(err.status || 500).json({ error: err.status ? err.message : "Internal server error" });
});

if (require.main === module) {
  app.listen(PORT, "0.0.0.0", () => console.log(`FormFlow API running on port ${PORT}`));
}
module.exports = { app, pool };
