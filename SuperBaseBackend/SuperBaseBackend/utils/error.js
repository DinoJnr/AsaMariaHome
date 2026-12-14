export class HttpError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// The pages read err.response.data.message (and .code for INSUFFICIENT_FUNDS).
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, _req, res, _next) => {
  if (!err.status) console.error(err);
  res.status(err.status || 500).json({
    message: err.status ? err.message : 'Something went wrong. Please try again.',
    ...(err.code ? { code: err.code } : {}),
  });
};
