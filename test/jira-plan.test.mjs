import test from 'node:test';
import assert from 'node:assert/strict';
import {readJiraIssuePlan} from '../src/jira-plan.mjs';
const routeTag=(strings,...values)=>strings.reduce((s,x,i)=>s+x+(values[i]??''),'');
const issue={key:'CEREX-42',fields:{summary:'Verify task completion independently',status:{name:'In Progress'}}};
const success=async(_url,opts)=>{assert.equal(opts.method,'GET');return {ok:true,status:200,json:async()=>issue};};
test('read authenticated Jira data, not client summary',async()=>{
  let url;
  const p=await readJiraIssuePlan('CEREX-42',{requestJira:async(u,o)=>{url=u;return success(u,o)},routeTag});
  assert.equal(p.summary,issue.fields.summary);assert.equal(p.source,'authenticated-jira-read');
  assert.equal(p.jiraStatus,'In Progress');assert.equal(p.externalWrites,0);
  assert.equal(url,'/rest/api/3/issue/CEREX-42?fields=summary,status');
});
test('reject mismatched response key',async()=>assert.rejects(()=>readJiraIssuePlan('CEREX-42',{requestJira:async()=>({ok:true,json:async()=>({...issue,key:'MAL-9'})}),routeTag}),/mismatch/));
test('deny unsupported transport',async()=>assert.rejects(()=>readJiraIssuePlan('CEREX-42',{}),/transport/));
test('deny unauthorized issue fetch',async()=>assert.rejects(()=>readJiraIssuePlan('CEREX-42',{requestJira:async()=>({ok:false,status:403}),routeTag}),/permission/));
test('deny inaccessible issue fetch',async()=>assert.rejects(()=>readJiraIssuePlan('CEREX-42',{requestJira:async()=>({ok:false,status:404}),routeTag}),/not found/));
test('reject invalid issue key before network',async()=>{let called=false;await assert.rejects(()=>readJiraIssuePlan('../A-1',{requestJira:async()=>{called=true},routeTag}),/Invalid/);assert.equal(called,false)});
