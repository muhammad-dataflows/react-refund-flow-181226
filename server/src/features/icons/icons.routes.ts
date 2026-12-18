import { Router } from 'express';
import { getItemIcon } from './item-icon.js';

export const iconsRouter = Router();

const EMOJI_FONTS = "'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif";

/** Only the chosen emoji goes into the SVG, never the user-supplied name, so it can't inject markup. */
export function renderIconSvg(emoji: string): string {
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">' +
    `<text x="32" y="34" text-anchor="middle" dominant-baseline="central" font-size="44" font-family="${EMOJI_FONTS}">${emoji}</text>` +
    '</svg>'
  );
}

iconsRouter.get('/:name', (req, res) => {
  res
    .type('image/svg+xml')
    .set('Cache-Control', 'public, max-age=86400')
    .send(renderIconSvg(getItemIcon(req.params.name)));
});
