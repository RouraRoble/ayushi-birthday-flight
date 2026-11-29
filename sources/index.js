import './threejs-override.js'
import { Game } from './Game/Game.js'
import consoleLog from './data/consoleLog.js'
import { birthdayCardCities, openBirthdayCard } from './Game/BirthdayCards.js'
import { DestinationAlbum } from './Game/DestinationAlbum.js'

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
    const copy = document.getElementById('mail-copy')
    const actions = document.getElementById('mail-actions')
    const album = new DestinationAlbum()
    function action(label,select){
        const button = document.createElement('button')
        button.textContent=label;button.onclick=select;return button
    }
    function arrive(index){
        const city=birthdayCardCities[index],next=(index+1)%birthdayCardCities.length
        album.arrive(index)
        document.getElementById('mail-tag').textContent=city.toUpperCase()+' · UA 2911'
        copy.textContent=index===0?'En este navegador puedes hacer el viaje en postales. Sales de Barcelona. La primera carta te espera en Londres.':'Has aterrizado en '+city+'. Toca tu destino para abrir la carta.'
        actions.replaceChildren()
        if(index>0)actions.append(action('✉ '+city,()=>{openBirthdayCard(index);album.markRead(index)}))
        actions.append(action('Volar a '+birthdayCardCities[next],()=>arrive(next)),action('Reintentar el vuelo 3D',()=>location.reload()))
    }
    arrive(0)
})
