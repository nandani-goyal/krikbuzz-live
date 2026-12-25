const BLOCKED_WORDS = [
  'fuck',
  'shit',
  'bitch',
  'asshole',
  'bastard',
  'idiot',
  'stupid',
  'moron',
  'gadha',
  'ullu',
  'chirkut',
  'bc',
  'mc',
  'bkl',
  'bsdk',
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

// Matches whole words even when separated by spaces or punctuation (e.g. "g a d h a", "b.c").
const BLOCKED_PATTERNS = BLOCKED_WORDS.map((word) => {
  const letters = word.split('').join('[\\s._-]*');
  return new RegExp(`(?<![a-z0-9])${letters}(?![a-z0-9])`, 'i');
});

export function matchesBlocklist(text) {
  return BLOCKED_PATTERNS.some((pattern) => pattern.test(text));
}
