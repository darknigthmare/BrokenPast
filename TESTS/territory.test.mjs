import test from 'node:test';import assert from 'node:assert/strict';import {createTerritory,territoryStatus,repair,settle} from '../GAME/core/territory.mjs';import {createWorld,resolve,release,inherit} from '../GAME/core/restoration.mjs';
const territory=()=>createTerritory('JANUS',[{id:'a',weight:3},{id:'b',weight:1}]);
test('weighted restoration differs from soul count',()=>{let w=release(resolve(createWorld(['a','b']),'a'),'a');assert.equal(territoryStatus(territory(),w).restoration,75)});
test('utilities do not release souls',()=>{let t=repair(territory(),'power',100);assert.equal(territoryStatus(t,createWorld(['a','b'])).restoration,0)});
test('settlement requires viable restored territory',()=>assert.throws(()=>settle(territory(),createWorld(['a','b']),1)));
test('recolonization after restoration and repairs',()=>{let w=createWorld(['a','b']);for(const id of w.souls)w=release(resolve(w,id),id);let t=territory();for(const key of ['power','water','security'])t=repair(t,key,100);assert.equal(territoryStatus(settle(t,w,2),w).phase,'RECOLONIZED');assert.equal(territoryStatus(t,inherit(w)).phase,'CONVERGENCE')});
