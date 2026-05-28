import { Router } from "express";

const router = Router();

router.get("/health", (_req, res) => {
  res.json({
    success: true,
    service: "co-bg-removal-api",
    status: "ok"
  });
});

export default router;
