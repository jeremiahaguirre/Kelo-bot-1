'use strict';

// Joined pictures and shadows (js/picturebatch.js, js/shadowbatch.js) compare each part's place with the place it was joined at. js/matrixfast.js
// works out only the places of what moved, and passes hidden things by. So every test of the joined shapes once more, with it on.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const THREE = require('three');
const plain = THREE.Object3D.prototype.updateMatrixWorld;
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/matrixfast.js'), 'utf8'), { THREE, window: {} });
describe('with js/matrixfast.js', () => { it('it is on', () => { assert.notEqual(THREE.Object3D.prototype.updateMatrixWorld, plain); }); });
require('./picture-batch.test.js');
require('./shadow-batch.test.js');
