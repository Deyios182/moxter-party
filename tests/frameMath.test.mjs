// Ejecutar desde la raíz con Node 24: node --test tests/frameMath.test.mjs
import assert from 'node:assert/strict';
import { aimPoint, botPhase, bladeRotation, elapsedSeconds, shuffled, uniqueLeader } from '../src/game/frameMath.ts';
assert.equal(elapsedSeconds(200,300),0);
assert.equal(elapsedSeconds(5300,300),5);
assert.equal(bladeRotation(0),0);
for (let i=0;i<6000;i++) {
  const v=(bladeRotation((i+1)/100)-bladeRotation(i/100))*100;
  assert.ok(v>=1.49999 && v<=4.30001);
}
assert.deepEqual(aimPoint(500,150,1000,300,960,600),{x:480,y:300});
assert.equal(aimPoint(40,150,1000,300,960,600),null);
assert.deepEqual(aimPoint(250,350,500,700,960,600),{x:480,y:300});
assert.equal(aimPoint(0,0,0,0,960,600),null);
assert.equal(uniqueLeader([]),null);
assert.equal(uniqueLeader([['a',3],['b',3]]),null);
assert.equal(uniqueLeader([['a',3],['b',3],['c',4]]),'c');
assert.notEqual(botPhase('bot_12345'),botPhase('bot_12346'));
const ids=['A','B','C','D'];
assert.deepEqual(shuffled(ids,()=>0),['B','C','D','A']);
assert.deepEqual(ids,['A','B','C','D']);
console.log('Frame math OK');
