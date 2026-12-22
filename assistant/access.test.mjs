import assert from 'node:assert/strict'
import {randomBytes,createHash} from 'node:crypto'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {writeFileSync} from 'node:fs'
const ticket=randomBytes(32).toString('hex')
const path=join(tmpdir(),'rajol-'+randomBytes(12).toString('hex'))
Object.assign(process.env,{PORT:'18795',DB:':memory:',AUTH_TEST:'1',TEST_TICKET:path})
await import('./server.mjs')
const ask=(action,cookie='',key=ticket)=>fetch('http://127.0.0.1:18795/api',{method:'POST',headers:{'X-Assistant':'1',cookie},body:JSON.stringify({action,project:'HEC',ticket:key})})
assert.equal((await ask('read')).status,401)
const issue=expires=>writeFileSync(path,JSON.stringify({expires,digest:createHash('sha256').update(ticket).digest('hex')}),{mode:0o600})
issue(Date.now()-100)
assert.equal((await ask('login')).status,401)
issue(Date.now()+90000)
assert.equal((await ask('login','','wrong')).status,401)
const login=await ask('login')
assert.equal(login.status,200)
const cookie=login.headers.get('set-cookie').split(';')[0]
assert.equal((await ask('login')).status,401)
assert.equal((await ask('read',cookie)).status,200)
assert.equal((await ask('logout',cookie)).status,200)
assert.equal((await ask('read',cookie)).status,401)
console.log('Verrouillage, expiration, usage unique et révocation OK')
process.exit()
