const cards = [
    null,
    {
        city: 'Londres', imprint: 'London • England', theme: 'london', title: 'A patch of sunlight',
        subtitle: 'For Ayushi, on Westminster Bridge', inside: 'Un minuto en el puente.',
        art: 'Una paloma con corona de papel lleva un sobre sobre un buzón rojo de Londres.',
        message: [
            'Ayushi, acaba de salir el sol en Westminster. La luz que te da en la cara salió de la superficie del Sol hace unos ocho minutos. Mientras tú decidías si sacar el paraguas, ese rayo ya venía de camino.',
            'Si alguna vez cruzamos ese puente y el Támesis se pone de plata, recuérdame que me pare a mirarlo contigo. Ya sé que viene nuestro autobús. El siguiente también tiene piso de arriba.'
        ],
        farewell: 'Te guardo el asiento de delante.', source:['La luz en viaje · NASA','https://www.grc.nasa.gov/WWW/k-12/Numbers/Math/Mathematical_Thinking/seeing_the_earth_moon.htm'], paper: '#e9eff1', ink: '#273e4a'
    },
    {
        city: 'Bilbao', imprint: 'Bilbao • Euskal Herria', theme: 'bilbao', title: 'Under your wing',
        subtitle: 'A note from the window seat', inside: 'Una servilleta para la comandante.',
        art: 'Puppy, el terrier de flores, luce un lazo rojo delante del Guggenheim de Bilbao.',
        message: [
            'En la próxima servilleta del aeropuerto, dibuja un ala y escribe debajo L = ½ ρ V² S Cₗ. Fíjate en ese dos pequeñito. Si doblas la velocidad del aire respecto al ala y mantienes lo demás igual, la sustentación se multiplica por cuatro.',
            'Me hace ilusión imaginarte explicándoselo a alguien en la puerta de embarque. Una persona mira un avión y ve el número de su vuelo. Se sienta a tu lado y acaba dibujando alas. Ojalá te toque a menudo alguien que también tenga una buena historia que contarte.'
        ],
        farewell: 'P. D. Guarda la servilleta. Los buenos viajes dejan dibujos.', source:['La ecuación de sustentación · NASA','https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/lift-equation/'], paper: '#edf1db', ink: '#2d513d'
    },
    {
        city: 'Agra, India', imprint: 'Agra • India', theme: 'agra', title: 'In your own time',
        subtitle: 'Postmarked on Earth', inside: 'Hora de Venus.',
        art: 'Una vela de cumpleaños viaja en un barquito de papel ante el Taj Mahal y su reflejo.',
        message: [
            'Venus da la vuelta al Sol en unos 225 días terrestres. Girar una sola vez sobre su propio eje le lleva unos 243. Imagínate estrenar calendario y que aún te queden dieciocho días para terminar de darte la vuelta.',
            'Yushi, he pensado en ti porque eres tan educada que casi te veo pidiéndole perdón al universo por entretenerte. La próxima vez que quieras quedarte un rato más en un sitio que te gusta, quédate. En mi reloj de pulsera siempre se puede poner la hora de Venus.'
        ],
        farewell: 'Escribe cuando te dé la vuelta.', source:['El giro de Venus · NASA','https://science.nasa.gov/venus/venus-facts/'], paper: '#fff0cf', ink: '#68422f'
    },
    {
        city: 'Nueva York', imprint: 'New York • USA', theme: 'newyork', title: 'The long way round',
        subtitle: 'An Atlantic crossing for Ayushi', inside: 'Un hilo sobre el Atlántico.',
        art: 'Un ratoncito de fiesta lleva una porción de pizza con una vela frente a Manhattan.',
        message: [
            'Hazme un favor cuando encuentres un globo terráqueo. Sujeta un hilo en Londres, tira de él hasta Nueva York y mira por dónde pasa. Ese arco hacia el norte, tan aparatoso en el mapa del avión, es el camino más corto sobre una esfera.',
            'La próxima vez que alguien te diga que estás dando un rodeo con tu vida, me ofrezco a sujetarte el otro extremo del hilo. Y si resulta que sí era un rodeo, mejor elige uno con buena librería. Te espero dentro.'
        ],
        farewell: 'Desde el otro lado del charco, tu pandilla.', source:['La ruta del círculo máximo · Smithsonian','https://timeandnavigation.si.edu/multimedia-asset/great-circle-route'], paper: '#25394c', ink: '#ffe3a2'
    },
    {
        city: 'Tenerife', imprint: 'Tenerife • Islas Canarias', theme: 'tenerife', title: 'Another sunrise',
        subtitle: 'A note from the ground crew', inside: 'Quince amaneceres de margen.',
        art: 'Un canario con gorrito sostiene un banderín ante el Teide, los pinos y el Atlántico.',
        message: [
            'Desde la Estación Espacial Internacional se pueden ver unos dieciséis amaneceres en veinticuatro horas. Si un astronauta se pierde el primero porque está preparando el café, en unos noventa minutos tiene otra oportunidad.',
            'Aquí abajo solo nos toca uno al día. El de Tenerife me gustaría verlo contigo, Yushi. Tú eliges el sitio, yo pongo el despertador y llevo café para dos. Y si nos quedamos dormidos, te propongo un pacto muy terrestre. Nos quedamos un día más.'
        ],
        farewell: 'Un abrazo desde tierra. Nos vemos en la próxima ventanilla.', source:['Amaneceres desde la estación · NASA','https://science.nasa.gov/earth/earth-observatory/space-station-sails-across-the-sun-146906/'], paper: '#d6ece3', ink: '#234c49'
    }
]

