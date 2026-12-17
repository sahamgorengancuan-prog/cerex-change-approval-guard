import fs from 'node:fs';
import path from 'node:path';
import yaml from 'yaml';
const {parse}=yaml;
export function auditManifest(root){
 const config=parse(fs.readFileSync(path.join(root,'manifest.yml'),'utf8'));
 const issues=[];
 const modules=config.modules??{};
 const functions=new Set((modules.function??[]).map(f=>f.key));
 const resources=new Map((config.resources??[]).map(r=>[r.key,r.path]));
 for(const panel of modules['jira:issuePanel']??[]){
   if(panel.render!=='native')issues.push('issue panel must use native UI Kit');
   if(!resources.has(panel.resource))issues.push('missing resource');
   if(!functions.has(panel.resolver?.function))issues.push('missing resolver');
   if(resources.has(panel.resource)&&!fs.existsSync(path.join(root,resources.get(panel.resource))))issues.push('resource file not found');
 }
 const actions=new Map((modules.action??[]).map(a=>[a.key,a]));
 for(const agent of modules['rovo:agent']??[]){
   for(const id of agent.actions??[])if(!actions.has(id))issues.push(`agent action missing: ${id}`);
 }
 for(const a of actions.values()){
   if(a.actionVerb!=='GET')issues.push('unexpected write-capable action');
   if(!functions.has(a.function))issues.push('action handler missing');
 }
 const scopes=config.permissions?.scopes??[];
 if(scopes.some(s=>s.startsWith('write:')))issues.push('unexpected write permissions');
 return {valid:issues.length===0,issues,registrationRequired:String(config.app?.id).includes('REPLACE_WITH_REGISTERED_APP_ID'),resourceCount:resources.size,agentCount:(modules['rovo:agent']??[]).length};
}
if(process.argv[1]?.endsWith('manifest-audit.mjs')){
 const result=auditManifest(process.cwd());console.log(JSON.stringify(result,null,2));
 if(!result.valid)process.exit(1);
}
