import {el,action,arcadeDialog} from './ArcadeDialog.js'
import {beginScore,finishScore} from './Scoreboard.js'
import {carousels} from '../data/carousels.js'

export const gameNames = {puzzle:'La cinta de maletas', noughts:'Tres en raya con la torre', sums:'La calculadora de embarque', bulletin:'Avisos de megafonía'}
// All six boards are exactly ten legal moves from the ordered carousel.
const lines = ['012','345','678','036','147','258','048','246']
const winner = board => lines.some(line => board[line[0]] && board[line[0]] === board[line[1]] && board[line[1]] === board[line[2]])
const pad = n => String(n).padStart(2,'0')
const sample = items => items[Math.floor(Math.random()*items.length)]
const localTime = minutes => pad(Math.floor(minutes/60)%24) + ':' + pad(minutes%60)
const announcements = [
    'Objetos perdidos conserva un bumerán. Cada vez que se devuelve, vuelve.',
    'Se ruega al dueño de una maleta negra que sea un poquito más específico.',
    'El pasajero que buscaba su puerta de embarque ya la ha encontrado. Le agradeceríamos que la volviera a poner en las bisagras.',
    'La torre confirma cielo despejado. La persona encargada de dibujar las nubes se ha dejado la tiza en casa.'
]

export function openGame(id) {
    const {body} = arcadeDialog(gameNames[id])
    const info = el('p'), board = el('div'), feedback = el('p',null,'game-feedback'), controls = el('div',null,'game-actions')
    feedback.setAttribute('role','status')
    body.append(info,board,feedback,controls)
    if (id === 'puzzle') {
        info.textContent = 'Toca una maleta junto al hueco. Ordénalas del 1 al 8 y deja el hueco abajo a la derecha.'
        board.className = 'tile-board carousel-board'
        let layout, moves, start, initial, round, path
        function draw(focusTile) {
            const empty = layout.indexOf('0')
            board.replaceChildren(...layout.map((value,i) => {
                if (value === '0') return el('span',null,'empty-tile')
                const tile = action(value, () => {
                    if (!start) start = performance.now()
                    ;[layout[i],layout[empty]] = [layout[empty],layout[i]]
                    moves++
                    if(path.length<4096)path+=value
                    draw(value)
                    if (layout.join('') === '123456780') {
                        for (const button of board.querySelectorAll('button')) button.disabled = true
                        feedback.textContent = '¡Ocho maletas en su sitio! ' + moves + ' movimientos.'
                        finishScore('puzzle',moves,Math.max(1,Math.round(performance.now()-start)),round,{layout:initial,path})
                    }
                })
                const adjacent = Math.abs(i%3-empty%3) + Math.abs(Math.floor(i/3)-Math.floor(empty/3)) === 1
                tile.disabled = !adjacent
                tile.dataset.tile = value
                tile.setAttribute('aria-label','Mover maleta ' + value)
                return tile
            }))
            feedback.textContent = 'Movimientos · ' + moves
            if (focusTile && !matchMedia('(pointer: coarse)').matches) board.querySelector('[data-tile="'+focusTile+'"]')?.focus()
        }
        const startGame = fresh => {
            if (fresh) initial = sample(carousels.filter(v => v !== initial))
            layout = initial.split(''); moves = 0; start = 0; path=''; round=beginScore('puzzle');draw()
        }
        controls.append(action('Empezar de nuevo',() => startGame(false)),action('Otra combinación',() => startGame(true)))
        startGame(true)
    } else if (id === 'noughts') {
        info.textContent = 'Tú juegas con ×. Junta tres en horizontal, vertical o diagonal antes que la torre.'
        board.className = 'tile-board noughts-board'
        const cells = Array(9).fill('')
        let done = false
        function draw() {
            board.replaceChildren(...cells.map((value,i) => {
                const tile = action(value || '·',() => {
                    cells[i] = '×'
                    check('Has ganado. ¡Pista libre!')
                    if (!done) {
                        const options = cells.map((c,j) => c ? -1 : j).filter(j => j >= 0)
                        const wouldWin = (j,mark) => { const copy = [...cells]; copy[j]=mark;return winner(copy) }
                        const next = options.find(j => wouldWin(j,'○')) ?? options.find(j => wouldWin(j,'×')) ?? sample(options)
                        cells[next] = '○'
                        check('La torre ha hecho tres en raya.')
                    }
                    draw()
                })
                tile.setAttribute('aria-label','Casilla ' + (i+1) + (value ? ', '+value : ', libre'))
                tile.disabled = done || !!value
                tile.dataset.mark = value
                return tile
            }))
        }
        function check(victory) {
            done = winner(cells) || cells.every(Boolean)
            feedback.textContent = winner(cells) ? victory : done ? 'Empate. La pista se comparte.' : 'Te toca.'
        }
        const reset = () => {cells.fill('');done=false;feedback.textContent='Tú empiezas.';draw()}
        controls.append(action('Otra partida',reset));reset()
    } else if (id === 'sums') {
        info.textContent = 'El reloj de la puerta se ha parado. Calcula la hora de salida en tres escalas.'
        const prompt = el('p',null,'gate-problem'), form = el('form',null,'score-form')
        const input = el('input'), label = el('label','Hora de salida (HHMM)')
        input.id='departure-answer';label.htmlFor=input.id;input.inputMode='numeric';input.maxLength=5;input.placeholder='0000';input.autocomplete='off'
        const submit=el('button','Comprobar hora')
        form.append(label,input,submit);board.append(prompt,form)
        let round, answer
        function ask() {
            const from = (round === 2 ? 23 : Math.floor(Math.random()*23))*60 + sample([5,15,25,35,45,55])
            const delay = sample([20,35,50,65])
            answer=localTime(from+delay)
            prompt.textContent='Escala '+round+'/3 · '+localTime(from)+' + '+delay+' min'
            input.value=''
        }
        form.onsubmit = e => {
            e.preventDefault()
            if (input.value.trim().replace(':','').padStart(4,'0') !== answer.replace(':','')) {
                feedback.textContent='Ese vuelo aún no sale a esa hora. Prueba otra vez.';return
            }
            if (round===3) {form.hidden=true;feedback.textContent='Las tres salidas en hora. ¡Embarque abierto!';return}
            round++;ask();feedback.textContent='Hora confirmada.';input.focus()
        }
        const reset=()=>{round=1;form.hidden=false;feedback.textContent='';ask()}
        controls.append(action('Nuevo turno',reset));reset()
    } else {
        info.textContent='Última llamada desde la terminal de Barcelona.'
        let index=Math.floor(Math.random()*announcements.length)
        const next=()=>{feedback.textContent=announcements[index++%announcements.length]}
        controls.append(action('Escuchar otro aviso',next));next()
    }
}
