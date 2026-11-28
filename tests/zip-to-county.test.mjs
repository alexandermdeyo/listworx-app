// Tennessee ZIP to county lookup. Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectCountyFromZip } from '../lib/zip-to-county.ts';

test('Middle Tennessee ZIPs map to the right county', () => {
  const expected = {
    '37066': 'Sumner',     // Gallatin
    '37075': 'Sumner',     // Hendersonville
    '37148': 'Sumner',     // Portland
    '37188': 'Robertson',  // White House
    '37042': 'Montgomery', // Clarksville
    '37122': 'Wilson',     // Mount Juliet
    '37064': 'Williamson', // Franklin
    '37027': 'Williamson', // Brentwood
    '37203': 'Davidson',   // Nashville
    '37130': 'Rutherford', // Murfreesboro
  };
  for (const [zip, county] of Object.entries(expected)) {
    assert.equal(detectCountyFromZip(zip, 'TN'), county, zip);
  }
});

test('ZIP+4 is accepted and other states return null', () => {
  assert.equal(detectCountyFromZip('37066-1234', 'TN'), 'Sumner');
  assert.equal(detectCountyFromZip('37066', 'KY'), null);
  assert.equal(detectCountyFromZip('99999', 'TN'), null);
});
