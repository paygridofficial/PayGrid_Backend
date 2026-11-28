import express, { type Application, type Request, type Response, type NextFunction, } from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import errorHandler from "./middlewares/errorHandler";

const app: Application = express();

app.use(express.json());
app.use(cors());
app.use(helmet());
app.use(morgan("combined"));

app.get("/", (req: Request, res: Response) => {
  res.status(200).json({
    status: "success",
    message: "PayGrid API is healthy",
  });
});

app.use((req: Request, res: Response, next: NextFunction) => {
  const error = new Error(
    `Can't find ${req.originalUrl} on this server`,
  ) as Error & { statusCode: number };

  error.statusCode = 404;
  next(error);
});

app.use(errorHandler);

export default app;
