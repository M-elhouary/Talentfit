import { Router } from "express";
import { authRouter } from "../modules/auth/auth.routes.js";
import { healthRouter } from "../modules/health/health.routes.js";
import { talentDashboardRouter } from "../modules/talent/dashboard.routes.js";
import { talentProfileRouter } from "../modules/talent/profile.routes.js";
import { friendshipsRouter } from "../modules/friends/friendships.routes.js";

const apiRouter = Router();

apiRouter.use("/health", healthRouter);
apiRouter.use("/v1/auth", authRouter);
apiRouter.use("/v1/talent", talentProfileRouter);
apiRouter.use("/v1/talent", talentDashboardRouter);
apiRouter.use("/v1/talent/friends", friendshipsRouter);

export { apiRouter };
