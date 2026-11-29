export class DestinationAlbum {
    constructor(storage) {
        if(storage===undefined){try{storage=globalThis.localStorage}catch{}}
        this.storage=storage
        this.read=this.load('ayushi-hangar-cartas-leidas')
        this.visited=new Set([...this.load('ayushi-hangar-escalas'),...this.read])
    }
    load(key) {
        try {
            const list=JSON.parse(this.storage.getItem(key))
            return new Set(Array.isArray(list)?list.filter(i=>Number.isInteger(i)&&i>0&&i<=5):[])
        } catch {return new Set()}
    }
    add(set,key,index) {
        if(!Number.isInteger(index)||index<1||index>5||set.has(index))return
        set.add(index)
        try {this.storage.setItem(key,JSON.stringify([...set]))} catch {}
    }
    arrive(index) {
        this.add(this.visited,'ayushi-hangar-escalas',index)
    }
    markRead(index) {
        if(this.visited.has(index))this.add(this.read,'ayushi-hangar-cartas-leidas',index)
    }
}
