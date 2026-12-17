import {createHash} from 'node:crypto';
const ISSUE_KEY=/^[A-Z][A-Z0-9_]{1,14}-[1-9][0-9]{0,8}$/;
export function validateIssueKey(key){if(typeof key!=='string'||!ISSUE_KEY.test(key))throw new Error('Invalid Jira issue key');return key;}
export function planFromIssue(issue){
  if(!issue||typeof issue!=='object')throw new Error('Issue required');
  const key=validateIssueKey(issue.key);
  const summary=String(issue.fields?.summary??'').trim().slice(0,180);
  if(summary.length<3)throw new Error('Issue summary missing');
  return {key,summary,mode:'read-only-planning',requiresHumanApproval:true, externalWrites:0,
    tasks:['Read issue context','Create resource-bounded task plan','Run only separately authorized synthetic/isolated checks','Verify observed postconditions','Request human review before any external effect'],
    note:'No execution was performed; no Jira comment or computer action was triggered.'};
}
export function createSyntheticEvidence(issueKey){
  const key=validateIssueKey(issueKey);
  const sample=`${key}: synthetic verification, no external write`;
  const sha256=createHash('sha256').update(sample).digest('hex');
  return {issueKey:key,synthetic:true,status:'REVIEW_REQUIRED',externalSystemChanges:0,
    auditStatus:'NOT_APPROVED',sha256,artifact:sample};
}
export function validateEvidence(evidence,{allowExternalWrites=false}={}){
  if(!evidence||typeof evidence!=='object')throw new Error('Missing evidence');
  validateIssueKey(evidence.issueKey);
  if(evidence.synthetic!==true||evidence.status!=='REVIEW_REQUIRED'||evidence.auditStatus!=='NOT_APPROVED')throw new Error('Invalid evidence state');
  if(evidence.externalSystemChanges!==0||allowExternalWrites!==false)throw new Error('External write not permitted');
  if(typeof evidence.artifact!=='string'||evidence.artifact.length>2000)throw new Error('Artifact invalid');
  const hash=createHash('sha256').update(evidence.artifact).digest('hex');
  if(evidence.sha256!==hash)throw new Error('Evidence digest mismatch');
  return {integrityConsistent:true,originAuthenticated:false,issueKey:evidence.issueKey,sha256:hash,status:'AWAITING_HUMAN_DECISION',externalSystemChanges:0, note:'Hash consistency is not independent proof of execution origin.'};
}
export function recordDecision(evidence,decision,{humanConfirmed=false}={}){
  const checked=validateEvidence(evidence);
  if(!humanConfirmed)throw new Error('Human confirmation required');
  if(!['approve','reject'].includes(decision))throw new Error('Invalid decision');
  return {...checked,decision,status:decision==='approve'?'SYNTHETIC_APPROVED':'SYNTHETIC_REJECTED',note:'No external write authorized or performed.'};
}
