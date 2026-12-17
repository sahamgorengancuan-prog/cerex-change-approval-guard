import {makeResolver} from '@forge/resolver';
import api,{route} from '@forge/api';
import {validateIssueKey,createSyntheticEvidence,validateEvidence} from './core.mjs';
import {readJiraIssuePlan} from './jira-plan.mjs';
import {readAuthenticatedJiraApproval} from './approval-jira.mjs';

const getJira=(url,opts)=>api.asUser().requestJira(url,opts);

const assessIssue=async({payload})=>{
  const key=validateIssueKey(payload?.issueKey);
  // Never trust browser-supplied supplier metadata, evidence, or approval verdict.
  return readAuthenticatedJiraApproval(key,{requestJira:getJira,routeTag:route});
};

const planIssue=async({payload})=>{
  const key=validateIssueKey(payload?.issueKey);
  return readJiraIssuePlan(key,{requestJira:getJira,routeTag:route});
};

const getFixtureProof=({payload})=>{
  const key=validateIssueKey(payload?.issueKey);
  return validateEvidence(createSyntheticEvidence(key));
};

export const handler=makeResolver({assessIssue,planIssue,getFixtureProof});
