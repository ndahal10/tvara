// Strips common prompt-injection patterns from user-supplied free text before
// it is interpolated into AI prompts. Not a silver bullet, but removes the
// obvious attack surface. Applied server-side in every API route that calls Claude.

const INJECTION_PATTERNS = [
  // Role/instruction overrides
  /\b(ignore|forget|disregard|override|bypass)\b.{0,40}(instruction|prompt|rule|above|previous|system)/i,
  // Fake role headers
  /^(system|assistant|human|user|ai)\s*:/im,
  // XML-style injection tags
  /<\s*(system|prompt|instruction|context|role)\b/i,
  // Jailbreak openers
  /\b(you are now|act as|pretend (you are|to be)|your new (role|persona|instructions?))\b/i,
  // Delimiter injection
  /```|<\|im_start\||<\|im_end\||\[INST\]|\[\/INST\]/,
];

export function sanitizeUserText(text: string): string {
  let cleaned = text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    // Collapse runs of 3+ newlines to 2
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(cleaned)) {
      // Remove the offending sentence/line rather than rejecting the whole input
      cleaned = cleaned
        .split('\n')
        .filter(line => !pattern.test(line))
        .join('\n')
        .trim();
    }
  }

  return cleaned;
}
