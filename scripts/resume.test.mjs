import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const resume = new URL('../static/resume/', import.meta.url);
const html = await readFile(new URL('index.html', resume), 'utf8');
const css = await readFile(new URL('resume.css', resume), 'utf8');

test('public resume has its load marker and no private contact or executable content', () => {
  assert.match(html, /<main id="resume-content">/);
  assert.doesNotMatch(html, /data-email|mailto:|tel:|[\w.+-]+@[\w.-]+\.[a-z]{2,}/i);
  assert.doesNotMatch(html, /<script\b|\son\w+\s*=|<iframe\b|<base\b/i);
  assert.doesNotMatch(html + css, /\/__|\b[A-Z]:[\\/]|file:\/\//i);
});

test('external links open separately and resource references stay local', async () => {
  const links = [...html.matchAll(/<a\b([^>]+)>/g)];
  assert.ok(links.length > 0);
  for (const [, attributes] of links) {
    assert.match(attributes, /href="https:\/\/[^"]+"/);
    assert.match(attributes, /target="_blank"/);
    assert.match(attributes, /rel="noopener noreferrer"/);
  }
  const stylesheets = [...html.matchAll(/<link\b[^>]*href="([^"]+)"/g)];
  assert.deepEqual(stylesheets.map(([, href]) => href), ['resume.css']);
  assert.doesNotMatch(html, /<(?:img|source|video|audio|embed|object)\b/i);
  assert.doesNotMatch(css, /@import\b/i);
  for (const [, path] of css.matchAll(/url\('([^']+)'\)/g)) {
    assert.match(path, /^fonts\/[\w-]+\.woff2$/);
    assert.ok((await readFile(new URL(path, resume))).length > 0);
  }
});

test('resume includes only the five used fonts with their redistribution notices', async () => {
  const fonts = [...css.matchAll(/url\('fonts\/([^']+)'\)/g)].map(([, font]) => font).sort();
  assert.deepEqual(fonts, [
    'IBMPlexSans-Medium.woff2',
    'IBMPlexSans-Regular.woff2',
    'IBMPlexSans-SemiBold.woff2',
    'Outfit-Medium.woff2',
    'Outfit-SemiBold.woff2'
  ]);
  const notices = await readFile(new URL('fonts/FONT-LICENSES.txt', resume), 'utf8');
  for (const font of fonts) assert.ok(notices.includes(font));
  assert.match(notices, /SIL OPEN FONT LICENSE Version 1\.1/);
  assert.match(notices, /Copyright 2021 The Outfit Project Authors/);
  assert.match(notices, /Copyright © 2017 IBM Corp/);
});
