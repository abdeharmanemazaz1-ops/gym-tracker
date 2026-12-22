// Exécuté par SSH dans le conteneur web uniquement.
import {randomBytes,createHash} from 'node:crypto'
import {writeFileSync,renameSync} from 'node:fs'
const ticket=randomBytes(32).toString('hex')
const digest=createHash('sha256').update(ticket).digest('hex')
const file='/tmp/rajol-ticket'
const tmp=file+'.'+process.pid
writeFileSync(tmp,JSON.stringify({digest,expires:Date.now()+90000}),{mode:0o600,flag:'wx'})
renameSync(tmp,file)
process.stdout.write(ticket)
