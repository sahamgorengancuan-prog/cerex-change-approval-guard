// A deterministic, local-only ablation. This is NOT a real Jira test.
import {assessJiraChangeRequest,assessUnavailableWithoutJira} from '../src/approval-policy.mjs';
const base={BP_ID:'SUPP900128',CHANGE_TYPE:'UPDATE',JUSTIFICATION:'Verified correction from supplier signed documents',EVIDENCE_REF:'EVID-20261108-02',BANK_CHANGE:'NO'};
const scenarios=[
 ['Complete supplier update',base,'READY_FOR_HUMAN_REVIEW'],
 ['Missing BP ID',{...base,BP_ID:''},'HOLD_FOR_REVIEW'],
 ['Missing evidence',{...base,EVIDENCE_REF:''},'HOLD_FOR_REVIEW'],
 ['Bank-account alteration',{...base,BANK_CHANGE:'YES',SECOND_REVIEWER:'AUDITOR-2'},'HOLD_FOR_REVIEW'],
 ['Missing justification',{...base,JUSTIFICATION:'no'},'HOLD_FOR_REVIEW'],
 ['Undeclared sensitive status',{...base,BANK_CHANGE:'MAYBE'},'HOLD_FOR_REVIEW']
];
const res=[];
for(const [name,fields,expected] of scenarios){
 const issue={key:'MDG-42',fields:{summary:'Supplier master-data review',status:{name:'In Progress'},description:Object.entries(fields).map(([a,b])=>`${a}: ${b}`).join('\n')}};
 const result=assessJiraChangeRequest(issue);
 res.push({case:name,expected,observed:result.verdict,pass:result.verdict===expected,flags:result.risks.map(x=>x.code)});
}
const noSponsor=assessUnavailableWithoutJira();
const report={suite:'synthetic sponsor-context ablation',requiresActualJira:false,claimsOfRealTenantIntegration:false,scenarios:res.length,pass:res.filter(x=>x.pass).length,sponsor_removed_result:noSponsor.verdict,sponsor_absent_cannot_produce_verdict:noSponsor.verdict==='UNVERIFIABLE_NO_JIRA',rows:res};
console.log(JSON.stringify(report,null,2));
if(report.pass!==report.scenarios||!report.sponsor_absent_cannot_produce_verdict)process.exit(1);
