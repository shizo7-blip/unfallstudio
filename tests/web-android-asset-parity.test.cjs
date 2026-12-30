/* SPDX-License-Identifier: GPL-3.0-or-later */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const web = path.resolve(__dirname, '..');
const android = path.join(web, 'fdroid/app/src/main/assets/www');
const listFiles = dir => fs.readdirSync(dir, { withFileTypes: true })
  .filter(entry => entry.isFile()).map(entry => entry.name).sort();

// The current web app serves its static assets from the repository root.
// Repository documentation is excluded, except the offline handbook.
const webAssets = listFiles(web).filter(name =>
  /\.(?:js|css|html|png|webmanifest)$/.test(name) || name === 'handbook.md');
const androidOnly = ['android.js'];

test('Android contains all current web assets and only the documented native bridge in addition', () => {
  const actual = listFiles(android);
  const expected = [...webAssets, ...androidOnly].sort();
  assert.ok(webAssets.includes('app.js') && webAssets.includes('index.html'));
  assert.deepEqual(actual, expected);
});

test('All shared static assets except the platform-specific entry page are byte-identical', () => {
  for (const name of webAssets.filter(name => name !== 'index.html')) {
    const source = fs.readFileSync(path.join(web, name));
    const mirror = fs.readFileSync(path.join(android, name));
    assert.ok(source.equals(mirror), 'Web/Android asset mismatch: ' + name);
  }
});

test('Android entry page differs only in the platform label and native bridge script', () => {
  const source = fs.readFileSync(path.join(web, 'index.html'), 'utf8');
  const actual = fs.readFileSync(path.join(android, 'index.html'), 'utf8');
  const webLabel = '· Webansicht ·';
  const end = '</body></html>';
  assert.ok(source.includes(webLabel), 'Missing web platform label');
  assert.ok(source.includes(end), 'Missing entry page end');
  const expected = source.replace(webLabel, '· Android-Oberfläche ·')
    .replace(end, '<script src="android.js"></script>' + end);
  assert.ok(actual === expected, 'Android index.html has an undocumented difference from the web entry page');
});
