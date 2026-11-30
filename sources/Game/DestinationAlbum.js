// Each city includes the runway, the landmark, and the short walk between them.
// Altitude and pilot choice do not affect whether the aircraft has reached the city.
export function postcardAt(stops, position, previous = null) {
    let closest = null, best = 9 * 9
    for (let index = 1; index < stops.length; index++) {
        const {threshold, landmarkPosition} = stops[index]
        const dx = landmarkPosition.x - threshold.x, dz = landmarkPosition.z - threshold.z
        const x = position.x - threshold.x, z = position.z - threshold.z
        const along = Math.min(1, Math.max(0, (x*dx + z*dz) / (dx*dx + dz*dz || 1)))
        const distance = (x - along*dx)**2 + (z - along*dz)**2
        if (index === previous && distance <= 13 * 13) return index
        if (distance <= best) { closest = index; best = distance }
    }
    return closest
}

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
