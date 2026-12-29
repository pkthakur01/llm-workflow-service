import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classifyRules, parseTicket, validateDecision, triage } from './workflow.ts';
import { makeServer } from './server.ts';

test('triages billing', () => {
  assert.equal(classifyRules({subject:'Refund',description:'Payment was duplicated'}).category,'billing');
});
test('detects outage priority', () => {
  assert.equal(classifyRules({subject:'Outage',description:'all users impacted'}).priority,'high');
});
test('validates input and structured output', () => {
  assert.throws(() => parseTicket({subject:'',description:'hi'}));
  assert.throws(() => validateDecision({category:'unrestricted',priority:'high',rationale:'x'}));
});
test('validates LLM provider response', async () => {
  process.env.OPENAI_API_KEY='dummy';
  process.env.OPENAI_MODEL='test';
  try {
    const fake = (async () => new Response(JSON.stringify({choices:[{message:{content:JSON.stringify({category:'technical',priority:'normal',rationale:'Timeout reported'})}}]}))) as typeof fetch;
    const result = await triage({subject:'Timeout',description:'Request failed'},fake);
    assert.equal(result.mode,'llm');
    assert.equal(result.requires_review,true);
    const bad = (async () => new Response(JSON.stringify({choices:[{message:{content:'{"category":"bad"}'}}]}))) as typeof fetch;
    await assert.rejects(triage({subject:'Timeout',description:'Request failed'},bad));
  } finally {
    delete process.env.OPENAI_API_KEY;
    delete process.env.OPENAI_MODEL;
  }
});
test('HTTP endpoint', async () => {
  delete process.env.OPENAI_API_KEY;
  delete process.env.OPENAI_MODEL;
  const server = makeServer();
  await new Promise<void>(resolve => server.listen(0,'127.0.0.1',resolve));
  try {
    const address = server.address();
    if (!address || typeof address === 'string') throw Error('No port');
    const response = await fetch('http://127.0.0.1:'+address.port+'/v1/triage',{method:'POST',body:JSON.stringify({subject:'Login',description:'Cannot access my account'})});
    assert.equal(response.status,200);
    assert.equal((await response.json()).decision.category,'access');
  } finally { server.close(); }
});
