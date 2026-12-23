// @vitest-environment node
// cordova-fetch に差し込んでいる pacote の代わり（tools/cordova-fetch-pacote）。
import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, '..');
const project = require('../package.json');
const fromCordovaFetch = createRequire(require.resolve('cordova-fetch'));

describe('cordova-fetch の pacote', () => {
  it('本物ではなく、差し替えたものが読み込まれる', () => {
    expect(fromCordovaFetch.resolve('pacote')).toBe(path.join(root, 'tools/cordova-fetch-pacote/index.js'));
  });

  it('github: で入れているプラグインの名前を package.json から返す', async () => {
    const { manifest } = fromCordovaFetch('pacote');
    const github = Object.entries(project.devDependencies).filter(([, spec]) => spec.startsWith('github:'));
    expect(github.length).toBeGreaterThan(0);
    for (const [name, spec] of github) {
      expect(await manifest(spec, { where: root })).toEqual({ name });
    }
  });

  it('フォルダの指定は、そのフォルダの package.json の名前を返す', async () => {
    const { manifest } = fromCordovaFetch('pacote');
    const dir = await mkdtemp(path.join(tmpdir(), 'cordova-fetch-pacote-'));
    try {
      await mkdir(path.join(dir, 'plugin'));
      await writeFile(path.join(dir, 'plugin/package.json'), '{"name":"my-plugin"}');
      expect(await manifest('./plugin', { where: dir })).toEqual({ name: 'my-plugin' });
      expect(await manifest(path.join(dir, 'plugin'), { where: dir })).toEqual({ name: 'my-plugin' });
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('名前が分からなければ、入れ方を添えて失敗する', async () => {
    const { manifest } = fromCordovaFetch('pacote');
    await expect(manifest('github:CALIL/unknown', { where: root })).rejects.toThrow('npm install --save-dev');
  });
});
