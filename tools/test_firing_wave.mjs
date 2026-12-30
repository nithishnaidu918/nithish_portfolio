import assert from 'node:assert/strict';
import {makeNeuralGeometry,planFiringWave} from '../src/scripts/neural-geometry.ts';
for(const size of [[390,844],[1440,900],[2560,1080],[768,1024]]) {
  const network=makeNeuralGeometry(size);
  let last=0;
  for(const {id} of network.cells) {
    const wave=planFiringWave(network,id);
    assert.equal(wave.arrivals[id],0);
    assert.equal(wave.pulses.length,network.fibers.filter(f=>f.type==='axon').length);
    for(const {index,start,reverse,duration,end} of wave.pulses) {
      const fiber=network.fibers[index];
      assert.equal(start,wave.arrivals[reverse?fiber.target:fiber.source]);
      assert(start+duration+1e-9>=wave.arrivals[end]);
      last=Math.max(last,start+duration);
    }
    assert(wave.arrivals.every(t=>Number.isFinite(t)&&t<4.1));
  }
  console.log(size,network.cells.length,'origins tested, final pulse arrives by',last.toFixed(2));
  assert(last<4.1);
}
