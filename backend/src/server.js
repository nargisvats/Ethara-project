import "dotenv/config";
import path from "path";
import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.js";
import projectRoutes from "./routes/projects.js";
import taskRoutes from "./routes/tasks.js";
import dashboardRoutes from "./routes/dashboard.js";

const app = express();
const port = Number(process.env.PORT) || 4000;

const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
app.use(
  cors({
    origin: [frontendUrl, "http://127.0.0.1:5173"],
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.use("/api/auth", authRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api", taskRoutes);
app.use("/api", dashboardRoutes);

const staticDir = process.env.SERVE_STATIC;
if (staticDir) {
  const abs = path.isAbsolute(staticDir) ? staticDir : path.resolve(process.cwd(), staticDir);
  app.use(express.static(abs));
  app.get(/^(?!\/api)(?!\/health).*/, (_req, res) => {
    res.sendFile(path.join(abs, "index.html"));
  });
}

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});
