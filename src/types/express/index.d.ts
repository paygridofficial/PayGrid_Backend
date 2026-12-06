import type { HydratedDocument } from "mongoose";
import type { IBusinessRegistrationInterface } from "../interface/business.interface/registration";

declare global {
  namespace Express {
    interface Request {
      rawBody?: string;
      correlationId?: string;
      file?: {
        path: string;
        filename: string;
        mimetype: string;
        buffer: Buffer;
        originalname: string;
        size: number;
      };
      user?: HydratedDocument<IBusinessRegistrationInterface>;
    }
  }
}

export { };
