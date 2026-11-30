import {action, arcadeDialog, el} from './ArcadeDialog.js'
import {browserStorage} from './BrowserStorage.js'

const titles = {flight:'Contrarreloj', bowling:'Bolos', puzzle:'Maletas'}
const key = name => 'ayushi-score-v1-' + name
function get(name, defaultValue) {
    try {return JSON.parse(browserStorage.getItem(key(name))) ?? defaultValue}
    catch {return defaultValue}
}
function put(name, value) {
    browserStorage.setItem(key(name),JSON.stringify(value))
}
function token() {
    let value = get('token', '')
    if (!value) {
        value = Array.from(crypto.getRandomValues(new Uint8Array(32)), n => n.toString(16).padStart(2,'0')).join('')
        put('token',value)
    }
    return value
}
const home = location.hostname === 'rouraroble.github.io' ? 'https://el-hangar-de-ayushi.pages.dev' : location.origin
const endpoint = board => home + '/api/scores?board=' + board
const time = ms => (ms / 1000).toLocaleString('es-ES', {maximumFractionDigits:2, minimumFractionDigits:2}) + ' s'
function describe(board, {points, extra}) {
    if (board === 'bowling') return points + '/10 · ' + (extra === 1 ? 'pleno' : '2 tiros')
    if (board === 'puzzle') return points + ' mov. · ' + time(extra)
    return time(points) + ' · ' + extra + ' ★'
}
export function better(board, a, b) {
    if (!b) return true
    if (a.points !== b.points) return board === 'bowling' ? a.points > b.points : a.points < b.points
    return board === 'flight' ? a.extra > b.extra : a.extra < b.extra
}
const sending = new Map()
const timers=new Map()
async function request(board, options = {}) {
    const res = await fetch(endpoint(board), {...options, cache:'no-store', signal:AbortSignal.timeout(10000)})
    const result = await res.json()
    if (!res.ok) throw Object.assign(new Error(result.error || 'Marcador pendiente'),{status:res.status,sitekey:result.sitekey,retry:Number(res.headers.get('Retry-After'))})
    return result
}
function post(board,data) {
    return request(board,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
}
export function beginScore(board) {
    return post(board,{action:'start',token:token()}).then(data=>data.ticket).catch(()=>null)
}
async function flush(board,challenge) {
    if (sending.has(board)) return sending.get(board)
    const task = (async () => {
        const alias = get('alias','')
        const slot = 'pending-' + board
        let pending
        while (alias && (pending = get(slot, null))) {
            if(!pending.ticket){put(slot,null);continue}
            const {alternate,...score}=pending
            try {
                await post(board,{...score,alias,token:token(),challenge:challenge?.ticket===score.ticket?challenge.answer:undefined})
            } catch(error) {
                error.ticket=score.ticket
                if(error.status!==400&&error.status!==409)throw error
                // A rejected ticket retires even during a background retry. Keep a newer
                // eligible round if the former best expired while the device was offline.
                const current=get(slot,null)
                if(current?.id===score.id)put(slot,current.alternate??null)
                if(!get(slot,null))throw error
                challenge=undefined
                continue
            }
            challenge=undefined
            if (get(slot,null)?.id===score.id)put(slot,null)
        }
    })()
    sending.set(board, task)
    try{
        await task
        clearTimeout(timers.get(board));timers.delete(board)
    }catch(error){
        if((!error.status || error.status===429 || error.status>=500) && navigator.onLine && !timers.has(board)){
            const ms=Math.min(601000,Math.max(60000,(error.retry||0)*1000+1000))
            timers.set(board,setTimeout(()=>{timers.delete(board);retryPending()},ms))
        }
        throw error
    }finally{sending.delete(board)}
}
function retryPending() {
    if (get('alias','')) for (const board of Object.keys(titles)) {
        if (get('pending-' + board, null)) flush(board).catch(() => {})
    }
}
window.addEventListener('online',retryPending)
window.addEventListener('pageshow',retryPending)

export async function finishScore(board, points, extra, round, proof={}) {
    const ticket=await round
    const score = {points,extra,ticket,...proof,id:Array.from(crypto.getRandomValues(new Uint32Array(3))).join('-')}
    const pending=get('pending-'+board,null)
    if (ticket) {
        if(!pending?.ticket)put('pending-'+board,score)
        else {
            const {alternate,...previous}=pending
            const [best,backup]=better(board,score,previous)?[score,previous]:[previous,score]
            put('pending-'+board,{...best,alternate:backup})
        }
    }
    if (better(board, score, get('best-' + board,null))) put('best-' + board,score)
    openScores(board,score)
}
export function openScores(initial = 'flight', latest = null) {
    if (document.querySelector('.shared-scores[open]')) return
    const {dialog,body} = arcadeDialog('Tablón de récords')
    dialog.classList.add('shared-scores')
    let generation = 0
    let challengeWidget=null
    const releaseWidget=()=>{if(challengeWidget!==null){window.turnstile?.remove(challengeWidget);challengeWidget=null}}
    dialog.addEventListener('close',releaseWidget,{once:true})
    async function show(board,challenge) {
        releaseWidget()
        const version = ++generation
        const tabs = el('nav',null,'score-tabs')
        tabs.setAttribute('aria-label','Clasificaciones')
        for (const [id,label] of Object.entries(titles)) {
            const tab = action(label, () => show(id))
            tab.setAttribute('aria-pressed',String(id === board))
            tabs.append(tab)
        }
        body.replaceChildren(tabs)
        if (latest && board === initial) body.append(el('p','Tu partida · ' + describe(board,latest),'your-score'))
        const best=get('best-'+board,null)
        if(best)body.append(el('p','Tu récord · '+describe(board,best),'your-score'))
        let pending = get('pending-' + board,null)
        if(pending && !pending.ticket){put('pending-'+board,null);pending=null}
        const alias = get('alias','')
        if (pending && !alias) {
            const form = el('form',null,'score-form'), label = el('label','¿Con qué nombre juegas?')
            const field = el('input')
            field.id = 'score-alias'; field.required = true; field.maxLength = 24; field.autocomplete = 'nickname'
            label.htmlFor = field.id
            const submit = el('button','Guardar récord')
            form.append(label, field, submit, el('small','Tu nombre y tu marca se verán en el tablón compartido.'))
            form.onsubmit = e => {
                e.preventDefault()
                const name = field.value.trim()
                if (!name || /[\p{Cc}\p{Cf}]/u.test(name)) {field.setCustomValidity('Escribe un nombre visible.'); field.reportValidity();return}
                put('alias',name)
                retryPending()
                show(board)
            }
            field.oninput = () => field.setCustomValidity('')
            body.append(form)
        }
        const status = el('p', pending && alias ? 'Guardando tu marca…' : 'Consultando el tablón…','score-status')
        status.setAttribute('role','status')
        const table = el('ol',null,'score-table')
        body.append(status,table)
        try {
            if (alias && pending) await flush(board,challenge)
            const {rows} = await request(board)
            if(!Array.isArray(rows))throw new Error('Marcador pendiente')
            if (!dialog.open || version !== generation) return
            status.textContent = alias && pending ? 'Récord guardado para ' + alias + '.' : rows.length ? 'Mejores marcas' : 'El tablón espera su primera marca.'
            if(latest && board===initial && !latest.ticket)status.textContent='Récord en este dispositivo. Inicia la próxima partida con conexión para entrar en el tablón.'
            for (const [i,row] of rows.entries()) {
                const entry = el('li')
                entry.append(el('span',String(i + 1)),el('strong',row.alias),el('span',describe(board,row)))
                table.append(entry)
            }
        } catch(error) {
            if (!dialog.open || version !== generation) return
            if(error.status===428 && error.sitekey && pending) {
                status.textContent='Confirma que eres una persona para publicar la marca.'
                const mount=el('div');body.append(mount)
                try{
                    await turnstileReady()
                    if(!dialog.open || version!==generation)return
                    challengeWidget=window.turnstile.render(mount,{sitekey:error.sitekey,action:'hangar_score',cData:error.ticket,
                        callback:answer=>show(board,{ticket:error.ticket,answer}),'error-callback':()=>{status.textContent='Verificación pendiente. Puedes reintentarla.';return true}})
                }catch{status.textContent='No se ha podido cargar la verificación.'}
            }else if(error.status===409 || error.status===400) {
                status.textContent='La marca queda en este dispositivo. Juega otra partida para entrar en el tablón.'
            }else if(error.status===429)status.textContent='Hay muchas partidas seguidas. Tu marca está guardada aquí. Vuelve a intentarlo en unos minutos.'
            else
            status.textContent = pending ? 'Tu partida está en este dispositivo. Se enviará cuando haya conexión y tenga nombre.' : 'No se ha podido consultar el tablón.'
            body.append(action('Reintentar', () => show(board)))
        }
    }
    show(initial)
}
let turnstileLoad
function turnstileReady(){
    if(window.turnstile)return Promise.resolve()
    if(!turnstileLoad)turnstileLoad=new Promise((resolve,reject)=>{
        const script=el('script')
        script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
        script.async=true
        script.onload=()=>window.turnstile.ready(resolve)
        script.onerror=()=>{script.remove();turnstileLoad=null;reject(new Error('Verificación pendiente'))}
        document.head.append(script)
    })
    return turnstileLoad
}
