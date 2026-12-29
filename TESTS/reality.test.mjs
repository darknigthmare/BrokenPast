import test from 'node:test';import assert from 'node:assert/strict';import {createReality,unlock,transition,recover} from '../GAME/core/reality.mjs';
test('locked layer rejected',()=>assert.throws(()=>transition(createReality(),'INFERNAL',{clearance:true})));
test('collision clearance required',()=>assert.throws(()=>transition(unlock(createReality(),'SPECTRAL'),'SPECTRAL')));
test('transition consumes energy',()=>assert.equal(transition(unlock(createReality(),'SPECTRAL'),'SPECTRAL',{clearance:true}).energy,90));
test('recovery capped',()=>assert.equal(recover(createReality(),50).energy,100));
