import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DestinationAlbum, postcardAt } from '../sources/Game/DestinationAlbum.js'

test('La carta se descubre al pilotar sobre la pista o el monumento y sigue al alcance al girar',()=>{
    const stops=Array.from({length:6},(_,i)=>({
        threshold:{x:i*50,z:0},landmarkPosition:{x:i*50+12,z:8}
    }))
    assert.equal(postcardAt(stops,{x:0,z:0}),null)
    for(let i=1;i<stops.length;i++){
        const {threshold,landmarkPosition}=stops[i]
        assert.equal(postcardAt(stops,threshold),i)
        assert.equal(postcardAt(stops,{...landmarkPosition,y:8}),i)
        assert.equal(postcardAt(stops,{x:threshold.x+6,z:4}),i)
        const leaving={x:threshold.x-11,z:0}
        assert.equal(postcardAt(stops,leaving,i),i)
        assert.equal(postcardAt(stops,leaving),null)
        assert.equal(postcardAt(stops,{x:threshold.x-15,z:0},i),null)
    }
})

test('Barcelona nunca entrega una carta y las cinco escalas se desbloquean al llegar',()=>{
    const data=new Map()
    const storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
    const album=new DestinationAlbum(storage)
    for(const i of [0,1,4])album.markRead(i)
    album.arrive(0)
    assert.equal(album.visited.size,0);assert.equal(album.read.size,0)
    for(let i=1;i<=5;i++){album.arrive(i);album.markRead(i)}
    assert.deepEqual([...new DestinationAlbum(storage).read],[1,2,3,4,5])
})

test('El álbum antiguo conserva las escalas leídas y descarta el sobre inicial',()=>{
    const album=new DestinationAlbum({getItem:k=>k.endsWith('leidas')?'[0,1,3,8]':'[]'})
    assert.deepEqual([...album.visited],[1,3])
    assert.deepEqual([...album.read],[1,3])
})

test('Dos pestañas pueden descubrir y leer cartas distintas sin perder ninguna al volver',()=>{
    const data=new Map()
    const storage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)}
    const first=new DestinationAlbum(storage),second=new DestinationAlbum(storage)
    first.arrive(1);first.markRead(1)
    second.arrive(2);second.markRead(2)
    const reopened=new DestinationAlbum(storage)
    assert.deepEqual([...reopened.read].sort(),[1,2])
    assert.deepEqual([...reopened.visited].sort(),[1,2])
    first.refresh()
    assert.ok(first.read.has(2))
})
