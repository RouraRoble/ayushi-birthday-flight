const session=new Map()
export const browserStorage={
    getItem(key){
        try{return window.localStorage.getItem(key)??session.get(key)??null}
        catch{return session.get(key)??null}
    },
    setItem(key,value){
        try{window.localStorage.setItem(key,value);session.delete(key)}
        catch{session.set(key,String(value))}
    },
    removeItem(key){
        session.delete(key)
        try{window.localStorage.removeItem(key)}catch{}
    }
}
