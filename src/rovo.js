import api,{route} from '@forge/api';
import {validateIssueKey} from './core.mjs';
import {readAuthenticatedJiraApproval} from './approval-jira.mjs';
export const planIssue=async(payload)=>{
  const key=validateIssueKey(payload?.issueKey||payload?.context?.jira?.issueKey);
  return readAuthenticatedJiraApproval(key,{requestJira:(url,opts)=>api.asUser().requestJira(url,opts),routeTag:route});
};
