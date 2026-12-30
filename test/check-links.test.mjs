import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

test('check-links passes a sound site and fails on a missing anchor', () => {
  const dir = mkdtempSync(join(tmpdir(), 'links-'));
  writeFileSync(join(dir, 'a.html'), '<h2 id="x">X</h2><a href="#x">x</a><a href="b.html#y">y</a><a href="https://example.org/">ext</a>');
  writeFileSync(join(dir, 'b.html'), '<p id="y">y</p>');
  const run = () => spawnSync(process.execPath, ['scripts/check-links.mjs', dir], {encoding: 'utf8'});
  assert.equal(run().status, 0);
  writeFileSync(join(dir, 'b.html'), '<p id="z">z</p>');
  assert.equal(run().status, 1);
});
