// middlewares/requestId.js  -> app.use(requestId) as the FIRST middleware in index.js
import crypto from 'crypto';

export const requestId = (req, res, next) => {
  req.id = crypto.randomUUID();
  res.setHeader('X-Request-Id', req.id);
  next();
};
