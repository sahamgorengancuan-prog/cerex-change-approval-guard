import {validateIssueKey,planFromIssue} from './core.mjs';

/** Read Jira data from a Forge-provided, authenticated transport.
 * The HTTP transport and Forge route template are injected so this policy can
 * be tested without credentialled Jira or a fake tenant.
 */
export async function readJiraIssuePlan(issueKey,{requestJira,routeTag}) {
  const key=validateIssueKey(issueKey);
  if(typeof requestJira!=='function'||typeof routeTag!=='function')throw new Error('Authenticated Jira transport required');
  const response=await requestJira(routeTag`/rest/api/3/issue/${key}?fields=summary,status`,{method:'GET'});
  if(!response || !response.ok){
    const status=response?.status??0;
    if(status===401||status===403)throw new Error('No authenticated permission to read this Jira issue');
    if(status===404)throw new Error('Jira issue not found or inaccessible');
    throw new Error(`Jira read failed (${status})`);
  }
  const issue=await response.json();
  if(!issue||issue.key!==key)throw new Error('Jira response issue key mismatch');
  const plan=planFromIssue(issue);
  return {...plan,source:'authenticated-jira-read',jiraStatus:String(issue.fields?.status?.name??'Unknown').slice(0,64)};
}
