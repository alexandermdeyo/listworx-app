import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dealFromHash } from '../lib/toolbox/deal-link.ts';
test('a link fills known number boxes only', () => {
  const d = dealFromHash('#price=459900&rent=2700&bad=1&taxes=abc&address=1026%20Robertson%20Rd&rentEstimated=1', ['price', 'rent', 'taxes']);
  assert.deepEqual(d, { f: { price: '459900', rent: '2700' }, address: '1026 Robertson Rd', rentEstimated: true });
  assert.equal(dealFromHash('#results', ['price']), null);
  assert.equal(dealFromHash('', ['price']), null);
});
