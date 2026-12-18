import { Router } from "express";
import { authRouter } from "../modules/auth/auth.routes.js";
import { healthRouter } from "../modules/health/health.routes.js";
import { talentDashboardRouter } from "../modules/talent/dashboard.routes.js";
import { talentDirectoryRouter } from "../modules/talent/directory.routes.js";
import { talentProfileRouter } from "../modules/talent/profile.routes.js";
import { publicTalentProfileRouter } from "../modules/talent/public-profile.routes.js";
import { friendsRouter } from "../modules/friends/friends.routes.js";
import { messagesRouter } from "../modules/messages/messages.routes.js";
import { interviewPreparationRouter } from "../modules/preparation/preparation.routes.js";

const apiRouter = Router();

apiRouter.use("/health", healthRouter);
apiRouter.use("/v1/auth", authRouter);
apiRouter.use("/v1/talent", talentProfileRouter);
apiRouter.use("/v1/talent", talentDashboardRouter);
apiRouter.use("/v1/talent", talentDirectoryRouter);
apiRouter.use("/v1/talent", publicTalentProfileRouter);
apiRouter.use("/v1/talent", friendsRouter);
apiRouter.use("/v1/talent", messagesRouter);
apiRouter.use("/v1/interview", interviewPreparationRouter);

export { apiRouter };
