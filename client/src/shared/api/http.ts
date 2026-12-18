import axios from 'axios';

/** Shared axios instance. In dev, Vite proxies /api to the Express server. */
export const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '/api',
  headers: { 'Content-Type': 'application/json' },
});
