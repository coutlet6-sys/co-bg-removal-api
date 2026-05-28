import express from "express";
import cors from "cors";
import { config } from "./config.js";
import healthRoutes from "./routes/health.js";
import removeBackgroundRoutes from "./routes/remove-background.js";

const app = express();

app.use(cors());
app.use(
  express.json({
    limit: `${config.maxImageMb}mb`
  })
);

app.use(healthRoutes);
app.use(removeBackgroundRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: "Not found"
  });
});

app.use((error, _req, res, _next) => {
  const message = error?.code === "LIMIT_FILE_SIZE" ? `Image exceeds ${config.maxImageMb}MB limit` : "Server error";

  res.status(error?.code === "LIMIT_FILE_SIZE" ? 413 : 500).json({
    success: false,
    error: message
  });
});

app.listen(config.port, config.host, () => {
  console.log(`co-bg-removal-api listening on http://${config.host}:${config.port}`);
});
