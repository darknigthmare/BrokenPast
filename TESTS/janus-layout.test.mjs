import test from 'node:test';import assert from 'node:assert/strict';import {floors,canTravel} from '../GAME/3d/janus-layout.mjs';
test('seven unique floors',()=>assert.equal(new Set(floors.map(f=>f.id)).size,7));
test('adjacent unlocked travel',()=>assert.equal(canTravel('B6','B5',['B5']),true));
test('locked or skipped floor denied',()=>{assert.equal(canTravel('B6','B5',[]),false);assert.equal(canTravel('B6','B3',['B3']),false)});
