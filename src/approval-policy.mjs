// Deterministic, auditable PRE-APPROVAL evidence gate for one synthetic/real
// Jira issue. This NEVER approves, changes Jira, or connects to SAP.
import {validateIssueKey} from './core.mjs';

const CODES = Object.freeze({
  MISSING_BP_ID:'Business-partner identifier missing or malformed',
  INVALID_CHANGE_TYPE:'Change type must be CREATE or UPDATE',
  MISSING_JUSTIFICATION:'Business justification is missing or too short',
  MISSING_EVIDENCE:'Evidence reference is required for independent review',
  SENSITIVE_CHANGE:'Bank-account changes require second reviewer and evidence',
  MISSING_SECOND_REVIEWER:'Sensitive change lacks an independent second reviewer',
  INVALID_BANK_CHANGE:'Bank-change declaration must be YES or NO',
  ISSUE_CLOSED:'Closed Jira issues require a fresh change request'
});
function adfText(node){
  if(typeof node==='string')return node;
  if(!node||typeof node!=='object')return '';
  // Jira ADF hardBreak is the line boundary inside a paragraph; silently
  // discarding it merges field labels into one line and creates false HOLDs.
  if(node.type==='hardBreak')return '\n';
  const text=typeof node.text==='string'?node.text:'';
  const isBlockList=['doc','bulletList','orderedList','listItem','table','tableRow','tableCell'].includes(node.type);
  const children=Array.isArray(node.content)?node.content.map(adfText).join(isBlockList?'\n':''):'';
  return (text+ (text&&children?' ':'')+children).slice(0,20000);
}
function parseFields(text){
 const out={};
 for(const line of text.split(/\r?\n/)){
  const match=line.match(/^\s*(BP_ID|CHANGE_TYPE|JUSTIFICATION|EVIDENCE_REF|BANK_CHANGE|SECOND_REVIEWER)\s*:\s*(.{0,400})\s*$/i);
  if(match)out[match[1].toUpperCase()]=match[2].trim();
 }
 return out;
}
export function assessJiraChangeRequest(issue){
 const issueKey=validateIssueKey(issue?.key);
 const summary=String(issue?.fields?.summary??'').trim().slice(0,160);
 if(summary.length<3)throw new Error('Jira issue summary missing');
 const description=adfText(issue?.fields?.description);
 const fields=parseFields(description);
 const status=String(issue?.fields?.status?.name??'Unknown').slice(0,60);
 const flags=[];
 if(!/^[A-Z0-9]{6,16}$/i.test(fields.BP_ID??''))flags.push('MISSING_BP_ID');
 if(!['CREATE','UPDATE'].includes((fields.CHANGE_TYPE??'').toUpperCase()))flags.push('INVALID_CHANGE_TYPE');
 if((fields.JUSTIFICATION??'').length<18)flags.push('MISSING_JUSTIFICATION');
 if((fields.EVIDENCE_REF??'').length<6)flags.push('MISSING_EVIDENCE');
 if(!['YES','NO'].includes((fields.BANK_CHANGE??'').toUpperCase()))flags.push('INVALID_BANK_CHANGE');
 if((fields.BANK_CHANGE??'').toUpperCase()==='YES'){
  flags.push('SENSITIVE_CHANGE');
  if((fields.SECOND_REVIEWER??'').length<3)flags.push('MISSING_SECOND_REVIEWER');
 }
 if(['Done','Closed'].includes(status))flags.push('ISSUE_CLOSED');
 const uniqueFlags=[...new Set(flags)];
 return {
  issueKey,summary,jiraStatus:status,
  verdict:uniqueFlags.length?'HOLD_FOR_REVIEW':'READY_FOR_HUMAN_REVIEW',
  risks:uniqueFlags.map(code=>({code,detail:CODES[code]})),
  source:'authenticated-jira-issue',
  fieldsObserved:Object.keys(fields).sort(),
  bpId:fields.BP_ID??null,changeType:fields.CHANGE_TYPE??null,
  humanApprovalRequired:true,externalWrites:0,
  provenance:'Jira read only; no SAP or desktop action attempted',
  disclaimer:'A ready verdict is NOT approval. Reviewer must check underlying evidence independently.'
 };
}
export function assessUnavailableWithoutJira(){
 return {verdict:'UNVERIFIABLE_NO_JIRA',risks:[{code:'NO_JIRA',detail:'Authenticated Jira issue context is required'}],externalWrites:0,humanApprovalRequired:true};
}
