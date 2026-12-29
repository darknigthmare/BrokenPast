import test from 'node:test';import assert from 'node:assert/strict';import {createWorld,status,resolve,release,replaceAnchor,inherit} from '../GAME/core/restoration.mjs';
test('resolution distinct from release',()=>assert.equal(status(resolve(createWorld(['a']),'a')).restoration,0));
test('requires resolution',()=>assert.throws(()=>release(createWorld(['a']),'a')));
test('idempotence',()=>{let w=resolve(createWorld(['a','b']),'a');assert.equal(status(release(release(w,'a'),'a')).restoration,50)});
test('convergence',()=>{let w=inherit(createWorld(['a']));assert.equal(status(release(resolve(w,'a'),'a')).convergence,true)});
test('replacement',()=>{let w=replaceAnchor(inherit(createWorld(['a'])),'a');assert.equal(status(release(resolve(w,'a'),'a')).convergence,false)});
test('late succession',()=>{let w=release(resolve(createWorld(['a']),'a'),'a');assert.equal(status(inherit(w)).convergence,true)});
