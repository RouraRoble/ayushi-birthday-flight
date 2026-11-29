import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DestinationAlbum } from '../sources/Game/DestinationAlbum.js'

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
