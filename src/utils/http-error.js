export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function methodNotAllowed(allow) {
  return (req, res) => {
    res.set('Allow', allow).status(405).json({ error: `Method ${req.method} is not allowed` });
  };
}