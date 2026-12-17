import {validateIssueKey} from './core.mjs';
import {assessJiraChangeRequest} from './approval-policy.mjs';
/** The response MUST come from Forge asUser Jira REST, not caller-provided fields. */
export async function readAuthenticatedJiraApproval(issueKey,{requestJira,routeTag}){
 const key=validateIssueKey(issueKey);
 if(typeof requestJira!=='function'||typeof routeTag!=='function')throw new Error('Authenticated Jira transport required');
 const result=await requestJira(routeTag`/rest/api/3/issue/${key}?fields=summary,description,status,labels`,{method:'GET'});
 if(!result?.ok){
  if([401,403].includes(result?.status))throw new Error('Jira issue access denied');
  if(result?.status===404)throw new Error('Jira issue not found');
  throw new Error(`Jira read failure (${result?.status??0})`);
 }
 const issue=await result.json();
 if(issue?.key!==key)throw new Error('Jira issue key mismatch');
 return assessJiraChangeRequest(issue);
}
