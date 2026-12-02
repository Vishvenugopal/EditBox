import { relay } from '../relay.mjs';
import handler from 'vinext/server/fetch-handler';
export default {fetch(request:Request,env:Cloudflare.Env,ctx:ExecutionContext){return new URL(request.url).pathname.startsWith('/pair/') ? relay(request,env.DB) : handler.fetch(request,env,ctx)}};
