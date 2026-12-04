import {test} from 'node:test';
import assert from 'node:assert/strict';
import {simulate,compare} from '../docs/model.js';
test('capacity constrained queue',()=>{const r=simulate({arrivalsPerHour:12,serviceMinutes:15,agents:2,hours:8});assert.equal(r.arrivals,96);assert.equal(r.completed,63);assert.equal(r.unfinished,33);assert.equal(r.timeline.at(-1).unfinished,33);assert.ok(r.averageWait>0);});
test('improved capacity and identical scenarios',()=>{const base={arrivalsPerHour:12,serviceMinutes:15,agents:2,hours:8};const equal=compare({...base,saving:0,proposedAgents:2});assert.deepEqual(equal.current,equal.proposed);const change=compare({...base,saving:40,proposedAgents:3});assert.ok(change.proposed.completed>change.current.completed);assert.ok(change.proposed.averageWait<change.current.averageWait);});
test('reject invalid parameters',()=>{assert.throws(()=>simulate({arrivalsPerHour:12,serviceMinutes:0,agents:2,hours:8}));assert.throws(()=>simulate({arrivalsPerHour:12,serviceMinutes:15,agents:2.5,hours:8}));});

test('timeline reconciles all requests at every hour',()=>{
  for(const arrivalsPerHour of [1,12,40]){
    for(const agents of [1,3,8]){
      const r=simulate({arrivalsPerHour,serviceMinutes:15.5,agents,hours:24});
      assert.equal(r.arrivals,r.completed+r.unfinished);
      assert.ok(r.utilization>=0&&r.utilization<=100);
      assert.ok(r.p90Wait>=0);
      for(const row of r.timeline){
        assert.equal(row.arrivals,row.completed+row.unfinished);
        assert.equal(row.unfinished,row.queued+row.inService);
        assert.ok(row.queued>=0&&row.inService>=0&&row.inService<=agents);
      }
      assert.equal(r.timeline.at(-1).unfinished,r.unfinished);
    }
  }
});
test('unconstrained service and overload are distinguished',()=>{
  const easy=simulate({arrivalsPerHour:1,serviceMinutes:15,agents:1,hours:1});
  assert.equal(easy.completed,1);
  assert.equal(easy.averageWait,0);
  assert.equal(easy.p90Wait,0);
  assert.equal(easy.utilization,25);
  assert.equal(easy.offeredLoad,25);
  const busy=simulate({arrivalsPerHour:40,serviceMinutes:45,agents:1,hours:24});
  assert.ok(busy.offeredLoad>100);
  assert.equal(busy.utilization,100);
  assert.ok(busy.timeline.at(-1).queued>0);
});
test('completion at window boundary is included',()=>{
  const result=simulate({arrivalsPerHour:1,serviceMinutes:30,agents:1,hours:2});
  assert.equal(result.timeline[1].completed,1);
  assert.equal(result.timeline[1].arrivals,1);
  assert.equal(result.timeline[2].completed,2);
});
test('reject invalid demand and savings',()=>{
  assert.throws(()=>simulate({arrivalsPerHour:12.5,serviceMinutes:15,agents:2,hours:8}),RangeError);
  assert.throws(()=>compare({arrivalsPerHour:12,serviceMinutes:15,agents:2,hours:8,saving:100,proposedAgents:3}),RangeError);
});
