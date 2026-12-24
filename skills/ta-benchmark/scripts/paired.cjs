#!/usr/bin/env node
'use strict';

// Each argument is one matched window, in milliseconds. Preserve pairing.
function compare(pairs) {
  if (!pairs.length) throw Error('Usage: node paired.cjs baseline_ms,candidate_ms [...]');
  const savings = pairs.map((pair, index) => {
    const values = pair.split(',');
    if (values.length !== 2 || values.some(v =>
      !/^(?:\d+\.?\d*|\.\d+)$/.test(v) || !Number.isFinite(Number(v)))) {
      throw Error('Expected two nonnegative millisecond values at pair ' + (index + 1));
    }
    return Number(values[0]) - Number(values[1]);
  });
  const sorted = [...savings].sort((a, b) => a - b);
  const lo = sorted[Math.floor((sorted.length - 1) / 2)];
  const hi = sorted[Math.floor(sorted.length / 2)];
  const median = lo === hi ? lo : lo / 2 + hi / 2;
  const display = n => Number(n.toPrecision(12));
  return {
    pairs: savings.length, saved_ms: savings.map(display),
    median_saved_ms: display(median), min_saved_ms: display(sorted[0]),
    max_saved_ms: display(sorted.at(-1))
  };
}

if (require.main === module) {
  try {
    console.log(JSON.stringify(compare(process.argv.slice(2)), null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
module.exports = { compare };
