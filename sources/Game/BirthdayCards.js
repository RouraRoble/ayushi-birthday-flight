const cards = [
    null,
    {
        city: 'Londres', imprint: 'London • England', theme: 'london', title: 'Many happy returns',
        subtitle: 'Tea and birthday cake for Ayushi', inside: 'Ayushi, el último trozo es tuyo.',
        art: 'Una paloma con corona de papel lleva un sobre sobre un buzón rojo de Londres.',
        message: [
            'Hoy, si te ofrecen el último trozo de tarta, ten la amabilidad de decir que sí. Puedes añadir «solo un poquito» y dejar que quien lleva el cuchillo interprete esas palabras con cierta generosidad.',
            'Para este año te deseamos una pequeña cortesía de vuelta. Que alguien te guarde el asiento de la ventanilla con la misma naturalidad con la que tú le cederías el tuyo.'
        ],
        farewell: 'Feliz cumpleaños. El té corre de nuestra cuenta.', paper: '#e9eff1', ink: '#273e4a'
    },
    {
        city: 'Bilbao', imprint: 'Bilbao • Euskal Herria', theme: 'bilbao', title: 'Three cheers for you',
        subtitle: 'A birthday bouquet for Ayushi', inside: 'Por ti, compañera de viaje.',
        art: 'Puppy, el terrier de flores, luce un lazo rojo delante del Guggenheim de Bilbao.',
        message: [
            'Hay personas con las que un retraso de dos horas acaba siendo una tarde estupenda. El avión sigue sin salir, el café sigue siendo malísimo y tú te alegras de estar justo en esa silla.',
            'Ayushi, para nosotros tú eres una de esas personas. Queríamos decírtelo por escrito, porque cuando cantamos todos a la vez se nos entiende bastante peor.'
        ],
        farewell: 'Zorionak. Un abrazo de toda tu cuadrilla.', paper: '#edf1db', ink: '#2d513d'
    },
    {
        city: 'Agra, India', imprint: 'Agra • India', theme: 'agra', title: 'Make a wish',
        subtitle: 'For the year ahead', inside: 'Pide el grande, Yushi.',
        art: 'Una vela de cumpleaños viaja en un barquito de papel ante el Taj Mahal y su reflejo.',
        message: [
            'Tennyson escribió que aún estamos a tiempo de buscar un mundo nuevo. Me gusta ese «aún». Cabe en él un océano entero, y también esa calle por la que nunca has girado al volver a casa.',
            'Cuando soples la vela, pide lo que de verdad te haga ilusión. Puede ser un deseo poco sensato. Para decisiones prudentes ya está el seguro de viaje.'
        ],
        farewell: 'Que se cumpla, Ayushi. Y que nos lo cuentes.', paper: '#fff0cf', ink: '#68422f'
    },
    {
        city: 'Nueva York', imprint: 'New York • USA', theme: 'newyork', title: 'Take a bow',
        subtitle: 'A birthday round of applause', inside: 'El escenario es tuyo, Ayushi.',
        art: 'Un ratoncito de fiesta lleva una porción de pizza con una vela frente a Manhattan.',
        message: [
            'Shakespeare decía que el mundo entero es un escenario. Hoy tienes el papel principal. Nosotros hacemos de público y hemos colocado estratégicamente a tus amigos más escandalosos en la primera fila.',
            'Este año, si te apetece probar algo en lo que todavía eres principiante, acuérdate de esa fila. Ya estamos aplaudiendo y aún no se ha levantado el telón.'
        ],
        farewell: 'Happy birthday. ¡Otra, otra!', paper: '#25394c', ink: '#ffe3a2'
    },
    {
        city: 'Tenerife', imprint: 'Tenerife • Islas Canarias', theme: 'tenerife', title: 'Many happy landings',
        subtitle: 'From your friends on the ground', inside: 'Escríbenos cuando llegues.',
        art: 'Un canario con gorrito sostiene un banderín ante el Teide, los pinos y el Atlántico.',
        message: [
            'Vayas adonde vayas, Yushi, ojalá encuentres una puerta por la que te dé curiosidad entrar y alguien a quien llamar para decir «no te vas a creer dónde estoy». Para lo segundo, ya tienes nuestro número.',
            'Si llamas a las tres de la mañana, empieza por «estoy bien». Somos gente de espíritu aventurero, pero en pijama nos asustamos con facilidad.'
        ],
        farewell: 'Feliz cumpleaños, Ayushi. A la vuelta te guardamos sitio.', paper: '#d6ece3', ink: '#234c49'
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

export function setCardPreview(button, index) {
    const card = cards[index]
    button.classList.add('postcard-button')
    button.setAttribute('aria-label', 'Clic aquí para leer la carta de ' + card.city)
    button.setAttribute('aria-haspopup', 'dialog')
    const miniature = element('span', 'postcard-mini')
    miniature.setAttribute('aria-hidden', 'true')
    miniature.style.setProperty('--card-paper', card.paper)
    miniature.style.setProperty('--card-ink', card.ink)
    const art = element('img', 'postcard-image')
    art.src = picture(card)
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
    image.src = picture(card)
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
    sheet.classList.add('inside')
    sheet.append(...inside)
    scroll.append(sheet)
    const footer = element('footer', 'letter-actions')
    const turn = element('button', 'letter-turn', 'Ver portada')
    turn.type = 'button'
    turn.onclick = () => {
        const showingInside = sheet.classList.toggle('inside')
        sheet.replaceChildren(...(showingInside ? inside : cover))
        turn.textContent = showingInside ? 'Ver portada' : 'Leer carta'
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
    greeting.focus({preventScroll:true})
    onRead?.()
}
