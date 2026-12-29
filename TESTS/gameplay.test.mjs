import test from 'node:test';import assert from 'node:assert/strict';import {tutorial,beginCase,collect,deduce,freeSoul} from '../GAME/core/investigation.mjs';import {createWorld,status} from '../GAME/core/restoration.mjs';import {createCompanion,tick} from '../GAME/core/companion.mjs';import {encodeSave,decodeSave} from '../GAME/core/save.mjs';
test('tutorial complete',()=>{let s=beginCase(tutorial);for(const clue of tutorial.clues)s=collect(tutorial,s,clue);s=deduce(tutorial,s,tutorial.answer);assert.equal(status(freeSoul(tutorial,s,createWorld(['BP000']))).restoration,100)});
test('missing evidence',()=>assert.throws(()=>deduce(tutorial,beginCase(tutorial),tutorial.answer)));
test('wrong deduction recoverable',()=>{let s=beginCase(tutorial);for(const clue of tutorial.clues)s=collect(tutorial,s,clue);s=deduce(tutorial,s,'wrong');assert.equal(s.solved,false);assert.equal(deduce(tutorial,s,tutorial.answer).solved,true)});
test('danger overrides dialogue',()=>assert.equal(tick(createCompanion(),{danger:true,safe:true,dialogue:true}).mode,'EVADE'));
test('safe conversation reduces stress',()=>assert.ok(tick({...createCompanion(),stress:50},{safe:true,dialogue:true,seconds:5}).stress<50));
test('save round trip',()=>{const s={world:createWorld(['BP000'])};assert.deepEqual(decodeSave(encodeSave(s)),s)});
test('invalid save rejected',()=>assert.throws(()=>decodeSave('{"schema":2}')));
