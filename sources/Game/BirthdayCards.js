const cards = [
    null,
    {
        city: 'Londres', imprint: 'London • England', theme: 'london', title: 'One more stop',
        subtitle: 'Birthday post for Ayushi', inside: 'Ayushi, se nos pasa la parada.',
        art: 'Una paloma con corona de papel lleva un sobre sobre un buzón rojo de Londres.',
        message: [
            'Sube al piso de arriba del autobús. Te hemos guardado el asiento de delante, el que tiene todo Londres por parabrisas. Tú cuéntanos algo por el camino. Si pasa nuestra parada a mitad de la historia, que pase.',
            'Ahí fuera hay un reloj enorme para quien necesite saber la hora. Nosotros queremos saber qué pasó después.'
        ],
        farewell: 'Feliz cumpleaños, Ayushi. A la vuelta invitamos nosotros.', paper: '#e9eff1', ink: '#273e4a'
    },
    {
        city: 'Bilbao', imprint: 'Bilbao • Euskal Herria', theme: 'bilbao', title: 'Still a good dog',
        subtitle: 'A birthday bouquet with paws', inside: 'Una duda botánica, Ayushi.',
        art: 'Puppy, el terrier de flores, luce un lazo rojo delante del Guggenheim de Bilbao.',
        message: [
            'Si a Puppy le cambian todas las flores, ¿sigue siendo el mismo perro? Llevamos un rato discutiéndolo delante del Guggenheim. Una niña que pasaba le ha mandado un beso y le ha dicho «hasta mañana, Puppy». Asunto resuelto.',
            'Por cierto, si a los ochenta te da por tocar la batería, avisa. Nos sentaremos en primera fila. Igual llevamos tapones, pero en primera fila.'
        ],
        farewell: 'Zorionak, de tu cuadrilla y de un perro que hoy lleva geranios.', paper: '#edf1db', ink: '#2d513d'
    },
    {
        city: 'Agra, India', imprint: 'Agra • India', theme: 'agra', title: 'A wish afloat',
        subtitle: 'One small candle, just for you', inside: 'Antes de que soples, Ayushi.',
        art: 'Una vela de cumpleaños viaja en un barquito de papel ante el Taj Mahal y su reflejo.',
        message: [
            'Nos ha salido un barco de papel un poco torcido. Flota, que era lo importante. Con su vela encendida acaba de pasar por delante del reflejo del Taj Mahal. Durante un instante, todo un palacio ha temblado por culpa de una hojita de papel.',
            'Cuando cierres los ojos para soplar, te veremos desde el otro lado de la mesa. Y, sin embargo, ni el más cotilla de tus amigos sabrá adónde acabas de ir.'
        ],
        farewell: 'Pide tu deseo. Nosotros sujetamos el barco.', paper: '#fff0cf', ink: '#68422f'
    },
    {
        city: 'Nueva York', imprint: 'New York • USA', theme: 'newyork', title: 'Save me a slice',
        subtitle: 'A birthday special from Brooklyn', inside: 'Ayushi, ¿para cuántos pedimos?',
        art: 'Un ratoncito de fiesta lleva una porción de pizza con una vela frente a Manhattan.',
        message: [
            'En una pizzería de Brooklyn nos han preguntado para cuántos era la mesa. «Cuatro, de momento». Me gustan esas dos últimas palabras. Cabe la amiga que pierde el metro, el amigo que trae a otro amigo y, si nos apretamos, hasta los abrigos.',
            'Tu porción es la de la vela. Le hemos pedido al ratón del gorrito que te la acerque. Viendo el tamaño del mordisco, la propina se la ha cobrado él.'
        ],
        farewell: 'Happy birthday, Ayushi. Aquí te hacemos sitio.', paper: '#25394c', ink: '#ffe3a2'
    },
    {
        city: 'Tenerife', imprint: 'Tenerife • Islas Canarias', theme: 'tenerife', title: 'Many happy landings',
        subtitle: 'With a song from Tenerife', inside: 'Yushi, ya se ve tu avión.',
        art: 'Un canario con gorrito sostiene un banderín ante el Teide, los pinos y el Atlántico.',
        message: [
            'Desde tu ventanilla, al pie del Teide, nuestra casa debe de parecer un terrón de azúcar. Y mira todo lo que cabe dentro. Una tarta, seis sillas prestadas y alguien que lleva media hora detrás de la cortina esperando darte un susto.',
            'Cuando apagues el motor, escucha. El canario da la primera nota. Los demás hemos ensayado el «Cumpleaños feliz» por separado. Se va a notar.'
        ],
        farewell: '¡Feliz cumpleaños, Ayushi! De todos los que desafinamos por ti.', paper: '#d6ece3', ink: '#234c49'
    }
]

