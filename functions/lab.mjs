import {getStore} from '@netlify/blobs'
import {handler} from '../service.mjs'
export default req=>handler(req,()=>getStore({name:'maylab-v1',consistency:'strong'}),process.env.MAYLAB_KEY)
