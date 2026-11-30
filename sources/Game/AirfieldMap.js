export const facilities = [
    ['La cinta de maletas','Ordenar las maletas','Puzle'],
    ['Escuela de vuelo','Tres en raya','Tres en raya'],
    ['Sala de embarque','Calcular la salida','Calculadora'],
    ['Hoguera','Avisos de megafonía','Megafonía'],
    ['Bolera','Lanzar la bola','Bolos'],
    ['Plaza de las estatuas','Google · Buscar la puerta','Iconos'],
    ['Letras de Ayushi','Tocar','25 años'],
    ['Mosaico de estrellas','Mirar entre bastidores','Mosaico'],
    ['Horno de galletas','Sacar una galleta','Horno'],
    ['Laboratorio','Ensayar el confeti','Laboratorio'],
    ['Máquina del tiempo','Adelantar el cielo','Tiempo'],
    ['Gramola','Tocar la gramola','Gramola']
]

// Separate the touch targets while keeping a fine leader anchored to each actual building.
export function placePins(mapEl, overlay, pen, pins) {
    const width = mapEl.clientWidth || 300
    const target = Math.min(42,Math.floor(width/7))
    const inset = target/2+1
    const placed = []
    overlay.replaceChildren()
    for (const pin of pins) {
        const x=pin.x*width, y=pin.y*width
        const bound = n => Math.min(width-inset,Math.max(inset,n))
        let px=bound(x), py=bound(y)
        search: for(let ring=0;ring<=width*1.42;ring+=3) {
            const steps=Math.max(1,Math.ceil(ring*1.3))
            for(let j=0;j<steps;j++) {
                const a=2*Math.PI*j/steps
                const sx=bound(x+ring*Math.cos(a)), sy=bound(y+ring*Math.sin(a))
                if(placed.every(p=>Math.abs(p.x-sx)>=target || Math.abs(p.y-sy)>=target)) {
                    px=sx;py=sy;break search
                }
            }
        }
        placed.push({x:px,y:py})
        const ratio=pen.canvas.width/width
        pen.strokeStyle=pin.poi?'#f3c677':'#fff0e0';pen.lineWidth=2;pen.beginPath()
        pen.moveTo(x*ratio,y*ratio);pen.lineTo(px*ratio,py*ratio);pen.stroke()
        pen.beginPath();pen.arc(x*ratio,y*ratio,2.2,0,Math.PI*2);pen.fillStyle=pen.strokeStyle;pen.fill()
        const b=document.createElement('button')
        b.type='button';b.title=pin.name;b.setAttribute('aria-label',pin.name);b.textContent=pin.label;b.onclick=pin.go
        b.disabled=!!pin.disabled;b.classList.toggle('poi-pin',!!pin.poi)
        b.style.cssText='left:'+px/width*100+'%;top:'+py/width*100+'%;width:'+target+'px;height:'+target+'px'
        overlay.append(b)
    }
}
