import {action, arcadeDialog, el} from './ArcadeDialog.js'

const titles = {flight:'Contrarreloj', bowling:'Bolos', puzzle:'Maletas'}
const key = name => 'ayushi-score-v1-' + name
const fallback = new Map()
function get(name, defaultValue) {
    try {
        const raw=localStorage.getItem(key(name))
        return raw===null ? fallback.get(name) ?? defaultValue : JSON.parse(raw)
    }
    catch { return fallback.get(name) ?? defaultValue }
}
function put(name, value) {
    fallback.set(name, value)
    try { localStorage.setItem(key(name), JSON.stringify(value)) } catch {}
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
async function request(board, options = {}) {
    const res = await fetch(endpoint(board), {...options, cache:'no-store', signal:AbortSignal.timeout(10000)})
    if (!res.ok) throw new Error(String(res.status))
    const result = await res.json()
    if (!Array.isArray(result.rows)) throw new Error('Marcador pendiente')
    return result.rows
}
async function flush(board) {
    if (sending.has(board)) return sending.get(board)
    const task = (async () => {
        const alias = get('alias','')
        let pending
        while (alias && (pending = get('pending-' + board, null))) {
            await request(board, {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({...pending, alias, token:token()})})
            if (get('pending-' + board, null)?.id === pending.id) put('pending-' + board, null)
        }
    })()
    sending.set(board, task)
    try { return await task } finally { sending.delete(board) }
}
function retryPending() {
    if (get('alias','')) for (const board of Object.keys(titles)) {
        if (get('pending-' + board, null)) flush(board).catch(() => {})
    }
}
window.addEventListener('online',retryPending)
window.addEventListener('pageshow',retryPending)

export function finishScore(board, points, extra) {
    const score = {points, extra, id:Array.from(crypto.getRandomValues(new Uint32Array(3))).join('-')}
    if (better(board, score, get('pending-' + board,null))) put('pending-' + board,score)
    if (better(board, score, get('best-' + board,null))) put('best-' + board,score)
    openScores(board,score)
}
export function openScores(initial = 'flight', latest = null) {
    if (document.querySelector('.shared-scores[open]')) return
    const {dialog,body} = arcadeDialog('Tablón de récords')
    dialog.classList.add('shared-scores')
    let generation = 0
    async function show(board) {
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
        const pending = get('pending-' + board,null)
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
            if (alias && pending) await flush(board)
            const rows = await request(board)
            if (!dialog.open || version !== generation) return
            status.textContent = alias && pending ? 'Récord guardado para ' + alias + '.' : rows.length ? 'Mejores marcas' : 'El tablón espera su primera marca.'
            for (const [i,row] of rows.entries()) {
                const entry = el('li')
                entry.append(el('span',String(i + 1)),el('strong',row.alias),el('span',describe(board,row)))
                table.append(entry)
            }
        } catch {
            if (!dialog.open || version !== generation) return
            status.textContent = pending ? 'Tu partida está en este dispositivo. Se enviará cuando haya conexión y tenga nombre.' : 'No se ha podido consultar el tablón.'
            body.append(action('Reintentar', () => show(board)))
        }
    }
    show(initial)
}
