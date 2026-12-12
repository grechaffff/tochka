import {analyze} from '../../server/analyze.mjs';
export default (request:Request,context:{ip?:string})=>analyze(request,{ip:context.ip||'unknown'});
export const config={path:'/api/analyze',rateLimit:{windowLimit:4,windowSize:60,aggregateBy:['ip','domain']}};