export const birthdayCardCities = cards.map(card => card?.city ?? 'Barcelona')
const picture = card => './birthday/cards/' + card.theme + '.webp'
const thumbnail = card => './birthday/cards/' + card.theme + '-mini.webp'
let nextCover = null
export function prepareCard(index) {
    const card=cards[index]
    if(!card || nextCover?.getAttribute('src')===picture(card))return
    nextCover=new Image()
    nextCover.decoding='async'
    nextCover.fetchPriority='low'
    nextCover.src=picture(card)
}

function element(tag, className, text) {
    const node = document.createElement(tag)
    node.className = className
    if (text) node.textContent = text
    return node
}

export function setCardPreview(button, index) {
    const card = cards[index]
    button.classList.add('postcard-button')
    button.setAttribute('aria-label', 'Clic aquí para ver la portada de ' + card.city)
    button.setAttribute('aria-haspopup', 'dialog')
    const miniature = element('span', 'postcard-mini')
    miniature.setAttribute('aria-hidden', 'true')
    miniature.style.setProperty('--card-paper', card.paper)
    miniature.style.setProperty('--card-ink', card.ink)
    const art = element('img', 'postcard-image')
    art.src = thumbnail(card)
    art.alt = ''
    art.draggable = false
    const title = element('span', 'postcard-title', card.title)
    title.lang = 'en'
    miniature.append(art, title)
    button.replaceChildren(miniature, element('span', 'postcard-prompt', 'Clic aquí'))
}

export function drawCardCover(index) {
    const card = cards[index]
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 720
    const front = canvas.getContext('2d')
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
    image.src = thumbnail(card)
    const coverReady = image.decode().then(() => front.drawImage(image, 16, 105, 480, 320)).catch(() => {})
    return {canvas, coverReady}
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
    illustration.style.backgroundImage='url("'+thumbnail(card)+'")'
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
    const reference=element('a','letter-source',card.source[0])
    reference.href=card.source[1]
    reference.target='_blank'
    reference.rel='noopener noreferrer'
    inside.push(reference)
    sheet.append(...cover)
    scroll.append(sheet)
    const footer = element('footer', 'letter-actions')
    const turn = element('button', 'letter-turn', 'Leer carta')
    turn.type = 'button'
    turn.onclick = () => {
        const showingInside = sheet.classList.toggle('inside')
        sheet.replaceChildren(...(showingInside ? inside : cover))
        turn.textContent = showingInside ? 'Ver portada' : 'Leer carta'
        scroll.scrollTop = 0
        ;(showingInside ? greeting : title).focus({preventScroll:true})
        if(showingInside)onRead?.()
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
