import test from 'node:test';
import assert from 'node:assert/strict';

function formatAxisHelper(label: string, unit: string): string {
  return unit ? `${label} (${unit})` : label;
}

test('chart axis unit formatter attaches explicit unit parentheses', () => {
  assert.equal(formatAxisHelper('Temperature Anomaly', 'degC'), 'Temperature Anomaly (degC)');
  assert.equal(formatAxisHelper('Year', ''), 'Year');
});
