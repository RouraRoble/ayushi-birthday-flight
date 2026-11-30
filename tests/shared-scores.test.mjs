import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {test} from 'node:test'
import scores from '../scripts/cloudflare/worker.js'

function database() {
    const db=new DatabaseSync(':memory:')
    db.exec(readFileSync(new URL('../scripts/cloudflare/schema.sql',import.meta.url),'utf8'))
    return {db,SCORES:{prepare(sql){
        const statement=db.prepare(sql)
        return {bind(...args){return {run:()=>statement.run(...args),first:()=>statement.get(...args),all:()=>({results:statement.all(...args)})}}}
    }}}
}
const address='https://el-hangar-de-ayushi.pages.dev/api/scores?board='
function post(env,board,payload) {
    return scores.fetch(new Request(address+board,{method:'POST',headers:{'content-type':'application/json',Origin:'https://rouraroble.github.io'},body:JSON.stringify(payload)}),env)
}
async function start(env,board,id) {
    const {ticket}=await (await post(env,board,{action:'start',token:id.repeat(64)})).json()
    env.db.prepare('UPDATE score_sessions SET started=? WHERE ticket=?').run(Date.now()-90000,ticket)
    return ticket
}
function solution(){
    const layout='582103476',q=[[layout,'']],seen=new Set([layout])
    for(const [a,path] of q){
        if(a==='123456780')return {layout,path}
        const z=a.indexOf('0')
        for(let i=0;i<9;i++){
            if(Math.abs(z%3-i%3)+Math.abs(Math.floor(z/3)-Math.floor(i/3))!==1)continue
            const b=[...a];[b[z],b[i]]=[b[i],b[z]];const state=b.join('')
            if(!seen.has(state)){seen.add(state);q.push([state,path+a[i]])}
        }
    }
}
async function submit(env,board,id,alias,points,extra,ticket) {
    ticket??=Object.hasOwn({bowling:1,flight:1,puzzle:1},board)?await start(env,board,id):'unavailable'
    return post(env,board,{ticket,token:id.repeat(64),alias,points,extra,...(board==='puzzle'?solution():{})})
}
test('Dos personas ven las mismas marcas y cada dispositivo conserva su mejor partida',async()=>{
    const env=database()
    assert.equal((await submit(env,'bowling','a','Luna',7,2)).status,200)
    await submit(env,'bowling','b','Nube',10,2)
    await submit(env,'bowling','a','Luna',10,1)
    await submit(env,'bowling','a','Luna',10,1)
    await submit(env,'bowling','a','Luna',3,2)
    const response=await scores.fetch(new Request(address+'bowling',{headers:{Origin:'https://rouraroble.github.io'}}),env)
    assert.equal(response.headers.get('Access-Control-Allow-Origin'),'https://rouraroble.github.io')
    assert.deepEqual((await response.json()).rows,[{alias:'Luna',points:10,extra:1},{alias:'Nube',points:10,extra:2}])
})
test('El tiempo y las estrellas desempatan en la prueba correspondiente',async()=>{
    const env=database()
    for(const board of ['flight','puzzle']){
        const puzzle=board==='puzzle'
        await submit(env,board,'c','Ventana',puzzle?10:50000,12)
        await submit(env,board,'d','Mochila',puzzle?10:50000,18)
        await submit(env,board,'e','Torre',puzzle?10:53000,24)
        const {rows}=await (await scores.fetch(new Request(address+board),env)).json()
        assert.deepEqual(rows.map(r=>r.alias),board==='flight'?['Mochila','Ventana','Torre']:['Ventana','Mochila','Torre'])
    }
})
test('El permiso de partida caduca, pertenece al jugador y admite reintentos idénticos',async()=>{
    const env=database(),ticket=await start(env,'flight','a')
    assert.equal((await submit(env,'flight','b','Otra',43000,36,ticket)).status,409)
    assert.equal((await submit(env,'flight','a','Ayushi',43000,36,ticket)).status,200)
    assert.equal((await submit(env,'flight','a','Ayushi',43000,36,ticket)).status,200)
    assert.equal((await submit(env,'flight','a','Ayushi',42000,36,ticket)).status,409)
    env.db.prepare('UPDATE score_sessions SET started=0 WHERE ticket=?').run(ticket)
    assert.equal((await submit(env,'flight','a','Ayushi',43000,36,ticket)).status,409)
})
test('El puzle debe alcanzar el orden final y el límite restringe nuevos envíos',async()=>{
    const env=database(),ticket=await start(env,'puzzle','f')
    const payload={ticket,token:'f'.repeat(64),alias:'Piloto',points:10,extra:4500,layout:'582103476',path:'1111111111'}
    assert.equal((await post(env,'puzzle',payload)).status,400)
    Object.assign(payload,solution())
    Object.assign(env,{TURNSTILE_SECRET:'local-unit-test',TURNSTILE_SITE_KEY:'local-unit-test'})
    env.db.exec('UPDATE score_limits SET hits=16')
    assert.equal((await post(env,'puzzle',payload)).status,428)
    env.db.exec('UPDATE score_limits SET hits=80')
    assert.equal((await post(env,'puzzle',payload)).status,429)
})
test('La API valida la modalidad, el nombre, la marca y el número de tiros',async()=>{
    const env=database()
    for(const [board,alias,n,extra] of [['bowling','Piloto',11,2],['flight',' ',10000,3],['flight','Piloto',-1,5],['puzzle','Piloto',1,400],['bowling','Piloto',2,1],['constructor','Piloto',10,1]]){
        assert.equal((await submit(env,board,'a',alias,n,extra)).status,400)
    }
})
test('La base comprueba el recibo incluso para las versiones anteriores del tablero',()=>{
    const {db}=database()
    const write=db.prepare('INSERT INTO best_scores VALUES(?,?,?,?,?,?,?,?)')
    assert.throws(()=>write.run('bowling','fixture','Piloto',10,1,-10,1,Date.now()),/unverified finish/)
    assert.equal(db.prepare('SELECT COUNT(*) AS total FROM best_scores').get().total,0)
})
test('Turnstile debe confirmar el dominio, la acción y la partida antes de aceptar la marca',async(t)=>{
    const env=Object.assign(database(),{TURNSTILE_SECRET:'test-only-private',TURNSTILE_SITE_KEY:'test-only-public'})
    const ticket=await start(env,'bowling','a')
    const receipt={success:true,hostname:'rouraroble.github.io',action:'hangar_score',cdata:ticket}
    let verified={...receipt}
    t.mock.method(globalThis,'fetch',async(url,options)=>{
        assert.equal(url,'https://challenges.cloudflare.com/turnstile/v0/siteverify')
        assert.equal(options.body.get('secret'),env.TURNSTILE_SECRET)
        return Response.json(verified)
    })
    env.db.exec('UPDATE score_limits SET hits=16')
    const round={ticket,token:'a'.repeat(64),alias:'Piloto',points:10,extra:1,challenge:'unit-test-response'}
    for(const difference of [{success:false},{hostname:'example.org'},{action:'other'},{cdata:'other'}]){
        verified={...receipt,...difference}
        assert.equal((await post(env,'bowling',round)).status,428)
    }
    verified=receipt
    assert.equal((await post(env,'bowling',round)).status,200)
})
