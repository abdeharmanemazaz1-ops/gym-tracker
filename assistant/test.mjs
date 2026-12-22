import assert from 'node:assert/strict'
process.env.DB=':memory:'
process.env.PORT='18787'
await import('./server.mjs')
const ask=async(project,action,body,id)=> (await fetch('http://127.0.0.1:18787/api',{method:'POST',headers:{'X-Assistant':'1'},body:JSON.stringify({project,action,body,id})})).json()
assert.equal((await ask('HEC','note','Dossier A')).items.length,1)
assert.equal((await ask('ESSEC','read')).items.length,0)
const task=(await ask('ESSEC','task','Lettre')).items[0]
await ask('HEC','done','',task.id)
assert.equal((await ask('ESSEC','read')).items[0].kind,'task')
assert.equal((await ask('ESSEC','done','',task.id)).items[0].kind,'done')
assert.match((await ask('Général','chat','Ma candidature')).items.at(-1).body,/Quelle candidature/)
assert.equal((await fetch('http://127.0.0.1:18787/api',{method:'POST',headers:{'X-Assistant':'1',Origin:'https://example.org'}})).status,403)
const update=async(project,progress)=>fetch('http://127.0.0.1:18787/api',{method:'POST',headers:{'X-Assistant':'1'},body:JSON.stringify({project,action:'edit',id:task.id,body:'Lettre',plan:'Relire',agent:'Codex',progress})})
assert.equal((await update('HEC',25)).status,404)
assert.equal((await update('ESSEC',101)).status,400)
for(const progress of [35,100,0]){
 const t=(await (await update('ESSEC',progress)).json()).items[0]
 assert.deepEqual([t.agent,t.plan,t.progress,t.kind],['Codex','Relire',progress,progress===100?'done':'task'])
}
const dispatch=await ask('HEC','dispatch','Benchmark public;Rédiger une lettre;Relire la lettre;Signer le dossier')
assert.deepEqual(dispatch.items.slice(-4).map(t=>t.agent),['Chercheur','Bosseur','Superviseur','Moi'])
const [web,draft]=dispatch.items.slice(-4)
assert.equal((await ask('HEC','execute','',web.id)).error.includes('Codex'),true)
assert.deepEqual(await ask('ESSEC','execute','',draft.id),{})
const original=globalThis.fetch
const limits=[]
globalThis.fetch=(url,options)=>url.includes('11434')?(limits.push(JSON.parse(options.body).options.num_predict),Promise.resolve(Response.json({message:{content:JSON.stringify({reponse:'Texte de test'})},eval_count:4}))) :original(url,options)
const prepared=await ask('HEC','execute','',draft.id)
assert.equal(prepared.items.find(t=>t.id===draft.id).progress,75)
assert.equal((await ask('HEC','review','',draft.id)).items.at(-1).agent,'Superviseur')
assert.equal((await ask('HEC','archive','',draft.id)).items.at(-1).kind,'note')
assert.ok((await ask('HEC','stats')).rows.some(r=>r.tokens===4))
for(const effort of ['deep','urgent','unknown']){
 const r=await original('http://127.0.0.1:18787/api',{method:'POST',headers:{'X-Assistant':'1'},body:JSON.stringify({project:'HEC',action:'chat',body:'Bonjour',effort})})
 assert.equal(r.status,effort==='unknown'?400:200)
}
assert.deepEqual(limits,[450,1400,900])
assert.match((await ask('Général','chat','tu est qui?')).items.at(-1).body,/^Je suis Rajol/)
globalThis.fetch=(url,options)=>url.includes('11434')?Promise.resolve(Response.json({message:{content:JSON.stringify({reponse:'Okay, the user is asking...'})}})):original(url,options)
assert.match((await ask('HEC','chat','Peux-tu préciser ?')).items.at(-1).body,/réponse fiable/)
assert.deepEqual(await ask('ESSEC','file','',draft.id),{})
const file=(await ask('HEC','file','',draft.id)).items.at(-1)
assert.equal(file.kind,'file')
assert.equal((await ask('HEC','trash','',file.id)).items.at(-1).kind,'trash')
assert.equal((await ask('HEC','restore','',file.id)).items.at(-1).kind,'file')
assert.deepEqual(await ask('HEC','codex','public',web.id),{})
const supervisor=(await ask('HEC','read')).items.find(t=>t.agent==='Superviseur'&&t.plan)
const method=(await ask('HEC','method','',supervisor.id)).items.at(-1)
assert.equal(method.kind,'method')
assert.ok(!(await ask('HEC','forget','',method.id)).items.some(t=>t.id===method.id))
assert.deepEqual((await ask('HEC','dispatch','Vérifier les disponibilités;Vérifier la qualité du rapport')).items.slice(-2).map(t=>t.agent),['Bosseur','Superviseur'])
globalThis.fetch=(url,options)=>url.includes('11434')?Promise.resolve(Response.json({message:{content:JSON.stringify({reponse:'Brouillon privé'})}})):original(url,options)
await ask('ESSEC','mission','Connexion au portail\nRédiger un résumé\nBenchmark web')
await new Promise(r=>setTimeout(r,80))
const steps=async()=> (await ask('ESSEC','read')).items.filter(t=>t.flow&&t.id!==t.flow)
const flow=await steps()
assert.deepEqual(flow.map(t=>t.stage),['access','queued','approval'])
await ask('ESSEC','resume','Portail consulté',flow[0].id)
await new Promise(r=>setTimeout(r,80))
assert.equal((await steps())[1].stage,'ready')
assert.match((await ask('ESSEC','codex','test',flow[2].id)).error,/précédentes/)
assert.match((await ask('ESSEC','done','',flow[1].id)).error,/discussion/)
await ask('ESSEC','inspect','',flow[1].id)
await ask('ESSEC','revise','Raccourcis',flow[1].id)
assert.equal((await steps())[1].stage,'ready')
await ask('ESSEC','resume','',flow[1].id)
assert.deepEqual(await ask('ESSEC','codex','test',flow[2].id),{})
await ask('ESSEC','skip','',flow[2].id)
assert.equal((await steps())[2].kind,'skipped')
assert.equal((await steps())[2].progress,0)
await ask('HEC','mission','Rédiger une invitation\nRelire le brouillon')
await new Promise(r=>setTimeout(r,80))
const dependent=async()=> (await ask('HEC','read')).items.filter(t=>t.flow&&t.id!==t.flow)
const [first,second]=await dependent()
assert.equal(first.stage,'ready')
assert.equal(second.stage,'queued')
assert.match((await ask('HEC','skip','',second.id)).error,/précédentes/)
await ask('HEC','resume','',first.id)
await new Promise(r=>setTimeout(r,80))
assert.equal((await dependent())[1].stage,'ready')
const docs=await ask('HEC','chat','je veut que tu écrive ça sur ce google docs: https://docs.google.com/document/d/FAKE123/edit?tab=t.0')
assert.match(docs.items.at(-1).body,/Préparer dans Google Docs/)
const message='ok fait moi une recherche sur les deadline du programme et mes les sur ce google doc : https://docs.google.com/document/d/FAKE123/edit?hl=fr&tab=t.0'
let sent=[]
globalThis.fetch=(url,options)=>{
 if(url.includes('11434'))return Promise.resolve(Response.json({message:{content:JSON.stringify({reponse:'Quelles sont les échéances publiques du Master fictif 2027 ?'})}}))
 if(url.includes('codex:8000')){sent.push(options.body);return Promise.resolve(Response.json({answer:'Résultat fictif avec sources'}))}
 return original(url,options)
}
const items=(await ask('Général','chat',message)).items
const source=items.find(r=>r.body===message)
assert.ok(source.docSearch)
const search=items.find(t=>t.doc_request===source.id)
assert.equal(search.stage,'approval')
assert.doesNotMatch(search.body,/google|FAKE123/i)
assert.equal((await ask('Général','docSearch','',source.id)).items.filter(t=>t.doc_request===source.id).length,1)
const authorize=(body,permit)=>original('http://127.0.0.1:18787/api',{method:'POST',headers:{'X-Assistant':'1'},body:JSON.stringify({action:'codex',permit,id:search.id,approved:true,project:'Général',body})})
assert.equal((await authorize(message)).status,400)
assert.equal(sent.length,0)
assert.equal((await authorize('Texte direct')).status,403)
assert.ok((await ask('Général','preparePublic','mon mail test@example.org',search.id)).error)
const preview=await ask('Général','preparePublic',search.body+' Master fictif 2027',search.id)
assert.ok(preview.permit)
assert.equal((await authorize('Texte modifié',preview.permit)).status,403)
assert.equal(sent.length,0)
const done=await (await authorize(preview.text,preview.permit)).json()
assert.deepEqual(sent,[preview.text])
assert.equal((await authorize(preview.text,preview.permit)).status,409)
assert.equal(done.items.find(t=>t.doc_request===source.id).plan,'Résultat fictif avec sources')
assert.equal(sent.length,1)
let interpreted=0
let forwarded
globalThis.fetch=(url,options)=>{
 if(url.includes('manager:8000/interpret')){
  interpreted++
  const {message}=JSON.parse(options.body)
  return Promise.resolve(Response.json({answer:message.includes('du programme')
   ?{intent:'clarify',question:'Quel programme et quelle rentrée ?'}
   :{intent:'mission',steps:['Recherche web sur les dates publiques du programme HEC MiM 2027']}}))
 }
 if(url.includes('browser:8000')){forwarded=JSON.parse(options.body);return Promise.resolve(Response.json({ok:true}))}
 return original(url,options)
}
const clarifying=(await ask('HEC','chat','Tu pourrais trouver les dates du programme stp ?')).items
assert.equal(clarifying.at(-1).body,'Quel programme et quelle rentrée ?')
const proposed=(await ask('HEC','chat','Tu pourrais rechercher les dates HEC MiM 2027 stp ?')).items
const proposal=proposed.find(t=>t.kind==='mission_proposal')
assert.ok(proposal)
assert.ok(!proposed.some(t=>t.body.startsWith('Recherche web sur les dates publiques')))
await ask('HEC','launchProposal','',proposal.id)
await new Promise(r=>setTimeout(r,80))
const launched=(await ask('HEC','read')).items
assert.ok(!launched.some(t=>t.id===proposal.id))
assert.equal(launched.find(t=>t.body.startsWith('Recherche web sur les dates publiques')).stage,'approval')
assert.equal(interpreted,2)
const url='https://docs.google.com/document/d/FAKE123/edit?tab=t.0'
const exact='  Échéance : 2 mai !\n\nLa recherche est terminée.  '
const literal=(await ask('HEC','chat','Insère ceci dans '+url+'\nTexte exact :\n'+exact)).items.at(-2)
assert.equal(literal.docExact,exact)
assert.equal(literal.docSearch,false)
const control={url,token:'a'.repeat(48),text:exact}
const browser=(op,extra={})=>original('http://127.0.0.1:18787/api',{method:'POST',headers:{'X-Assistant':'1'},body:JSON.stringify({action:'browser',id:0,project:'HEC',browser:{op,...control,...extra}})})
assert.equal((await browser('docs',{approved:true})).status,403)
const {permit}=await (await browser('prepareDocs')).json()
assert.ok(permit)
assert.equal((await browser('docs',{permit,approved:true,text:'autre texte'})).status,403)
assert.equal((await browser('docs',{permit,approved:true})).status,200)
assert.equal(forwarded.text,exact)
assert.equal((await browser('docs',{permit,approved:true})).status,403)
console.log('OK')
process.exit()
