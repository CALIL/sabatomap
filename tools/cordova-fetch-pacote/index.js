'use strict';

// cordova-fetch が読み込む pacote と @npmcli/arborist の代わり（package.json の overrides で差し替える）。
//
// cordova-fetch は、名前の無い指定（github:… やフォルダ）のパッケージ名を知るためだけに
// pacote.manifest() を呼ぶ。本物は中身を落として tar で展開するが、名前は package.json に書いてある。
// 本物を入れると、tar 7 と node-gyp まで付いてくる（tar 7 の脆弱性は tar 8 でしか直らない）。
// パッケージの取得と展開は、この後 cordova-fetch が npm install で行うので変わらない。

const fs = require('node:fs/promises');
const path = require('node:path');

const readJson = async (dir) => JSON.parse(await fs.readFile(path.join(dir, 'package.json'), 'utf8'));

exports.manifest = async function (spec, { where = process.cwd() } = {}) {
    const project = await readJson(where).catch((err) => {
        if (err.code === 'ENOENT') return {};
        throw err;
    });
    const deps = { ...project.dependencies, ...project.devDependencies };
    const found = Object.keys(deps).find((name) => deps[name] === spec);
    if (found) return { name: found };

    // フォルダの指定（npx cordova plugin add ../my-plugin）
    const dir = path.resolve(where, spec.replace(/^file:/, ''));
    const local = await readJson(dir).catch((err) => {
        if (err.code === 'ENOENT' || err.code === 'ENOTDIR') return null;
        throw err;
    });
    if (local?.name) return { name: local.name };

    throw new Error(
        `${spec} のパッケージ名が分からない。先に npm install --save-dev ${spec} で package.json に入れること`
    );
};
