const cards = [
    null,
    {
        city: 'Londres', imprint: 'London • England', theme: 'london', title: 'Birthday post',
        subtitle: 'First-class wishes for Ayushi', inside: 'Ayushi, pon otra taza.',
        art: 'Una paloma con corona de papel lleva un sobre sobre un buzón rojo de Londres.',
        message: [
            'En Londres hay una paloma que se toma muy en serio el correo de cumpleaños. Se ha puesto su mejor corona, ha cruzado el Támesis y ha entregado tu sobre. Por la esquina falta un mordisco. Dice que pensaba que era una galleta.',
            'Por tu cumple te guardamos un asiento arriba del autobús, al lado de la ventanilla. Ojalá este año nos dé muchas tardes de té que se enfría porque nadie quiere irse.'
        ],
        farewell: 'Feliz cumpleaños de toda tu pandilla. La galleta entera es para ti.', paper: '#e9eff1', ink: '#273e4a'
    },
    {
        city: 'Bilbao', imprint: 'Bilbao • Euskal Herria', theme: 'bilbao', title: 'A little birthday bouquet',
        subtitle: 'Picked especially for Ayushi', inside: 'Para ti, de parte de Puppy.',
        art: 'Puppy, el terrier de flores, luce un lazo rojo delante del Guggenheim de Bilbao.',
        message: [
            'Íbamos a mandarte un ramo. En Bilbao nos pareció un poco pequeño, así que elegimos un perro entero de flores. Ahí llegó el problema. ¿Dónde se compra un jarrón para un terrier de doce metros?',
            'Al final Puppy se queda junto al museo y nosotros ponemos los pintxos. Que este año tengas una mesa en la que siempre se pueda arrimar otra silla, sobre todo si apareces tú.'
        ],
        farewell: 'Zorionak, Ayushi. Un abrazo de tu cuadrilla.', paper: '#edf1db', ink: '#2d513d'
    },
    {
        city: 'Agra, India', imprint: 'Agra • India', theme: 'agra', title: 'Make a wish',
        subtitle: 'A little light for your birthday', inside: 'Ayushi, pide un deseo.',
        art: 'Una vela de cumpleaños viaja en un barquito de papel ante el Taj Mahal y su reflejo.',
        message: [
            'Hemos puesto una vela en un barquito frente al Taj Mahal. En el agua se ven dos llamas. Hemos consultado el reglamento de los cumpleaños y, como nadie encuentra el reglamento, te corresponden dos deseos.',
            'Guarda uno en secreto. Con el otro te deseamos tiempo para ese viaje del que hablas con los ojos encendidos, y alguien al lado que se acuerde de hacerte una foto cuando llegues.'
        ],
        farewell: 'Que los dos deseos encuentren su camino. Tus amigos.', paper: '#fff0cf', ink: '#68422f'
    },
    {
        city: 'Nueva York', imprint: 'New York • USA', theme: 'newyork', title: 'A slice of happiness',
        subtitle: 'Extra cheese for the birthday girl', inside: 'Ayushi, esta porción es tuya.',
        art: 'Un ratoncito de fiesta lleva una porción de pizza con una vela frente a Manhattan.',
        message: [
            'A medianoche, un ratoncito de Manhattan ha salido de la pizzería con una porción enorme y una vela encendida. Tres taxis han tocado el claxon. Él ha saludado como si fuera su desfile. Técnicamente, era el tuyo.',
            'Que siempre encuentres un sitio abierto, una buena historia de vuelta a casa y amigos dispuestos a cruzar media ciudad para cantar fatal alrededor de una pizza.'
        ],
        farewell: 'Happy birthday, Ayushi. Nosotros traemos las servilletas.', paper: '#25394c', ink: '#ffe3a2'
    },
    {
        city: 'Tenerife', imprint: 'Tenerife • Islas Canarias', theme: 'tenerife', title: 'Many happy landings',
        subtitle: 'A birthday song from the Canaries', inside: '¡Feliz cumpleaños, comandante!',
        art: 'Un canario con gorrito sostiene un banderín ante el Teide, los pinos y el Atlántico.',
        message: [
            'Un canario con gorrito se ha ofrecido a cantar el cumpleaños feliz desde el Teide. Ha ensayado tanto que hasta el eco se sabe tu nombre. Si oyes un «¡Ayushi!» de más, ese último es la montaña.',
            'Te deseamos un año con mar a la vista, aterrizajes suaves y sobremesas de esas en las que se hace de noche sin darse cuenta. Aquí termina el vuelo. La silla junto a la tarta lleva tu nombre.'
        ],
        farewell: 'De toda tu tripulación de amigos. Sopla cuando quieras.', paper: '#d6ece3', ink: '#234c49'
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
