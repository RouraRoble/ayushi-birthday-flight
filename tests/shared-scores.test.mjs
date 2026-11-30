import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {test} from 'node:test'
import scores from '../scripts/cloudflare/worker.js'

function database() {
    const db=new DatabaseSync(':memory:')
    db.exec(readFileSync(new URL('../scripts/cloudflare/schema.sql',import.meta.url),'utf8'))
    return {SCORES:{prepare(sql){
        const statement=db.prepare(sql)
        return {bind(...args){return {run:()=>statement.run(...args),all:()=>({results:statement.all(...args)})}}}
    }}}
}
const address='https://el-hangar-de-ayushi.pages.dev/api/scores?board='
function submit(env,board,id,alias,points,extra) {
    return scores.fetch(new Request(address+board,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({token:id.repeat(64),alias,points,extra})}),env)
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
        await submit(env,board,'c','Ventana',50000,12)
        await submit(env,board,'d','Mochila',50000,18)
        await submit(env,board,'e','Torre',53000,24)
        const {rows}=await (await scores.fetch(new Request(address+board),env)).json()
        assert.deepEqual(rows.map(r=>r.alias),board==='flight'?['Mochila','Ventana','Torre']:['Ventana','Mochila','Torre'])
    }
})
test('La API valida la modalidad, el nombre, la marca y el número de tiros',async()=>{
    const env=database()
    for(const [board,alias,n,extra] of [['bowling','Piloto',11,2],['flight',' ',10000,3],['flight','Piloto',-1,5],['puzzle','Piloto',1,400],['bowling','Piloto',2,1],['constructor','Piloto',10,1]]){
        assert.equal((await submit(env,board,'a',alias,n,extra)).status,400)
    }
})
