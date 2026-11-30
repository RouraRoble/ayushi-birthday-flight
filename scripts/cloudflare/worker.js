import {solvedCarousel} from '../../sources/data/carousels.js'

const week=7*86400000
const boards={
    flight:{valid:(n,e)=>n>=20000&&n<=86400000&&e>=0&&e<=36,keys:(n,e)=>[n,-e],minimum:n=>Math.max(0,n-3500)},
    puzzle:{valid:(n,e)=>n>=10&&n<=4096&&e>=1&&e<=week,keys:(n,e)=>[n,e],minimum:(_,e)=>Math.max(0,e-3500)},
    bowling:{valid:(n,e)=>n>=0&&n<=10&&(e===2||(e===1&&n===10)),keys:(n,e)=>[-n,e],minimum:(_,e)=>500*e}
}
const upsert=`INSERT INTO best_scores(board,player,alias,points,extra,first_key,second_key,achieved)
    VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(board,player) DO UPDATE SET alias=excluded.alias,points=excluded.points,
    extra=excluded.extra,first_key=excluded.first_key,second_key=excluded.second_key,achieved=excluded.achieved
    WHERE (excluded.first_key,excluded.second_key)<(best_scores.first_key,best_scores.second_key)`
const tickLimit=`INSERT INTO score_limits(slot,window,hits) VALUES(?,?,1) ON CONFLICT(slot) DO UPDATE SET
    hits=CASE WHEN score_limits.window=excluded.window THEN score_limits.hits+1 ELSE 1 END,window=excluded.window
    WHERE score_limits.window<>excluded.window OR score_limits.hits<80 RETURNING hits`
const digest=async value=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')

