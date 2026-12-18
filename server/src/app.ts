import cors from 'cors';
import express from 'express';
import { getHealth } from './features/health/health.controller.js';
import { getIcon } from './features/icons/icons.controller.js';
import { listOrdersPage, listOrderStatuses, resetOrderData } from './features/orders/orders.controller.js';
import { createRefund, listRefundChannels, listRefundReasons } from './features/refunds/refunds.controller.js';
import { errorHandler, notFoundHandler } from './shared/error-handlers.js';

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/api/health', getHealth);

  app.get('/api/orders', listOrdersPage);
  app.get('/api/orders/statuses', listOrderStatuses);
  app.post('/api/orders/reset', resetOrderData);

  app.get('/api/icons/:name', getIcon);

  app.get('/api/refunds/reasons', listRefundReasons);
  app.get('/api/refunds/channels', listRefundChannels);
  app.post('/api/refunds', createRefund);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
