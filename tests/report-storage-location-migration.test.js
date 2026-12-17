const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const storage = new Map([
  ['tvu_reports', JSON.stringify([
    { id: 'C7-room', location: 'Khu 1 - Tòa nhà B1 - c71.102' },
    { id: 'B7-room', location: 'Khu 1 - Tòa nhà B1 - b71.401' },
    { id: 'B1-room', location: 'Khu 1 - Tòa nhà B1 - B11.202' },
    { id: 'C7-normalized', location: 'Khu 1 - Tòa nhà C7 - 1.102' },
    { id: 'B7-normalized', location: 'Khu 1 - Tòa nhà B7 - 1.401' },
    { id: 'B1-normalized', location: 'Khu 1 - Tòa nhà B1 - 1.202' },
    { id: 'unchanged', location: 'Khu 1 - Tòa nhà B1 - B1.202' }
  ])]
]);
const localStorage = {
  getItem: key => storage.has(key) ? storage.get(key) : null,
  setItem: (key, value) => storage.set(key, value),
  removeItem: key => storage.delete(key)
};
const context = { window: {}, localStorage };

vm.runInNewContext(
  fs.readFileSync('client/js/report-storage.js', 'utf8'),
  context
);

const reports = context.window.TvuReportsStorage.read();
assert.equal(reports[0].location, 'Khu 1 - Tòa nhà C7 - c71.102');
assert.equal(reports[1].location, 'Khu 1 - Tòa nhà B7 - b71.401');
assert.equal(reports[2].location, 'Khu 1 - Tòa nhà B1 - B11.202');
assert.equal(reports[3].location, 'Khu 1 - Tòa nhà C7 - c71.102');
assert.equal(reports[4].location, 'Khu 1 - Tòa nhà B7 - b71.401');
assert.equal(reports[5].location, 'Khu 1 - Tòa nhà B1 - b11.202');
assert.equal(reports[6].location, 'Khu 1 - Tòa nhà B1 - B1.202');
assert.equal(JSON.parse(storage.get('tvu_reports'))[0].location, reports[0].location);
