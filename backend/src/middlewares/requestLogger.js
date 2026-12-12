const crypto = require('crypto');
const morgan = require('morgan');
const env = require('../config/env');

const attachRequestId = (req, res, next) => {
  const requestId = req.headers['x-request-id'] || crypto.randomUUID();
  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);
  next();
};

morgan.token('request-id', (req) => req.requestId || '-');

const httpLogger = morgan(
  env.nodeEnv === 'development'
    ? ':method :url :status :response-time ms - [:request-id]'
    : ':remote-addr :method :url :status :res[content-length] - :response-time ms [:request-id]'
);

module.exports = {
  attachRequestId,
  httpLogger,
};
