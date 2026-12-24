const BLOCKED_WORDS = [
  'fuck',
  'shit',
  'bitch',
  'asshole',
  'bastard',
  'madarchod',
  'behenchod',
  'bhenchod',
  'bhosdike',
  'chutiya',
  'chutiye',
  'gandu',
  'harami',
  'kamina',
  'kutta',
  'randi',
  'lavde',
  'laude',
];

export function matchesBlocklist(text) {
  const normalized = text.toLowerCase();
  return BLOCKED_WORDS.some((word) => {
    const pattern = new RegExp(`\\b${word}\\b`, 'i');
    return pattern.test(normalized);
  });
}
