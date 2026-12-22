import {createServer} from 'node:http'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
const exec=promisify(execFile)
let busy=false
createServer(async(req,res)=>{
 const send=(status,value)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(value))}
 if(req.method!=='POST'||req.url!='/research'||busy)return send(409,{})
 busy=true
 try{
 let brief=''
 req.setEncoding('utf8')
 for await(const part of req){brief+=part;if(brief.length>3000)return send(400,{})}
 const login=await exec('codex',['login','status'],{timeout:8000})
 if(!/ChatGPT/i.test(login.stderr+login.stdout))return send(403,{})
 if(!brief)return send(200,{connected:true})
 const args=['--disable','shell_tool','--disable','unified_exec','-c','web_search="live"','exec','--json','--ephemeral','--skip-git-repo-check','--sandbox','read-only','--ignore-rules','--output-last-message','/tmp/result','-']
 if(req.headers['x-rajol-model']==='gpt-6-luna')args.unshift('--model','gpt-6-luna')
 const job=exec('codex',args,{timeout:210000,maxBuffer:2000000})
 job.child.stdin.end('Recherche publique en français. Cite les URL des sources et les incertitudes. Aucun fichier ni action externe. Réponse de 2200 caractères maximum.\n'+brief)
 const {stdout}=await job
 let usage=null
 for(const line of stdout.split('\n')){
 if(!line.trim())continue
 const event=JSON.parse(line)
 if(event.type!=='turn.completed'||!event.usage)continue
 usage??={inputs:0,cached:0,outputs:0}
 usage.inputs+=event.usage.input_tokens||0
 usage.cached+=event.usage.cached_input_tokens||0
 usage.outputs+=event.usage.output_tokens||0
 }
 const {readFile,unlink}=await import('node:fs/promises')
 const answer=await readFile('/tmp/result','utf8')
 await unlink('/tmp/result')
 send(200,{answer:answer.trim(),usage})
 }catch{send(503,{})}finally{busy=false}
}).listen(8000)
