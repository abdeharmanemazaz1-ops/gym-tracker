import {createServer, connect} from 'node:net'

createServer(client => {
  const upstream = connect(9120, 'workspace')
  client.on('error', () => upstream.destroy())
  upstream.on('error', () => client.destroy())
  client.on('close', () => upstream.destroy())
  upstream.on('close', () => client.destroy())
  client.pipe(upstream).pipe(client)
}).listen(9120)
