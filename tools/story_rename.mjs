#!/usr/bin/env node
// Name-mapping utility for Story Mode's original-name pass.
//
// Source of truth is STORY_RENAME_MAP.json at the repo root:
//   replacements  old -> new tokens/phrases used in displayed story text
//   speaker_only  old -> new tokens only valid inside speaker names/labels
//   title_words   lowercase word map for generated dialogue scene titles
//   paths         corpus folder / walkthrough path renames
//
// Usage:
//   node tools/story_rename.mjs                    # validate map + round-trip self-test
//   node tools/story_rename.mjs apply <files...>   # rename text files in place
//   node tools/story_rename.mjs revert <files...>  # restore original names in place

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(__dirname, '..');
export const MAP_PATH = path.join(ROOT, 'STORY_RENAME_MAP.json');
export const renameMap = JSON.parse(fs.readFileSync(MAP_PATH, 'utf8'));

const BOUNDARY_BEFORE = '(?<![\\p{L}\\p{N}_])';
const BOUNDARY_AFTER = '(?![\\p{L}\\p{N}_])';
const SUFFIX = "(['’][sS]?|[sS])?";
const regexEsc = ch => ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Match accented keys with or without their diacritic (Snûne/Selune) and
// straight or curly apostrophes in either direction.
function charPattern(ch) {
  if (ch === "'" || ch === '’') return "['’]";
  if (ch.charCodeAt(0) > 127) {
    const base = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (base.length === 1 && base !== ch) {
      const variants = [...new Set([ch, base])];
      return `(?:${variants.map(regexEsc).join('|')})`;
    }
  }
  return regexEsc(ch);
}
function keyPattern(key) {
  return [...key].map(charPattern).join('');
}
function normalizeKey(s) {
  return s
    .replace(/[’‘]/g, "'")
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}
function isAllCapsWord(s) {
  const letters = s.replace(/[^\p{L}]/gu, '');
  return letters.length > 0 && letters === letters.toUpperCase() && letters !== letters.toLowerCase();
}

const matcherCache = new Map();
function buildMatcher(entries, cacheKey) {
  if (matcherCache.has(cacheKey)) return matcherCache.get(cacheKey);
  const byLower = new Map();
  const patterns = new Map(); // pattern string -> entry (dedupe uppercase variants)
  for (const [key, val] of entries) {
    const list = byLower.get(normalizeKey(key).toLowerCase()) || [];
    list.push({ key, val });
    byLower.set(normalizeKey(key).toLowerCase(), list);
    const variants = [key];
    const upper = key.toUpperCase();
    if (upper !== key) variants.push(upper);
    for (const v of variants) {
      const p = keyPattern(v);
      const prev = patterns.get(p);
      if (!prev) { patterns.set(p, { key, val }); continue; }
      const sameUpper = normalizeKey(prev.val).toUpperCase() === normalizeKey(val).toUpperCase();
      if (!sameUpper) {
        throw new Error(`Ambiguous replacement pattern ${p}: ${prev.key} -> ${prev.val} vs ${key} -> ${val}`);
      }
    }
  }
  const ordered = [...patterns.entries()]
    .map(([pattern, entry]) => ({ pattern, ...entry }))
    .sort((a, b) => b.key.length - a.key.length || b.pattern.length - a.pattern.length);
  const source = BOUNDARY_BEFORE + '(?:' + ordered.map(e => e.pattern).join('|') + ')' + SUFFIX + BOUNDARY_AFTER;
  const re = new RegExp(source, 'gu');
  const matcher = { re, byLower, entries };
  matcherCache.set(cacheKey, matcher);
  return matcher;
}

