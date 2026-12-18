/** Order matters: first match wins, so specific rules ("chocolate muffin") come before general ones ("chocolate"). */
const ICON_RULES: ReadonlyArray<[RegExp, string]> = [
  [/matcha|green tea/i, '🍵'],
  [/chocolate(?!.*(muffin|cake|croissant))/i, '🍫'],
  [/croissant/i, '🥐'],
  [/muffin|cupcake/i, '🧁'],
  [/cake/i, '🍰'],
  [/sandwich/i, '🥪'],
  [/iced|frappe|cold brew/i, '🥤'],
  [/latte|americano|espresso|macchiato|flat white|cappuccino|mocha|coffee/i, '☕'],
];

export const DEFAULT_ITEM_ICON = '🍽️';

export function getItemIcon(name: string): string {
  return ICON_RULES.find(([pattern]) => pattern.test(name))?.[1] ?? DEFAULT_ITEM_ICON;
}

const EMOJI_FONTS = "'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif";

/** Only the chosen emoji goes into the SVG, never the user-supplied name, so it can't inject markup. */
export function renderIconSvg(emoji: string): string {
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">' +
    `<text x="32" y="34" text-anchor="middle" dominant-baseline="central" font-size="44" font-family="${EMOJI_FONTS}">${emoji}</text>` +
    '</svg>'
  );
}
