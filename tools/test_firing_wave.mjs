import assert from 'node:assert/strict';
import {makeNeuralGeometry,planFiringWave} from '../src/scripts/neural-geometry.ts';
for(const size of [[390,844],[1440,900],[2560,1080],[768,1024]]) {
  const network=makeNeuralGeometry(size);
  for(const cell of network.cells) {
    const branches=network.fibers.filter(f=>f.type==='dendrite'&&f.source===cell.id);
    assert(branches.filter(f=>f.order===0).length>=5);
    for(const branch of branches) {
      if(branch.order===0)continue;
      const parent=branches.find(f=>f.order===branch.order-1&&f.points.includes(branch.points[0]));
      assert(parent&&parent.width>branch.width,"Each fork must share its junction with a thicker parent");
    }
  }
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
