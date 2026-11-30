const session=new Map()
export const browserStorage={
    getItem(key){
        if(session.has(key))return session.get(key)
        try{return window.localStorage.getItem(key)}
        catch{return null}
    },
    setItem(key,value){
        try{window.localStorage.setItem(key,value);session.delete(key)}
        catch{session.set(key,String(value))}
    },
    removeItem(key){
        try{window.localStorage.removeItem(key);session.delete(key)}
        catch{session.set(key,null)}
    }
}
