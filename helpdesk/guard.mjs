// Input guard: does this text look like a wallet recovery phrase or a raw private key? Deterministic, never left to the model.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const BIP39 = new Set(readFileSync(path.join(HERE, 'bip39-english.txt'), 'utf8').split(/\s+/).filter(Boolean));
const KEY_RE = /\b(?:0x)?[0-9a-fA-F]{64}\b/;
// 12 consecutive words of which at least 11 are BIP-39 words (one typo allowed), read as written and with each word's letters reversed. Plain sentences
// have many non-list words (the, does, from, ...).
const run12 = (w) => { for (let i = 0; i + 12 <= w.length; i++) { let n = 0; for (let j = i; j < i + 12; j++) if (BIP39.has(w[j])) n++; if (n >= 11) return true; } return false; };
export function looksLikeSeed(text) {
  const w = (String(text).toLowerCase().match(/[a-z]+/g) || []);
  return run12(w) || run12(w.map((x) => [...x].reverse().join('')));
}
// A key written in pieces: hex groups of 8 or more next to each other that come to 64 hex digits or more (an address, 40 digits, is not a piece).
const HEX_RUN = /(?:\b(?:0x)?[0-9a-f]{8,}\b[\s,;:|_\-/]*){2,}/gi;
const splitKey = (text) => { const t = String(text); return (t.match(HEX_RUN) || []).some((run) => { const g = run.match(/[0-9a-f]{8,}/gi).map((x) => x.replace(/^0x/i, '')); if (g.some((x) => x.length === 40)) return false; const total = g.join('').length; if (total !== 64) return total > 64;
  // Exactly 64 as two 32-hex values side by side is usually two hashes in one question, not one key in two pieces — unless the join is a deliberate
  // split mark (- | _ / ; :) or the text itself calls it a key. A plain space or comma between two complete values is left alone.
  if (g.length === 2 && g[0].length === 32 && g[1].length === 32) return /[-|_\/;:]/.test(run.replace(/[0-9a-fx]/gi, '')) || /\b(key|private|secret|seed|mnemonic)\b/i.test(t);
  return true; }); };
export const looksLikeSecret = (text) => looksLikeSeed(text) || KEY_RE.test(text) || splitKey(text);
