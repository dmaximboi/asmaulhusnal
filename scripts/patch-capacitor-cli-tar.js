'use strict';

const fs = require('node:fs');
const path = require('node:path');

let cliEntry;
try {
  cliEntry = require.resolve('@capacitor/cli');
} catch (error) {
  if (error && error.code === 'MODULE_NOT_FOUND') {
    console.log('Capacitor CLI is not installed; skipping its tar compatibility patch.');
    process.exit(0);
  }
  throw error;
}

const target = path.join(path.dirname(cliEntry), 'util', 'template.js');
if (!fs.existsSync(target)) {
  throw new Error('Capacitor CLI template module was not found at ' + target);
}

let source = fs.readFileSync(target, 'utf8');
if (source.includes('tar_1.default.extract')) {
  const importLine = source.split('\n').find(line => /const tar_1 = .*require\(["']tar["']\)/.test(line));
  if (!importLine) {
    throw new Error('Capacitor CLI tar import changed; refusing to apply an unsafe compatibility patch.');
  }
  if (importLine.includes('__importDefault')) {
    source = source.replace(importLine, 'const tar_1 = require("tar");');
  }
  source = source.replace(/tar_1\.default\.extract/g, 'tar_1.extract');
  }
  source = source.replace(importPattern, 'const tar_1 = require("tar");');
  source = source.replace(/tar_1\.default\.extract/g, 'tar_1.extract');
  if (source.includes('tar_1.default.extract') || !source.includes('tar_1.extract')) {
    throw new Error('Could not safely patch the Capacitor CLI tar extractor.');
  }
  fs.writeFileSync(target, source);
  console.log('Patched Capacitor CLI tar import for the secured tar 7 runtime.');
} else if (source.includes('tar_1.extract')) {
  console.log('Capacitor CLI tar extractor already uses the named extract export.');
} else {
  throw new Error('Unrecognised Capacitor CLI tar extractor; review before upgrading.');
}
