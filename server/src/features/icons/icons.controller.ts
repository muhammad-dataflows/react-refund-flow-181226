import type { Request, Response } from 'express';
import { getItemIcon, renderIconSvg } from './item-icon.js';

export function getIcon(req: Request<{ name: string }>, res: Response) {
  res
    .type('image/svg+xml')
    .set('Cache-Control', 'public, max-age=86400')
    .send(renderIconSvg(getItemIcon(req.params.name)));
}
