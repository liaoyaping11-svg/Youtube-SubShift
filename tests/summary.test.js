const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('Summary is a fourth independent tab', () => {
  const html = read('sidepanel.html');
  const js = read('sidepanel.js');
  assert.match(html, /data-tab="summary"[^>]*data-i18n="tabSummary"/);
  assert.match(html, /data-panel="summary"[\s\S]*id="summaryContent"/);
  assert.match(js, /tabSummary:\s*"Summary"/);
  assert.match(js, /tabSummary:\s*"总结"/);
  assert.match(js, /tabName === "summary"[\s\S]*triggerSummary\(\)/);
});

test('Summary uses a separate lazy AI request and cache field', () => {
  const panel = read('sidepanel.js');
  const background = read('background.js');
  assert.match(panel, /action:\s*"summarizeTranscript"/);
  assert.match(panel, /summary:\s*currentSummary/);
  assert.match(panel, /currentSummary = cached\.summary \|\| null/);
  assert.match(background, /message\.action === "summarizeTranscript"/);
  assert.match(background, /async function handleSummarizeTranscript\(/);
  assert.match(background, /loadPromptSection\(\s*"summary\.md"/);
});

test('Summary prompt is transcript-only and beginner-friendly', () => {
  const prompt = read('prompts/summary.md');
  assert.match(prompt, /transcript is the ONLY source/i);
  assert.match(prompt, /beginner/i);
  assert.match(prompt, /immediately follow/i);
  assert.match(prompt, /everyday analogy/i);
  assert.match(prompt, /Do not add any viewpoint, case, fact, number, conclusion, or implication/i);
  assert.match(prompt, /Do not omit key information/i);
  assert.match(prompt, /## System prompt[\s\S]*## User prompt/);
});

test('Existing Transcript Overview and Notes tab identities remain present', () => {
  const html = read('sidepanel.html');
  for (const name of ['transcript','overview','notes']) {
    assert.match(html, new RegExp(`data-tab="${name}"`));
    assert.match(html, new RegExp(`data-panel="${name}"`));
  }
});
