import { type Request, type Response } from "express";

export const overview = (req: Request, res: Response) => {
  return res.status(200).json({
    status: true,
    overview: res.locals.overview,
  });
};
