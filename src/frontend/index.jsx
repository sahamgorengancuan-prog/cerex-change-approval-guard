import React,{useEffect,useState} from 'react';
import ForgeReconciler,{Heading,Text,Button,Stack,SectionMessage} from '@forge/react';
import {invoke,view} from '@forge/bridge';

const App=()=>{
  const [key,setKey]=useState(null);
  const [report,setReport]=useState(null);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState('');
  useEffect(()=>{view.getContext().then(ctx=>setKey(ctx?.extension?.issue?.key??null)).catch(()=>setError('Jira context unavailable'));},[]);
  const inspect=async()=>{
    if(!key)return;
    setLoading(true);setError('');setReport(null);
    try{setReport(await invoke('assessIssue',{issueKey:key}));}
    catch(err){setError(String(err?.message??err));}
    finally{setLoading(false);}
  };
  return <Stack space='space.200'>
    <Heading as='h3'>CereX Change Approval Guard</Heading>
    <Text>Manufacturing master-data change review — Jira issue {key||'not identified'}</Text>
    <Text>No automatic approval. No SAP write. Requires the actual Jira record and a human reviewer.</Text>
    <Button appearance='primary' isDisabled={loading||!key} onClick={inspect}>{loading?'Reviewing evidence...':'Check this Jira change request'}</Button>
    {report&&<SectionMessage title={`Evidence gate: ${report.verdict}`} appearance={report.risks?.length?'warning':'information'}>
      <Text>Issue: {report.issueKey} — {report.summary}</Text>
      <Text>BP ID: {report.bpId||'MISSING'} | Type: {report.changeType||'MISSING'}</Text>
      <Text>Jira status: {report.jiraStatus}</Text>
      <Text>Checks: {(report.fieldsObserved||[]).join(', ')||'none'}</Text>
      {(report.risks||[]).map((risk,i)=><Text key={i}>Risk {i+1}: {risk.detail}</Text>)}
      <Text>External changes: {report.externalWrites}. Human approval required: YES.</Text>
      <Text>{report.disclaimer}</Text>
      <Text>Source: {report.source}; audit origin does not establish independent execution attestation.</Text>
    </SectionMessage>}
    {error&&<SectionMessage title='Cannot verify Jira evidence' appearance='error'><Text>{error}</Text></SectionMessage>}
  </Stack>;
};
ForgeReconciler.render(<React.StrictMode><App/></React.StrictMode>);
