const categoryIcons = Object.freeze({
  bag: '◇',
  shirt: '⌑',
  house: '⌂',
  sparkles: '✦',
  gift: '□',
});

export function getCategoryIcon(icon) {
  return categoryIcons[icon] ?? '✦';
}
