import {test} from 'node:test';
import assert from 'node:assert/strict';
import {simulate,compare} from '../docs/model.js';
test('capacity constrained queue',()=>{const r=simulate({arrivalsPerHour:12,serviceMinutes:15,agents:2,hours:8});assert.equal(r.arrivals,96);assert.equal(r.completed,63);assert.equal(r.unfinished,33);assert.equal(r.timeline.at(-1).unfinished,33);assert.ok(r.averageWait>0);});
test('improved capacity and identical scenarios',()=>{const base={arrivalsPerHour:12,serviceMinutes:15,agents:2,hours:8};const equal=compare({...base,saving:0,proposedAgents:2});assert.deepEqual(equal.current,equal.proposed);const change=compare({...base,saving:40,proposedAgents:3});assert.ok(change.proposed.completed>change.current.completed);assert.ok(change.proposed.averageWait<change.current.averageWait);});
test('reject invalid parameters',()=>{assert.throws(()=>simulate({arrivalsPerHour:12,serviceMinutes:0,agents:2,hours:8}));assert.throws(()=>simulate({arrivalsPerHour:12,serviceMinutes:15,agents:2.5,hours:8}));});
