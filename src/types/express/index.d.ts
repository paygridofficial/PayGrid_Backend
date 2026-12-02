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
      user?: {
        id: string;
        email?: string;
        role?: string;
      };
    }
  }
}

export { };
