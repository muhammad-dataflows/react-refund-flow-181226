import cors from 'cors';
import express from 'express';
import { healthRouter } from './features/health/health.routes.js';
import { iconsRouter } from './features/icons/icons.routes.js';
import { ordersRouter } from './features/orders/orders.routes.js';
import { errorHandler, notFoundHandler } from './shared/error-handlers.js';

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.use('/api/health', healthRouter);
  app.use('/api/orders', ordersRouter);
  app.use('/api/icons', iconsRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
