import './threejs-override.js'
import { Game } from './Game/Game.js'
import consoleLog from './data/consoleLog.js'
import { birthdayCardCities, openBirthdayCard } from './Game/BirthdayCards.js'

if(import.meta.env.VITE_LOG)
    console.log(
        ...consoleLog
    )

const game = new Game()
if(import.meta.env.VITE_GAME_PUBLIC) window.game = game
game.ready.catch(error => {
    console.warn('Hangar 3D', error)
    document.getElementById('gate-message').hidden = true
    document.getElementById('accessible-start').hidden = true
    const panel = document.getElementById('mail-panel')
    panel.hidden = false
    document.getElementById('mail-tag').textContent = 'TERMINAL DE BARCELONA · UA 2911'
    document.getElementById('mail-title').textContent = '¡Feliz cumpleaños, Ayushi!'
    document.getElementById('mail-copy').textContent = 'La pista 3D no se ha podido abrir. Tus cartas están aquí. Toca una ciudad para leer la suya.'
    const actions = document.getElementById('mail-actions')
    for(const [index, city] of birthdayCardCities.entries()){
        const button = document.createElement('button')
        button.textContent = city
        button.onclick = () => openBirthdayCard(index)
        actions.append(button)
    }
    const retry = document.createElement('button')
    retry.textContent = 'Reintentar el vuelo 3D'
    retry.onclick = () => location.reload()
    actions.append(retry)
})
