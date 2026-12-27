import { createServer } from 'vite'
import { BlobsServer } from '@netlify/blobs/server'
import { getStore } from '@netlify/blobs'
import { handler } from '../service.mjs'
const server = new BlobsServer({ directory: '.netlify/local-blobs' })
const { port } = await server.start()
const db = getStore({
  name: 'maylab-v1',
  siteID: 'dev',
  apiURL: 'http://localhost:' + port,
  token: 'local',
  consistency: 'strong',
})
const vite = await createServer({
  plugins: [
    {
      name: 'local-api',
      configureServer(v) {
        v.middlewares.use('/.netlify/functions/lab', async (req, res) => {
          const parts = []
          for await (const chunk of req) parts.push(chunk)
          const response = await handler(
            new Request('http://' + req.headers.host + req.url, {
              method: req.method,
              headers: req.headers,
              body: parts.length ? Buffer.concat(parts) : undefined,
            }),
            () => db,
            process.env.MAYLAB_KEY,
          )
          res.writeHead(response.status, Object.fromEntries(response.headers))
          res.end(await response.text())
        })
      },
    },
  ],
})
await vite.listen()
vite.printUrls()
