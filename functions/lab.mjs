import { getStore } from '@netlify/blobs'
import { handler } from '../service.mjs'
export default (req, context) =>
  handler(
    req,
    () => getStore({ name: 'maylab-v1', consistency: 'strong' }),
    process.env.MAYLAB_KEY,
    context.ip,
  )
export const config = { rateLimit: { windowLimit: 90, windowSize: 60, aggregateBy: ['ip'] } }
