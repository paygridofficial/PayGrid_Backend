import { Types } from "mongoose";

export interface TokenPayload {
  id: Types.ObjectId | string;
}
