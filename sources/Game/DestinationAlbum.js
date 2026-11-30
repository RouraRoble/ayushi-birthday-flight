import {browserStorage} from './BrowserStorage.js'

const stopsKey='ayushi-hangar-escalas'
const lettersKey='ayushi-hangar-cartas-leidas'
const isDestination=index=>Number.isInteger(index)&&index>=1&&index<=5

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
    constructor(storage=browserStorage) {
        this.storage=storage
        this.read=new Set()
        this.visited=new Set()
        this.refresh()
    }
    refresh() {
        for(const index of this.load(lettersKey)){this.read.add(index);this.visited.add(index)}
        for(const index of this.load(stopsKey))this.visited.add(index)
    }
    load(key) {
        const saved=new Set()
        try {
            const list=JSON.parse(this.storage.getItem(key))
            if(Array.isArray(list))for(const index of list)if(isDestination(index))saved.add(index)
        } catch {}
        try {
            for(let index=1;index<=5;index++)if(this.storage.getItem(key+'.'+index)==='1')saved.add(index)
        } catch {}
        return saved
    }
    add(set,key,index) {
        if(!isDestination(index)||set.has(index))return
        set.add(index)
        try {
            // Independent flags survive simultaneous additions. The list also serves older clients.
            this.storage.setItem(key+'.'+index,'1')
            for(const saved of this.load(key))set.add(saved)
            this.storage.setItem(key,JSON.stringify([...set]))
        } catch {}
    }
    arrive(index) {
        this.add(this.visited,stopsKey,index)
    }
    markRead(index) {
        if(this.visited.has(index))this.add(this.read,lettersKey,index)
    }
}
