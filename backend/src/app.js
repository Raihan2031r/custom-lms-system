const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const env = require('./config/env');
const apiRoutes = require('./routes');
const { attachRequestId, httpLogger } = require('./middlewares/requestLogger');
const { createRateLimiter } = require('./middlewares/rateLimiter');
const notFound = require('./middlewares/notFound');
const errorHandler = require('./middlewares/errorHandler');
const { sendSuccess } = require('./utils/response');

const app = express();

// 1. Request ID & HTTP Request Logger
app.use(attachRequestId);
app.use(httpLogger);

// 2. Security Headers & CORS
app.use(helmet());
app.use(
  cors({
    origin: env.corsOrigin === '*' ? '*' : env.corsOrigin.split(',').map((o) => o.trim()),
    credentials: env.corsOrigin !== '*',
  })
);

// 3. Global Rate Limiter
app.use(
  '/api',
  createRateLimiter({
    windowMs: 15 * 60 * 1000,
    maxRequests: 300,
  })
);

// 4. Body Parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 5. Root Endpoint
app.get('/', (req, res) => {
  return sendSuccess(res, {
    message: 'Selamat datang di LMS System REST API',
    data: {
      version: '1.0.0',
      healthCheck: '/api/health',
      endpoints: [
        '/api/auth',
        '/api/users',
        '/api/courses',
        '/api/enrollments',
        '/api/sections',
        '/api/posts',
        '/api/comments',
        '/api/submissions',
        '/api/grades',
        '/api/groups',
      ],
    },
  });
});

// 6. API Routes
app.use('/api', apiRoutes);

// 7. 404 Not Found & Global Error Handler Middlewares
app.use(notFound);
app.use(errorHandler);

module.exports = app;
