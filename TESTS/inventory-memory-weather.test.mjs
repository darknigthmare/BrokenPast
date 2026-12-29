import test from 'node:test';import assert from 'node:assert/strict';import {createInventory,add,remove,weight} from '../GAME/core/inventory.mjs';import {createMemory,unlockMemory,viewMemory} from '../GAME/core/memory.mjs';import {createClock,advanceClock,daylight,setWeather} from '../GAME/core/weather.mjs';
test('inventory stack and mass',()=>{let s=add(add(createInventory(),{id:'water',mass:1}),{id:'water',mass:1});assert.equal(weight(s),2);assert.equal(weight(remove(s,'water')),1)});
test('capacity enforced',()=>assert.throws(()=>add(createInventory(1),{id:'tool',mass:2})));
test('cannot remove missing stock',()=>assert.throws(()=>remove(createInventory(),'water')));
test('final memory locked before succession chapter',()=>assert.throws(()=>unlockMemory(createMemory(),'M12',18)));
test('view unlocked memory',()=>assert.deepEqual(viewMemory(unlockMemory(createMemory(),'M01',1),'M01').viewed,['M01']));
test('clock advances across days',()=>assert.equal(advanceClock(createClock(),1440).minutes,1920));
test('daylight noon and midnight',()=>{assert.equal(daylight({minutes:720}),1);assert.equal(daylight({minutes:0}),0)});
test('natural and paranormal weather independent',()=>assert.deepEqual(setWeather(createClock(),'RAIN','ASH'),{minutes:480,weather:'RAIN',anomaly:'ASH'}));