function runReplace(text, entries, cacheKey, expandSuffix = true) {
  if (!text) return text;
  const { re, byLower } = buildMatcher(entries, cacheKey);
  re.lastIndex = 0;
  return text.replace(re, (...args) => {
    const match = args[0];
    const suffix = args[1];
    const core = suffix ? match.slice(0, match.length - suffix.length) : match;
    const list = byLower.get(normalizeKey(core).toLowerCase());
    if (!list || !list.length) return match;
    const allCaps = isAllCapsWord(core);
    const norm = normalizeKey(core);
    let chosen = list.find(e => normalizeKey(e.key) === norm);
    if (!chosen) chosen = list.find(e => e.key === e.key.toUpperCase()) || list[0];
    let out = allCaps ? chosen.val.toUpperCase() : chosen.val;
    if (suffix) {
      if (suffix === "'" || suffix === '’') {
        // Preserve bare trailing apostrophe as-is. This keeps JS string delimiters intact
        // and leaves classical possessives unchanged (Karsus' -> Kaelor').
        out += suffix;
      } else {
        out += suffix;
      }
    }
    return expandSuffix ? out : chosen.val;
  });
}

const replacementEntries = Object.entries(renameMap.replacements || {});
const speakerEntries = [...replacementEntries, ...Object.entries(renameMap.speaker_only || {})];

// Reverse tables for reverting names later.
const reverseEntries = [];
const reverseSeen = new Map();
function addReverse(newVal, oldVal) {
  const prev = reverseSeen.get(newVal);
  if (prev && prev !== oldVal) throw new Error(`Reverse map collision: ${JSON.stringify(newVal)} -> ${prev} / ${oldVal}`);
  if (!prev) { reverseSeen.set(newVal, oldVal); reverseEntries.push([newVal, oldVal]); }
}
for (const [oldVal, newVal] of replacementEntries) addReverse(newVal, oldVal);
const reverseSpeakerEntries = [...reverseEntries];
for (const [oldVal, newVal] of Object.entries(renameMap.speaker_only || {})) {
  addReverse(newVal, oldVal);
  reverseSpeakerEntries.push([newVal, oldVal]);
}
const titleEntries = Object.entries(renameMap.title_words || {});
const reverseWithTitles = reverseSpeakerEntries.slice();
{
  const seen = new Set(reverseWithTitles.map(([k]) => k));
  for (const [oldWord, newWord] of titleEntries) {
    if (!seen.has(newWord)) { reverseWithTitles.push([newWord, oldWord]); seen.add(newWord); }
  }
}

export function renameText(text) {
  return runReplace(text, replacementEntries, 'forward-text');
}
export function renameSpeaker(text) {
  return runReplace(text, speakerEntries, 'forward-speaker');
}
export function renameAll(text) {
  return runReplace(text, speakerEntries, 'forward-speaker');
}
export function renameTitle(title) {
  const words = renameMap.title_words || {};
  return String(title).replace(/_/g, ' ').replace(/[A-Za-zÀ-ÿ0-9']+/g, w => {
    if (Object.prototype.hasOwnProperty.call(words, w)) return words[w];
    const low = w.toLowerCase();
    return Object.prototype.hasOwnProperty.call(words, low) ? words[low] : w;
  });
}
export function revertText(text, { speaker = true, titles = true } = {}) {
  let entries = speaker ? reverseSpeakerEntries : reverseEntries;
  if (titles) entries = reverseWithTitles;
  return runReplace(text, entries, speaker ? (titles ? 'reverse-all' : 'reverse-speaker') : 'reverse-text');
}

