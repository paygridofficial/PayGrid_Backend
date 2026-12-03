import express, { type Application, type Request, type Response, type NextFunction, } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import morgan from "morgan";
import errorHandler from "./middlewares/errorHandler";
import routes from "./routes";
import requestContextMiddleware from "./middlewares/requestContext";

const app: Application = express();

app.use(express.json());
app.use(cors());
app.use(cookieParser());
app.use(helmet());
app.use(morgan("combined"));
app.use(requestContextMiddleware);

app.use('/', routes())
app.use(errorHandler);

export default app;
