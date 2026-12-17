import test from 'node:test';
import assert from 'node:assert/strict';
import {assessJiraChangeRequest,assessUnavailableWithoutJira} from '../src/approval-policy.mjs';
import {readAuthenticatedJiraApproval} from '../src/approval-jira.mjs';
const desc=(x)=>Object.entries(x).map(([k,v])=>`${k}: ${v}`).join('\n');
const make=(d,status='In Progress')=>({key:'MDG-42',fields:{summary:'Change supplier master data before approval',description:desc(d),status:{name:status},labels:['mdg']}});
const base={BP_ID:'SUPP900128',CHANGE_TYPE:'UPDATE',JUSTIFICATION:'Supplier contact details corrected on source documents',EVIDENCE_REF:'EVID-20261108-02',BANK_CHANGE:'NO'};
const routeTag=(t,...vals)=>t.reduce((s,x,i)=>s+x+(vals[i]??''),'');
test('complete authenticated supplier change is only ready for HUMAN review',()=>{
 const x=assessJiraChangeRequest(make(base));assert.equal(x.verdict,'READY_FOR_HUMAN_REVIEW');assert.equal(x.humanApprovalRequired,true);assert.equal(x.externalWrites,0);
});
test('missing mandatory BP ID is HOLD',()=>{
 const x=assessJiraChangeRequest(make({...base,BP_ID:''}));assert.equal(x.verdict,'HOLD_FOR_REVIEW');assert.ok(x.risks.some(y=>y.code==='MISSING_BP_ID'));
});
test('no evidence is HOLD',()=>assert.ok(assessJiraChangeRequest(make({...base,EVIDENCE_REF:''})).risks.some(x=>x.code==='MISSING_EVIDENCE')));
test('sensitive bank-account change is always HOLD with named risk',()=>{
 const x=assessJiraChangeRequest(make({...base,BANK_CHANGE:'YES',SECOND_REVIEWER:'AUDITOR_2'}));assert.ok(x.risks.some(y=>y.code==='SENSITIVE_CHANGE'));
});
test('sensitive bank change without reviewer is also separately blocked',()=>{
 const x=assessJiraChangeRequest(make({...base,BANK_CHANGE:'YES'}));assert.ok(x.risks.some(y=>y.code==='MISSING_SECOND_REVIEWER'));
});
test('missing justification causes hold',()=>assert.ok(assessJiraChangeRequest(make({...base,JUSTIFICATION:'ok'})).risks.some(x=>x.code==='MISSING_JUSTIFICATION')));
test('closed issue causes hold',()=>assert.ok(assessJiraChangeRequest(make(base,'Done')).risks.some(x=>x.code==='ISSUE_CLOSED')));
test('ADF description text can be read, only from actual Jira response',()=>{
 const issue=make(base);issue.fields.description={type:'doc',content:Object.entries(base).map(([k,v])=>({type:'paragraph',content:[{type:'text',text:`${k}: ${v}`},{type:'hardBreak'}]}))};
 assert.equal(assessJiraChangeRequest(issue).verdict,'READY_FOR_HUMAN_REVIEW');
});
test('ADF hardBreak-separated supplier fields in one Jira paragraph parse without false missing evidence',()=>{
 const content=[];
 for(const [k,v] of Object.entries(base)){
  content.push({type:'text',text:`${k}: ${v}`},{type:'hardBreak'});
 }
 const issue=make(base);
 issue.fields.description={type:'doc',content:[{type:'paragraph',content}]};
 const out=assessJiraChangeRequest(issue);
 assert.equal(out.verdict,'READY_FOR_HUMAN_REVIEW');
 assert.deepEqual(out.fieldsObserved.sort(),Object.keys(base).sort());
 assert.equal(out.externalWrites,0);
});
test('no authenticated Jira is never called a completed approval',()=>assert.equal(assessUnavailableWithoutJira().verdict,'UNVERIFIABLE_NO_JIRA'));
test('authenticated Jira GET uses issue key, never caller-provided summary',async()=>{
 let called='';const x=await readAuthenticatedJiraApproval('MDG-42',{requestJira:async(url,opts)=>{called=url;assert.equal(opts.method,'GET');return {ok:true,json:async()=>make(base)}},routeTag});
 assert.equal(called,'/rest/api/3/issue/MDG-42?fields=summary,description,status,labels');assert.equal(x.verdict,'READY_FOR_HUMAN_REVIEW');
});
test('Jira access denied fails closed',async()=>await assert.rejects(()=>readAuthenticatedJiraApproval('MDG-42',{requestJira:async()=>({ok:false,status:403}),routeTag}),/access denied/));
test('a forged caller key cannot cause cross-issue evidence',async()=>await assert.rejects(()=>readAuthenticatedJiraApproval('MDG-42',{requestJira:async()=>({ok:true,json:async()=>make({...base},'Done')&&({key:'BAD-42',fields:{summary:'bad'}})}),routeTag}),/mismatch/));
test('arbitrary issue key denied before network access',async()=>{let called=false;await assert.rejects(()=>readAuthenticatedJiraApproval('../etc',{requestJira:()=>{called=true},routeTag}),/Invalid/);assert.equal(called,false)});

test('undisclosed bank-change state fails closed',()=>assert.ok(assessJiraChangeRequest(make({...base,BANK_CHANGE:'MAYBE'})).risks.some(x=>x.code==='INVALID_BANK_CHANGE')));