export function validateMap({ quiet = false } = {}) {
  const errors = [];
  const err = msg => errors.push(msg);
  const replacements = renameMap.replacements || {};
  const speakerOnly = renameMap.speaker_only || {};
  const allForward = [...Object.entries(replacements), ...Object.entries(speakerOnly)];
  const oldKeys = new Set(allForward.map(([k]) => k));
  const oldLower = new Map([...oldKeys].map(k => [k.toLowerCase(), k]));
  const newVals = new Map();
  for (const [k, v] of allForward) {
    if (!k || !v) err(`empty mapping entry: ${JSON.stringify([k, v])}`);
    if (newVals.has(v)) err(`duplicate new value: ${v} <- ${newVals.get(v)} and ${k}`);
    newVals.set(v, k);
    if (oldKeys.has(v)) err(`new value is also an old key: ${k} -> ${v}`);
    if (oldLower.has(v.toLowerCase()) && oldLower.get(v.toLowerCase()) !== k) err(`case collision with old key: ${k} -> ${v} vs ${oldLower.get(v.toLowerCase())}`);
    if (k in replacements && k in speakerOnly) err(`key in both sections: ${k}`);
  }
  // Forward replacement values must not themselves contain any mapped old token.
  for (const [k, v] of allForward) {
    const f = k in speakerOnly && !(k in replacements) ? runReplace(v, speakerEntries, 'forward-speaker') : renameText(v);
    if (f !== v) err(`new value is not idempotent: ${k} -> ${v} -> ${f}`);
  }
  // Every old key -> new -> old must round-trip, and all-caps must stay all-caps.
  for (const [k, v] of allForward) {
    const speaker = k in speakerOnly && !(k in replacements);
    const forward = speaker ? renameSpeaker(k) : renameText(k);
    if (forward !== v) err(`forward mismatch: ${k} -> ${forward}, expected ${v}`);
    const back = revertText(forward);
    if (back !== k) err(`round-trip mismatch: ${k} -> ${forward} -> ${back}`);
    const upper = k.toUpperCase();
    if (upper !== k) {
      const fUpper = speaker ? renameSpeaker(upper) : renameText(upper);
      if (fUpper !== v.toUpperCase()) err(`uppercase mismatch: ${upper} -> ${fUpper}, expected ${v.toUpperCase()}`);
    }
  }
  // Title words should be lowercase, map back, and reverse cleanly.
  for (const [oldWord, newWord] of titleEntries) {
    if (oldWord !== oldWord.toLowerCase()) err(`title word not lowercase: ${oldWord}`);
    if (newWord !== newWord.toLowerCase()) err(`title replacement not lowercase: ${oldWord} -> ${newWord}`);
    if (renameTitle(oldWord) !== newWord) err(`title forward mismatch: ${oldWord} -> ${renameTitle(oldWord)} != ${newWord}`);
    const back = revertText(renameTitle(oldWord));
    if (back !== oldWord) err(`title round-trip mismatch: ${oldWord} -> ${newWord} -> ${back}`);
  }
  for (const p of renameMap.paths || []) {
    if (!p.from || !p.to || p.from === p.to) err(`bad path rename: ${JSON.stringify(p)}`);
  }
  if (errors.length) {
    for (const e of errors) console.error('MAP ERROR:', e);
    throw new Error(`${errors.length} mapping validation error(s)`);
  }
  if (!quiet) {
    console.log(`STORY_RENAME_MAP.json OK: ${Object.keys(replacements).length} replacements, ${Object.keys(speakerOnly).length} speaker-only, ${titleEntries.length} title words, ${(renameMap.paths || []).length} path renames.`);
  }
  return true;
}

function main(argv) {
  const [cmd = 'check', ...rest] = argv;
  if (cmd === 'check' || cmd === '--check' || cmd === 'validate') {
    validateMap();
    return;
  }
  if (cmd !== 'apply' && cmd !== 'revert') {
    console.error('Usage: node tools/story_rename.mjs [check | apply <files...> | revert <files...>]');
    process.exit(2);
  }
  validateMap({ quiet: true });
  const files = rest.filter(f => !f.startsWith('--'));
  if (!files.length) { console.error('No files given.'); process.exit(2); }
  for (const f of files) {
    const full = path.resolve(process.cwd(), f);
    const before = fs.readFileSync(full, 'utf8');
    const after = cmd === 'apply' ? renameText(before) : revertText(before);
    if (after !== before) fs.writeFileSync(full, after);
    console.log(`${cmd}: ${f}${after === before ? ' (unchanged)' : ''}`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2));
}
