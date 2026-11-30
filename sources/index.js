import './threejs-override.js'
import { Game } from './Game/Game.js'
import consoleLog from './data/consoleLog.js'
import { birthdayCardCities, openBirthdayCard, setCardPreview } from './Game/BirthdayCards.js'
import { DestinationAlbum } from './Game/DestinationAlbum.js'
import { openGame, gameNames } from './Game/TerminalGames.js'
import { openScores } from './Game/Scoreboard.js'

if(import.meta.env.VITE_LOG)
    console.log(
        ...consoleLog
    )

const game = new Game()
if(import.meta.env.VITE_GAME_PUBLIC) window.game = game
game.ready.catch(error => {
    console.warn('Hangar 3D', error)
    const renderer=game.rendering?.renderer
    if(renderer?.hasInitialized())renderer.setAnimationLoop(null)
    document.getElementById('gate-message').hidden = true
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
    const map=document.getElementById('mail-album')
    const mapButton=document.getElementById('mailbox')
    mapButton.hidden=false
    mapButton.onclick=()=>{
        album.refresh()
        document.getElementById('sector-map').hidden=true
        map.querySelector('details').hidden=false
        document.getElementById('place-items').replaceChildren(...Object.entries(gameNames).map(([id,name])=>action(name,()=>{map.close();openGame(id)})),action('Tablón de récords',()=>{map.close();openScores()}))
        document.getElementById('atlas-note').textContent='Elige una escala del viaje en postales.'
        document.getElementById('album-items').replaceChildren(...birthdayCardCities.map((city,i)=>
            action(city,()=>{map.close();arrive(i)})))
        document.getElementById('atlas-phrase').textContent='Cartas leídas · '+album.read.size+' de 5'
        if(!map.open)map.showModal()
    }
    document.getElementById('album-close').onclick=()=>map.close()
    function arrive(index){
        const city=birthdayCardCities[index],next=(index+1)%birthdayCardCities.length
        album.arrive(index)
        document.getElementById('mail-tag').textContent=city.toUpperCase()+' · UA 2911'
        copy.textContent=index===0?'En este navegador puedes hacer el viaje en postales. Sales de Barcelona. La primera carta te espera en Londres.':'Has aterrizado en '+city+'. Tu carta está aquí.'
        actions.replaceChildren()
        if(index>0){
            const preview=action('',()=>openBirthdayCard(index,()=>album.markRead(index)))
            setCardPreview(preview,index)
            actions.append(preview)
        }
        actions.append(action('Volar a '+birthdayCardCities[next],()=>arrive(next)),action('Reintentar el vuelo 3D',()=>location.reload()))
    }
    arrive(0)
})
