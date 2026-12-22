import http from 'node:http'
import net from 'node:net'
import {lookup} from 'node:dns/promises'
import ipaddr from 'ipaddr.js'
const proxy=http.createServer((req,res)=>{res.writeHead(403);res.end()})
proxy.on('connect',async(req,client,head)=>{
 client.on('error',()=>client.destroy())
 try{
  if(!/^[a-z0-9.-]+:443$/i.test(req.url))throw Error()
  const {address}=await lookup(req.url.slice(0,-4),{family:4})
  if(ipaddr.parse(address).range()!=='unicast'||address==='169.58.79.155')throw Error()
  const dest=net.connect(443,address,()=>{
   client.write('HTTP/1.1 200 Connection Established\r\n\r\n')
   if(head.length)dest.write(head)
   dest.pipe(client);client.pipe(dest)
  })
  dest.on('error',()=>client.destroy())
  dest.setTimeout(90000,()=>dest.destroy())
  client.on('close',()=>dest.destroy())
 }catch{client.destroy()}
})
proxy.listen(3128)
