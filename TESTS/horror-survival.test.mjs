import test from 'node:test';import assert from 'node:assert/strict';import {createDirector,stepDirector} from '../GAME/core/horror.mjs';import {createCreature,perceive} from '../GAME/core/perception.mjs';import {createSurvivor,advanceSurvival,consume} from '../GAME/core/survival.mjs';
test('safe zone suppresses horror events',()=>{let x=stepDirector({...createDirector(),tension:80},{safe:true,seconds:5});assert.equal(x.event,null);assert.equal(x.state.tension,65)});
test('director cooldown',()=>{let x=stepDirector({...createDirector(),tension:80},{seconds:1});assert.ok(x.event);assert.equal(stepDirector(x.state,{seconds:1}).event,null)});
test('zero intensity disables ambient events',()=>assert.equal(stepDirector({...createDirector(),tension:80},{intensity:0}).event,null));
test('visible target triggers chase',()=>assert.equal(perceive(createCreature(),{seconds:3,distance:5,visible:true}).mode,'CHASE'));
test('noise without sight investigates',()=>assert.equal(perceive(createCreature(),{seconds:2,distance:5,noise:1}).mode,'INVESTIGATE'));
test('distant target ignored',()=>assert.equal(perceive(createCreature(),{distance:100,visible:true,noise:1}).mode,'PATROL'));
test('effort consumes stamina and water',()=>{let s=advanceSurvival(createSurvivor(),{minutes:10,effort:1});assert.ok(s.stamina<100&&s.hydration<100)});
test('consumables capped',()=>assert.equal(consume(createSurvivor(),'health',20).health,100));