export const birthdayCardCities = cards.map(card => card?.city ?? 'Barcelona')
const picture = card => './birthday/cards/' + card.theme + '.webp'

function element(tag, className, text) {
    const node = document.createElement(tag)
    node.className = className
    if (text) node.textContent = text
    return node
}

export function drawCardPages(index) {
    const card = cards[index]
    const pages = Array.from({length: 2}, () => {
        const canvas = document.createElement('canvas')
        canvas.width = 512
        canvas.height = 720
        return canvas
    })
    const [front, note] = pages.map(canvas => canvas.getContext('2d'))
    front.fillStyle = card.paper
    front.fillRect(0, 0, 512, 720)
    front.fillStyle = card.ink
    front.textAlign = 'center'
    front.font = '20px Georgia'
    front.fillText(card.imprint, 256, 62)
    front.font = 'italic 46px Georgia'
    front.fillText(card.title, 256, 527, 452)
    front.font = '23px Georgia'
    front.fillText(card.subtitle, 256, 581, 446)
    const image = new Image()
    image.src = picture(card)
    const coverReady = image.decode().then(() => front.drawImage(image, 16, 105, 480, 320)).catch(() => {})
    note.fillStyle = '#fff9ee'
    note.fillRect(0, 0, 512, 720)
    note.fillStyle = '#47504d'
    note.font = 'italic 30px Georgia'
    note.fillText(card.inside, 34, 72, 444)
    let y = 129
    function paragraph(text) {
        let line = ''
        for (const word of text.split(' ')) {
            const next = line ? line + ' ' + word : word
            if (line && note.measureText(next).width > 444) {
                note.fillText(line, 34, y)
                y += 25
                line = word
            } else line = next
        }
        note.fillText(line, 34, y)
        y += 40
    }
    note.font = '20px Georgia'
    card.message.forEach(paragraph)
    note.font = 'italic 20px Georgia'
    paragraph(card.farewell)
    return {pages, coverReady}
}

export function openBirthdayCard(index, onRead) {
    const card = cards[index]
    if (!card || document.querySelector('.flight-letter[open]')) return
    const opener = document.activeElement
    const dialog = element('dialog', 'flight-letter ' + card.theme)
    dialog.setAttribute('aria-label', 'Carta de ' + card.city + ' para Ayushi')
    dialog.style.setProperty('--card-paper', card.paper)
    dialog.style.setProperty('--card-ink', card.ink)
    const close = element('button', 'letter-close', '×')
    close.type = 'button'
    close.setAttribute('aria-label', 'Cerrar carta')
    close.onclick = () => dialog.close()

    const scroll = element('div', 'letter-pages')
    const sheet = element('article', 'letter-sheet')
    const illustration = element('img', 'letter-illustration')
    illustration.src = picture(card)
    illustration.alt = card.art
    illustration.width = 900
    illustration.height = 600
    const title = element('h2', 'letter-title', card.title)
    const greeting = element('h2', 'letter-title', card.inside)
    title.lang = 'en'
    title.tabIndex = greeting.tabIndex = -1
    const subtitle = element('p', 'letter-subtitle', card.subtitle)
    subtitle.lang = 'en'
    const cover = [illustration, title, subtitle, element('p', 'letter-imprint', card.imprint)]
    const inside = [
        element('p', 'letter-origin', card.city), greeting,
        ...card.message.map(text => element('p', 'letter-message', text)),
        element('p', 'letter-signature', card.farewell)
    ]
    sheet.append(...cover)
    scroll.append(sheet)
    const footer = element('footer', 'letter-actions')
    const turn = element('button', 'letter-turn', 'Leer carta')
    turn.type = 'button'
    let read = false
    turn.onclick = () => {
        const showingInside = sheet.classList.toggle('inside')
        sheet.replaceChildren(...(showingInside ? inside : cover))
        turn.textContent = showingInside ? 'Ver portada' : 'Leer carta'
        if (showingInside && !read) { read = true; onRead?.() }
        scroll.scrollTop = 0
        ;(showingInside ? greeting : title).focus({preventScroll:true})
    }
    footer.append(turn)
    dialog.append(close, scroll, footer)
    document.body.append(dialog)
    let pressedOutside = false
    const outside = e => {
        const r = dialog.getBoundingClientRect()
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
    }
    dialog.addEventListener('pointerdown', e => { pressedOutside = e.target === dialog && outside(e) })
    dialog.addEventListener('click', e => { if (pressedOutside && e.target === dialog && outside(e)) dialog.close() })
    dialog.addEventListener('close', () => {
        dialog.remove()
        if (opener?.isConnected && !opener.hidden) opener.focus({preventScroll:true})
    }, {once:true})
    dialog.showModal()
    title.focus({preventScroll:true})
}
