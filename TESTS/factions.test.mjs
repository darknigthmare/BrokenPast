import test from 'node:test';import assert from 'node:assert/strict';import {createCommunity,advanceDay,migrate,trade} from '../GAME/core/factions.mjs';
test('daily consumption',()=>{let c=createCommunity('a',2,{food:5,water:5});assert.deepEqual(advanceDay(c).stock,{food:3,water:3})});
test('shortage lowers morale without negative stock',()=>{let c=advanceDay(createCommunity('a',3));assert.equal(c.morale,60);assert.equal(c.stock.food,0);assert.equal(c.shortageDays,1)});
test('migration conserves population',()=>{let [a,b]=migrate(createCommunity('a',5),createCommunity('b',2),3,true);assert.equal(a.population+b.population,7)});
test('migration rejects unsafe destination',()=>assert.throws(()=>migrate(createCommunity('a',5),createCommunity('b',0),1,false)));
test('trade conserves stock',()=>{let [a,b]=trade(createCommunity('a',1,{food:10,water:0}),createCommunity('b',1),'food',4);assert.equal(a.stock.food+b.stock.food,10)});
