import {createHash as importedCreateHash} from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import {validateIssueKey,planFromIssue,createSyntheticEvidence,validateEvidence,recordDecision} from '../src/core.mjs';
test('bounded planning from a valid Jira issue',()=>{const p=planFromIssue({key:'CEREX-42',fields:{summary:'Fix release pipeline'}});assert.equal(p.externalWrites,0);assert.equal(p.requiresHumanApproval,true);});
test('deny arbitrary identifiers',()=>{for(const x of ['../../../etc/passwd','CEREX-0','my-12','X-11?token=1'])assert.throws(()=>validateIssueKey(x));});
test('synthetic digest verifies',()=>assert.equal(validateEvidence(createSyntheticEvidence('CEREX-42')).integrityConsistent,true));
test('detect forged digest',()=>{const e=createSyntheticEvidence('CEREX-42');e.artifact+=' tampered';assert.throws(()=>validateEvidence(e),/mismatch/);});
test('reject real writes',()=>{const e=createSyntheticEvidence('CEREX-42');e.externalSystemChanges=1;assert.throws(()=>validateEvidence(e),/write not permitted/);});
test('reject missing confirmation',()=>{const e=createSyntheticEvidence('CEREX-42');assert.throws(()=>recordDecision(e,'approve'),/Human confirmation/);});
test('record synthetic approval without external writes',()=>{const p=recordDecision(createSyntheticEvidence('CEREX-42'),'approve',{humanConfirmed:true});assert.equal(p.status,'SYNTHETIC_APPROVED');assert.equal(p.externalSystemChanges,0);});


// Negative result: ordinary SHA-256 does not authenticate the producer. A creator
// able to alter both payload and hash can make a different, hash-consistent file.
test('recomputed digest cannot prove execution provenance',()=>{
 const createHash=importedCreateHash;
 const e=createSyntheticEvidence('CEREX-42');
 e.artifact='CEREX-42: synthetic fabricated report, no external write';
 e.sha256=createHash('sha256').update(e.artifact).digest('hex');
 const checked=validateEvidence(e);
 assert.equal(checked.integrityConsistent,true);
 assert.equal(checked.originAuthenticated,false);
});