async function parse(request) {
    const reader=request.body?.getReader()
    if(!reader)return null
    const decoder=new TextDecoder()
    let size=0,raw=''
    try {
        for(;;){
            const part=await reader.read()
            if(part.done)break
            size+=part.value.length
            if(size>8192){await reader.cancel();return null}
            raw+=decoder.decode(part.value,{stream:true})
        }
        return JSON.parse(raw+decoder.decode())
    } catch{return null} finally{reader.releaseLock()}
}
async function verifyHuman(env,response,hostname,ticket) {
    if(typeof response!=='string' || !response || response.length>2048)return false
    const result=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{
        method:'POST',body:new URLSearchParams({secret:env.TURNSTILE_SECRET,response}),signal:AbortSignal.timeout(6000)
    })
    if(!result.ok)return false
    const check=await result.json()
    return check.success===true && check.hostname===hostname && check.action==='hangar_score' && check.cdata===ticket
}
export default {
    async fetch(request,env){
        const url=new URL(request.url),origin=request.headers.get('Origin')
        if(url.pathname!=='/api/scores')return env.ASSETS.fetch(request)
        const headers={'Cache-Control':'no-store','Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff','Vary':'Origin'}
        const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers})
        if(origin && origin!==url.origin && origin!=='https://rouraroble.github.io')return reply({error:'Origen no admitido'},403)
        if(origin){headers['Access-Control-Allow-Origin']=origin;headers['Access-Control-Expose-Headers']='Retry-After'}
        if(request.method==='OPTIONS'){
            headers['Access-Control-Allow-Methods']='GET, POST, OPTIONS';headers['Access-Control-Allow-Headers']='Content-Type'
            headers['Access-Control-Max-Age']='3600'
            return new Response(null,{status:204,headers})
        }
        const board=url.searchParams.get('board')
        if(!Object.hasOwn(boards,board))return reply({error:'Prueba desconocida'},400)
        try{
            const cache=globalThis.caches?.default
            const cacheKey=new Request(url.origin+'/api/scores?board='+board)
            if(request.method==='GET'){
                const hit=await cache?.match(cacheKey)
                if(hit)return new Response(hit.body,{headers})
                const {results}=await env.SCORES.prepare('SELECT alias,points,extra FROM best_scores WHERE board=? ORDER BY first_key,second_key,achieved,player LIMIT 25').bind(board).all()
                if(cache)await cache.put(cacheKey,new Response(JSON.stringify({rows:results}),{headers:{'Cache-Control':'public,max-age=5'}}))
                return reply({rows:results})
            }
            if(request.method!=='POST')return reply({error:'Método no admitido'},405)
            if(!origin)return reply({error:'Origen requerido'},403)
            if(!request.headers.get('Content-Type')?.startsWith('application/json'))return reply({error:'Se necesita JSON'},415)
            if(Number(request.headers.get('Content-Length'))>8192)return reply({error:'Envío demasiado largo'},413)
            const body=await parse(request)
            if(!body || typeof body.token!=='string' || !/^[0-9a-f]{64}$/.test(body.token))return reply({error:'Partida incompleta'},400)
            const now=Date.now(), windowId=Math.floor(now/600000)
            // Fixed-size buckets rotate every ten minutes. D1 never receives an IP address.
            const bucket=await digest(windowId+'|'+(request.headers.get('CF-Connecting-IP')??'local'))
            const slot=((bucket[0]<<8)|bucket[1])%8192
            const counter=await env.SCORES.prepare(tickLimit).bind(slot,windowId).first()
            if(!counter){headers['Retry-After']=String(Math.ceil((600000-now%600000)/1000));return reply({error:'Espera un momento antes de enviar otra partida.'},429)}
            const player=hex(await digest(body.token))
            if(body.action==='start'){
                const ticket=crypto.randomUUID()
                await env.SCORES.prepare('INSERT INTO score_sessions(ticket,player,board,started) VALUES(?,?,?,?)').bind(ticket,player,board,now).run()
                if(parseInt(ticket.slice(0,2),16)<4)await env.SCORES.prepare('DELETE FROM score_sessions WHERE ticket IN (SELECT ticket FROM score_sessions WHERE started<? LIMIT 256)').bind(now-week).run()
                return reply({ticket})
            }
            const {alias,points,extra,ticket}=body, rules=boards[board]
            if(typeof alias!=='string'||!alias.trim()||alias.length>24||/[\p{Cc}\p{Cf}]/u.test(alias)||
                !Number.isSafeInteger(points)||!Number.isSafeInteger(extra)||!rules.valid(points,extra)||
                (board==='puzzle' && !solvedCarousel(body.layout,body.path,points)))return reply({error:'Resultado no válido'},400)
            if(typeof ticket!=='string'||!/^[a-f\d-]{36}$/.test(ticket))return reply({error:'Esta partida se guardó en el dispositivo.'},409)
            if(counter.hits>16){
                if(!env.TURNSTILE_SITE_KEY || !env.TURNSTILE_SECRET){
                    headers['Retry-After']=String(Math.ceil((600000-now%600000)/1000))
                    return reply({error:'Demasiadas partidas seguidas. Tu marca puede reintentarse más tarde.'},429)
                }
                if(!await verifyHuman(env,body.challenge,new URL(origin).hostname,ticket))
                    return reply({error:'Verifica que eres una persona.',sitekey:env.TURNSTILE_SITE_KEY},428)
            }
            // Replaying the same delivery is safe. A ticket cannot grant a new score or move to another browser or game.
            const used=await env.SCORES.prepare(`UPDATE score_sessions SET points=?,extra=? WHERE ticket=? AND player=? AND board=?
                AND started BETWEEN ? AND ? AND (points IS NULL OR (points=? AND extra=?)) RETURNING ticket`)
                .bind(points,extra,ticket,player,board,now-week,now-rules.minimum(points,extra),points,extra).first()
            if(!used)return reply({error:'La partida no se pudo verificar.'},409)
            await env.SCORES.prepare(upsert).bind(board,player,alias.trim(),points,extra,...rules.keys(points,extra),now).run()
            if(cache)await cache.delete(cacheKey)
            return reply({saved:true})
        }catch{return reply({error:'El marcador no está disponible'},503)}
    }
}
