// The soil roller's left door is a leaf of its own on hinges at the back post (BUG-476: he climbed in and out through its glass, 23 to 39 cm of his head in it)
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
describe('the soil roller\'s door', () => {
  it('has its own glass, and none is left in the doorway; the model gives js/boarding.js the door', () => {
    const b = fs.readFileSync(path.join(__dirname, '../assets/models/vehicles/roller.glb')), n = b.readUInt32LE(12), j = JSON.parse(b.slice(20, 20 + n)), by = k => j.nodes.find(o => o.name === k), box = k => j.accessors[j.meshes[by(k).mesh].primitives[0].attributes.POSITION];
    const door = by('door'); assert.ok(door && door.children.some(i => j.nodes[i].name === 'door_glass'), 'a leaf with its glass');
    assert.ok(door.translation[0] < -0.5 && door.translation[2] < -0.69, 'hinged at the back post, on the left');
    assert.ok(box('body_glass').min[2] > -0.69, `no glass in the doorway: ${box('body_glass').min[2]}`);
    assert.match(fs.readFileSync(path.join(__dirname, '../js/roadworks.js'), 'utf8'), /drums, door, doorOpen: 1\.95, doorHold: 2800/);
  });
});
