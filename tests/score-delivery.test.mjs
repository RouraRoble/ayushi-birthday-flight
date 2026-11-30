import assert from 'node:assert/strict'
import {test} from 'node:test'
import {setTimeout as delay} from 'node:timers/promises'

test('Una partida caducada deja paso a la siguiente sin borrar el récord del dispositivo',async t=>{
    const values=new Map()
    const store={
        getItem:key=>values.get(key)??null,
        setItem:(key,value)=>values.set(key,value),
        removeItem:key=>values.delete(key)
    }
    const tab=Object.assign(new EventTarget(),{localStorage:store})
    globalThis.window=tab
    globalThis.location=new URL('http://localhost/')
    globalThis.document={querySelector:()=>({open:true})}
    t.after(()=>{delete globalThis.window;delete globalThis.location;delete globalThis.document})
    const {finishScore}=await import('../sources/Game/Scoreboard.js')
    const {browserStorage}=await import('../sources/Game/BrowserStorage.js')
    const key=name=>'ayushi-score-v1-'+name
    const submitted=[]
    t.mock.method(globalThis,'fetch',async (_url,{body})=>{
        const payload=JSON.parse(body)
        submitted.push(payload.ticket)
        assert.equal(Object.hasOwn(payload,'alternate'),false)
        return payload.ticket==='anterior'?Response.json({error:'Partida caducada'},{status:409}):Response.json({saved:true})
    })
    store.setItem(key('alias'),JSON.stringify('Prueba'))
    await finishScore('flight',42000,15,Promise.resolve('anterior'))
    await finishScore('flight',46000,18,Promise.resolve('siguiente'))
    assert.equal(JSON.parse(store.getItem(key('pending-flight'))).alternate.ticket,'siguiente')
    tab.dispatchEvent(new Event('online'))
    await delay(0)
    assert.deepEqual(submitted,['anterior','siguiente'])
    assert.equal(JSON.parse(store.getItem(key('pending-flight'))),null)
    assert.equal(JSON.parse(store.getItem(key('best-flight'))).points,42000)
    tab.dispatchEvent(new Event('online'))
    await delay(0)
    assert.equal(submitted.length,2)

    // Browsers with a full store can still read old records but refuse writes.
    store.setItem('camara','antes')
    t.mock.method(store,'setItem',()=>{throw new Error('Cuota llena')})
    browserStorage.setItem('camara','ahora')
    assert.equal(browserStorage.getItem('camara'),'ahora')
    t.mock.method(store,'removeItem',()=>{throw new Error('Almacenamiento bloqueado')})
    browserStorage.removeItem('camara')
    assert.equal(browserStorage.getItem('camara'),null)
})
