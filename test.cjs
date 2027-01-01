// Run only with trusted files. This executes the JavaScript in the five local workflows.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const fixtures={};
for(const slug of ['json-import','inventory','newsletter','link-repair','candle-audit']){
  const w=JSON.parse(fs.readFileSync(path.join(__dirname,'workflows',slug+'.json'),'utf8'));
  const [start,example,prepare,finish,...notes]=w.nodes;
  assert.equal(w.active,false);
  assert.deepEqual(w.nodes.map(n=>n.type),['manualTrigger','set','code','code','stickyNote','stickyNote'].map(t=>'n8n-nodes-base.'+t));
  assert.ok(notes.every(n=>n.parameters.content));
  for (const [i,n] of [start,example,prepare].entries()) assert.equal(w.connections[n.name].main[0][0].node,w.nodes[i+1].name);
  assert.ok(w.nodes.every(n=>!n.credentials&&!n.webhookId&&!n.disabled));
  const input=JSON.parse(example.parameters.jsonOutput).report;
  const run=report=>{
    let rows=[{json:{report}}];
    for(const n of [prepare,finish])rows=Function('$input',n.parameters.jsCode)({all:()=>rows});
    return rows.map(x=>x.json);
  };
  const expected=run(input);
  assert.deepEqual(run(input),expected);
  assert.equal(run([input,input]).length,slug==='newsletter'?1:2);
  for (const value of [null,[],{},'bad'])assert.throws(()=>run(value));
  fixtures[slug]={input,run,first:expected[0]};
  console.log(slug, JSON.stringify(expected));
}
const d=fixtures['json-import'], c=fixtures.inventory, n=fixtures.newsletter, l=fixtures['link-repair'], o=fixtures['candle-audit'];
assert.deepEqual(d.first.candidateRows,[1]);
assert.deepEqual(d.first.reviewRows,[2,3,4,5,6]);
assert.throws(()=>d.run({...d.input,keepRows:[1,1]}));
assert.equal(d.run({records:1,keepRows:[1],reviewRequired:false})[0].decision,'READY');
assert.deepEqual(c.first.queue.map(x=>x.action),['CHECK_STOCK','CHECK_RELISTING']);
assert.equal(c.run({...c.input,missing:['B']})[0].decision,'CHECK_COVERAGE');
assert.equal(c.run({...c.input,changes:[]})[0].decision,'UNCHANGED');
assert.equal(c.run({...c.input,changes:[{sku:'C',events:['priceDown']},{sku:'D',events:['quantityOnly']}]})[0].queue[1].action,'CHECK_QUANTITY');
assert.equal(n.first.stories.length,1);
assert.equal(n.run([n.input,n.input])[0].stories.length,1);
assert.equal(n.run({...n.input,items:[]})[0].decision,'NO_NEWS');
assert.equal(n.run({...n.input,items:[{status:'unavailable'}]})[0].decision,'CHECK_FEEDS');
assert.throws(()=>n.run({...n.input,items:[{status:'new',title:'bad',url:'file:///tmp'}]}));
assert.deepEqual(l.first.actions.repair,[2]);
const items=[200,403,429,503,410,null].map((http,i)=>({http,source:i+1,status:i?'review':'ok',redirects:1}));
assert.deepEqual(l.run({sources:6,items})[0].actions,{repair:[5],retryLater:[3,4],checkAccess:[2],inspectRedirect:[1],investigate:[6]});
assert.equal(o.first.decision,'READY');
assert.equal(o.first.maxDrawdownPct,20);
assert.equal(o.run({...o.input,records:2,uniqueValidDates:2})[0].reason,'TOO_SHORT');
assert.equal(o.run({...o.input,maxDrawdownPct:null})[0].reason,'MISSING_METRICS');
const bad=o.run({...o.input,issues:{...o.input.issues,missingDays:1}})[0];
assert.equal(bad.reason,'DATA_ERRORS');
assert.ok(!('maxDrawdownPct' in bad));
console.log('PASS - five example workflows and edge cases');

