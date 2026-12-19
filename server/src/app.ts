import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";
import cookieParser from "cookie-parser";
import authRouter from "./routes/auth.js";
import categoryRouter from "./routes/categories.js";
import adminRouter from "./routes/admin/index.js";
import resourceRouter from "./routes/resources.js";
import runRouter from "./routes/runs.js";

const app = express();

app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGIN }));
app.use(express.json({ limit: "256kb" }));
app.use(cookieParser());

app.get("/api/v1/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/categories", categoryRouter);
app.use("/api/v1/resources", resourceRouter);
app.use("/api/v1/admin", adminRouter);
app.use("/api/v1/runs", runRouter);

app.use(notFound);
app.use(errorHandler);

export default app;
