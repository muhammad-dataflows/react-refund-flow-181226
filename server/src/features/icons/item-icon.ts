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
