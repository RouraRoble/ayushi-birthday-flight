const boards = {
    flight:  { valid: (n, extra) => n >= 1000 && n <= 86400000 && extra >= 0 && extra <= 36, keys: (n, extra) => [n, -extra] },
    puzzle:  { valid: (n, extra) => n >= 10 && n <= 100000 && extra >= 1 && extra <= 604800000, keys: (n, extra) => [n, extra] },
    bowling: { valid: (n, extra) => n >= 0 && n <= 10 && (extra === 2 || (extra === 1 && n === 10)), keys: (n, extra) => [-n, extra] }
}
const saveBest = `
    INSERT INTO best_scores (board,player,alias,points,extra,first_key,second_key,achieved)
    VALUES (?,?,?,?,?,?,?,?)
    ON CONFLICT (board,player) DO UPDATE SET alias=excluded.alias, points=excluded.points,
        extra=excluded.extra, first_key=excluded.first_key, second_key=excluded.second_key, achieved=excluded.achieved
    WHERE (excluded.first_key,excluded.second_key) < (best_scores.first_key,best_scores.second_key)`

export default {
    async fetch(request, env) {
        const url = new URL(request.url)
        if (url.pathname !== '/api/scores') return env.ASSETS.fetch(request)
        const origin = request.headers.get('Origin')
        const headers = { 'Cache-Control': 'no-store', 'Vary': 'Origin', 'Content-Type': 'application/json; charset=utf-8' }
        const reply = (value, status = 200) => new Response(JSON.stringify(value), {status, headers})
        if (origin && origin !== url.origin && origin !== 'https://rouraroble.github.io') return reply({error:'Origen no admitido'},403)
        if (origin) headers['Access-Control-Allow-Origin'] = origin
        if (request.method === 'OPTIONS') {
            headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS'
            headers['Access-Control-Allow-Headers'] = 'Content-Type'
            return new Response(null, {status:204, headers})
        }
        const board = url.searchParams.get('board')
        if (!Object.hasOwn(boards, board)) return reply({error:'Prueba desconocida'},400)
        try {
            if (request.method === 'POST') {
                if (!request.headers.get('Content-Type')?.startsWith('application/json')) return reply({error:'Se necesita JSON'},415)
                if (Number(request.headers.get('Content-Length')) > 1024) return reply({error:'Envío demasiado largo'},413)
                const raw = await request.text()
                if (raw.length > 1024) return reply({error:'Envío demasiado largo'},413)
                let score
                try { score = JSON.parse(raw) } catch { return reply({error:'Partida incompleta'},400) }
                const {token,alias,points,extra} = score || {}
                if (!/^[0-9a-f]{64}$/.test(token) || typeof alias !== 'string' || !alias.trim() || alias.length > 24 ||
                    /[\p{Cc}\p{Cf}]/u.test(alias) || !Number.isSafeInteger(points) || !Number.isSafeInteger(extra) || !boards[board].valid(points,extra))
                    return reply({error:'Comprueba el nombre y la puntuación'},400)
                const hash = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))
                const player = Array.from(new Uint8Array(hash), v => v.toString(16).padStart(2,'0')).join('')
                await env.SCORES.prepare(saveBest).bind(board,player,alias.trim(),points,extra,...boards[board].keys(points,extra),Date.now()).run()
            } else if (request.method !== 'GET') return reply({error:'Método no admitido'},405)
            const {results} = await env.SCORES.prepare('SELECT alias,points,extra FROM best_scores WHERE board=? ORDER BY first_key,second_key,achieved,player LIMIT 25').bind(board).all()
            return reply({rows:results})
        } catch { return reply({error:'El marcador no está disponible'},503) }
    }
}
