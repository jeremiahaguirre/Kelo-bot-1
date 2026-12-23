'use strict';

// js/latrip.js laTakeSeat and laLeaveSeat alone, for tests that load an LA file without the whole of latrip.js
const fs = require('node:fs'), path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'latrip.js'), 'utf8');
module.exports = src.slice(src.indexOf('async function laTakeSeat('), src.indexOf('// --- Riding: the train moves'));
