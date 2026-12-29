const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
const { NVL_SITES, nvlScriptsFor } = require('../src/features.js');
const entries = manifest.content_scripts;

test('manifest.json loads every feature in src/features.js, in order', () => {
  NVL_SITES.forEach((site, i) => {
    const entry = entries[i];
    const all = nvlScriptsFor(site);
    assert.deepEqual(entry.matches, site.matches);
    assert.deepEqual(entry.js, all.js, `${site.id} js`);
    assert.deepEqual(entry.css || [], all.css, `${site.id} css`);
  });
});

test('every feature with a switch checks it', () => {
  for (const site of NVL_SITES) {
    for (const feature of site.features.filter((f) => f.inSettings)) {
      const key = `${site.id}:${feature.id}`;
      const files = site.files.filter(([, id]) => id === feature.id).map(([file]) => file);
      for (const file of files) {
        const code = read(file);
        assert.ok(code.includes(`isOn('${key}')`) || code.includes(`data-nvl-off~="${key}"`), `${file} ignores its switch ${key}`);
      }
    }
  }
});

const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

const names = (list) => list.split(',').map((n) => n.trim().split(/\s|:/)[0]).filter(Boolean);

// Names a script puts on NoVideoLoop.
const provided = (code) => {
  const out = [];
  const core = code.match(/^const NoVideoLoop = [\s\S]*?\n {2}return \{([\s\S]*?)\n {2}\};/m);
  if (core) out.push(...names(core[1].replace(/\/\/.*$/gm, '')));
  for (const [, list] of code.matchAll(/Object\.assign\(NoVideoLoop, \{([^}]*)\}\)/g)) out.push(...names(list));
  for (const [, name] of code.matchAll(/NoVideoLoop\.(\w+) = /g)) out.push(name);
  return out;
};

// Names a script takes from NoVideoLoop.
const used = (code) => {
  const out = [];
  for (const [, list] of code.matchAll(/const \{([^}]*)\} = NoVideoLoop;/g)) out.push(...names(list));
  for (const [, name] of code.matchAll(/NoVideoLoop\.(\w+)\b(?! = )/g)) out.push(name);
  return out;
};

for (const entry of entries) {
  test(`scripts for ${entry.matches[0]} only use names earlier scripts provide`, () => {
    const known = new Set();
    for (const file of entry.js) {
      const code = read(file);
      for (const name of used(code)) {
        assert.ok(known.has(name) || provided(code).includes(name), `${file} uses NoVideoLoop.${name} before it is provided`);
      }
      for (const name of provided(code)) known.add(name);
    }
  });
}

test('every file the manifest and feature list name exists', () => {
  const files = [manifest.background.service_worker, manifest.action.default_popup, manifest.options_ui.page];
  for (const entry of entries) files.push(...(entry.js || []), ...(entry.css || []));
  for (const file of files) assert.ok(fs.existsSync(path.join(ROOT, file)), `${file} is missing`);
});

test('content scripts define no globals but NoVideoLoop', () => {
  const files = new Set(entries.flatMap((entry) => entry.js));
  for (const file of files) {
    for (const [, name] of read(file).matchAll(/^(?:const|let|var|function|class) (\w+)/gm)) {
      assert.equal(name, 'NoVideoLoop', `${file} defines a global ${name}`);
    }
  }
});
