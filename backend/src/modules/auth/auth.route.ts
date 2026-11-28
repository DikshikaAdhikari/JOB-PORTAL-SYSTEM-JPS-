
import { Router } from "express";
import loginRouter from "./login/login.route.js";
import logoutRouter from "./logout/logout.route.js";
import refreshRouter from "./refresh/refresh.route.js";
import registerRouter from "./register/register.route.js";

const authRouter = Router();

authRouter.use("/register", registerRouter);
authRouter.use("/login", loginRouter);
authRouter.use("/refresh", refreshRouter);
authRouter.use("/logout", logoutRouter);

export default authRouter;
