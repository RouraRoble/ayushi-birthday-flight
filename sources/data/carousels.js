// Every starting layout has a shortest solution of ten moves.
export const carousels = ['582103476','152468730','410752863','150436728','235184760','012763548']

export function solvedCarousel(layout,path,count) {
    if(!carousels.includes(layout) || typeof path!=='string' || path.length!==count || path.length>4096)return false
    const tiles=[...layout]
    let empty=tiles.indexOf('0')
    for(const value of path){
        const from=tiles.indexOf(value)
        if(from<0 || Math.abs(from%3-empty%3)+Math.abs(Math.floor(from/3)-Math.floor(empty/3))!==1)return false
        tiles[empty]=value;tiles[from]='0';empty=from
    }
    return tiles.join('')==='123456780'
}
