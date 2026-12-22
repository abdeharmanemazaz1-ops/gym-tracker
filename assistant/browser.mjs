import http from 'node:http'
import {firefox} from 'playwright'
import {randomBytes,createHash,createCipheriv,createDecipheriv} from 'node:crypto'
import {readFileSync,writeFileSync,existsSync,unlinkSync,renameSync} from 'node:fs'
const key=readFileSync('/run/session-key')
function save(path,data){
 const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',key,iv)
 c.setAAD(Buffer.from(path))
 const enc=Buffer.concat([c.update(JSON.stringify(data)),c.final()])
 writeFileSync(path+'.new',Buffer.concat([iv,c.getAuthTag(),enc]),{mode:0o600})
 renameSync(path+'.new',path)
}
function restore(path){
 const b=readFileSync(path),d=createDecipheriv('aes-256-gcm',key,b.subarray(0,12))
 d.setAAD(Buffer.from(path));d.setAuthTag(b.subarray(12,28))
 return JSON.parse(Buffer.concat([d.update(b.subarray(28)),d.final()]))
}
let browser,page,context,sid,scope,busy=false,timer,origin,path
async function close(){
 clearTimeout(timer);timer=null;sid=null;page=null;context=null
 if(browser)await browser.close().catch(()=>{})
 browser=null
}
function site(raw){
 const u=new URL(raw)
 if(u.protocol!=='https:'||u.port||u.username||u.password||!u.hostname.includes('.'))throw Error()
 return u
}
async function handle({op,approved,project,id,url,token,x,y,text,button,expected,replace}){
 const ref=JSON.stringify([project,id])
 if(op==='open'||op==='restore'||op==='forget'){
  const target=site(url)
  const file='/vault/'+createHash('sha256').update(JSON.stringify([project,target.origin])).digest('hex')
  if(op==='forget'){
   if(existsSync(file))unlinkSync(file)
   if(file===path)await close()
   return {closed:true}
  }
  if(op==='restore'&&!existsSync(file))return {error:'Aucune session enregistrée pour ce site dans ce projet.'}
  if(page&&replace!==true)return {replace:true,error:'Fenêtre déjà ouverte.'}
  await close()
  scope=ref;sid=randomBytes(24).toString('hex');origin=target.origin;path=file
  browser=await firefox.launch({headless:true,proxy:{server:'http://exitproxy:3128'},firefoxUserPrefs:{'media.peerconnection.enabled':false,'signon.rememberSignons':false,'network.proxy.allow_hijacking_localhost':true}})
  context=await browser.newContext({viewport:{width:1080,height:740},locale:'fr-FR',acceptDownloads:false,serviceWorkers:'block',storageState:op==='restore'?restore(file):undefined})
  await context.route('**/*',route=>{
   try{site(route.request().url());return route.continue()}catch{return route.abort()}
  })
  page=await context.newPage()
  context.on('page',p=>{const prev=page;page=p;p.on('close',()=>{if(page===p)page=prev})})
  await page.goto(target.href,{waitUntil:'domcontentloaded',timeout:25000})
 }else{
  if(!sid||scope!==ref||(op!=='attach'&&token!==sid)||!page)return {error:'Session expirée. Rouvre le navigateur.'}
  if(op==='close'){await close();return {closed:true}}
  if(['type','key','click','save','read'].includes(op)&&site(page.url()).origin!==expected)
   return {error:'Le domaine a changé. Actualise la page avant de continuer.'}
  if(op==='docs'){
   const docId=raw=>{
    const u=site(raw)
    if(u.origin!=='https://docs.google.com')return null
    return u.pathname.match(/^\/document\/(?:u\/\d+\/)?d\/([\w-]+)\/edit\/?$/)?.[1]
   }
   const id=docId(url)
   const correct=()=>id&&docId(page.url())===id&&expected==='https://docs.google.com'&&
    (new URL(url).searchParams.get('tab')||'t.0')===(new URL(page.url()).searchParams.get('tab')||'t.0')
   if(!correct()||approved!==true||typeof text!=='string'||!text.trim()||text.length>6000)
    return {error:'Vérifie le document, son onglet et la longueur du brouillon (6 000 caractères maximum).'}
   const focused=()=>page.evaluate(()=>{
    const frame=document.activeElement
    if(!frame?.matches('iframe.docs-texteventtarget-iframe'))return false
    const doc=frame.contentDocument
    return !!doc&&(doc.activeElement?.isContentEditable||doc.designMode==='on')
   })
   if(!await focused())return {error:'Clique dans le corps du document en mode modification, à l’endroit où écrire.'}
   for(const chunk of text.replace(/\r\n?/g,'\n').split(/(\n)/)){
    if(!chunk)continue
    if(!correct()||!await focused())return {error:'La cible a changé. Vérifie le document avant de recommencer.'}
    if(chunk==='\n')await page.keyboard.press('Enter')
    else await page.keyboard.type(chunk)
   }
  }
  if(op==='type'){
   const safe=await page.evaluate(()=>{const e=document.activeElement;return e&&(e.isContentEditable||['INPUT','TEXTAREA'].includes(e.tagName))})
   if(!safe||site(page.url()).origin!==expected)return {error:'Clique sur un champ de la page principale, puis réessaie.'}
  }
  if(op==='save'){
   if(site(page.url()).origin!==origin)return {error:'Reviens sur le site initial avant de mémoriser la session.'}
   const state=await context.storageState()
   const host=new URL(origin).hostname
   state.cookies=state.cookies.filter(c=>c.domain===host||c.domain==='.'+host)
   state.origins=state.origins.filter(o=>o.origin===origin)
   save(path,state)
  }else if(op==='read'){
   if(site(page.url()).origin!==origin)throw Error()
   return {excerpt:(await page.locator('body').innerText({timeout:3000})).slice(0,2500)}
  }else if(op==='click'&&Number.isFinite(x)&&Number.isFinite(y))await page.mouse.click(x,y)
  else if(op==='type'&&typeof text==='string'&&text.length<=2000)await page.keyboard.insertText(text)
  else if(op==='key'&&['Enter','Tab','Backspace','Escape','ArrowDown','ArrowUp'].includes(button))await page.keyboard.press(button)
  else if(op==='scroll')await page.mouse.wheel(0,y>0?540:-540)
  else if(op==='back')await page.goBack({waitUntil:'domcontentloaded',timeout:15000})
  else if(!['refresh','attach','docs'].includes(op))throw Error()
 }
 clearTimeout(timer);timer=setTimeout(()=>close(),15*60*1000)
 await new Promise(r=>setTimeout(r,450))
 const image=await page.screenshot({type:'jpeg',quality:76,timeout:6000})
 return {image:image.toString('base64'),token:sid,site:site(page.url()).origin,saved:existsSync(path)}
}
http.createServer(async(req,res)=>{
 res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store')
 if(req.method!=='POST'||req.url!=='/control'||req.headers['x-rajol']!=='1'||req.headers.origin||busy){res.writeHead(403);return res.end('{}')}
 busy=true
 try{
  let body='';req.setEncoding('utf8')
  for await(const part of req){body+=part;if(body.length>16000)throw Error()}
  res.end(JSON.stringify(await handle(JSON.parse(body))))
 }catch{if(!timer)await close();res.end(JSON.stringify({error:'Action impossible. Vérifie le site HTTPS ou rouvre la session.'}))}
 finally{busy=false}
}).listen(8000)
