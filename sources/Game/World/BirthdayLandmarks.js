import * as THREE from 'three/webgpu'
import { drawCardCover } from '../BirthdayCards.js'
import { attribute, texture, uniform } from 'three/tsl'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { MeshDefaultMaterial } from '../Materials/MeshDefaultMaterial.js'
import gsap from 'gsap'

const tau = Math.PI * 2
const up = new THREE.Vector3(0, 1, 0)
const destinations = [
    ['BCN', 'Barcelona', 'EL PRAT'],
    ['LHR', 'Londres', 'INGLATERRA'],
    ['BIO', 'Bilbao', 'BIZKAIA'],
    ['AGR', 'Agra', 'INDIA'],
    ['NYC', 'Nueva York', 'ESTADOS UNIDOS'],
    ['TFS', 'Tenerife', 'ISLAS CANARIAS'],
]

// The miniatures are scenery: bake each city's pieces into one opaque draw, including shadows.
class Miniature
{
    constructor()
    {
        this.parts = []
        this.movable = []
        this.frame = new THREE.Matrix4()
    }

    at(x, y, z, angle, draw)
    {
        const previous = this.frame
        this.frame = previous.clone().multiply(new THREE.Matrix4().makeRotationY(angle).setPosition(x, y, z))
        draw()
        this.frame = previous
    }

    add(geometry, shade, x = 0, y = 0, z = 0, scale = [1, 1, 1], rotation = [0, 0, 0])
    {
        const local = new THREE.Matrix4().compose(
            new THREE.Vector3(x, y, z),
            new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),
            new THREE.Vector3(...scale)
        )
        geometry.applyMatrix4(this.frame.clone().multiply(local))
        const piece = geometry.index ? geometry.toNonIndexed() : geometry
        if(piece !== geometry) geometry.dispose()
        piece.deleteAttribute('uv')
        if(!piece.hasAttribute('normal')) piece.computeVertexNormals()
        const rgb = new THREE.Color(shade)
        const colors = new Float32Array(piece.getAttribute('position').count * 3)
        for(let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i)
        piece.setAttribute('color', new THREE.BufferAttribute(colors, 3))
        this.parts.push(piece)
    }

    box(x, y, z, width, height, depth, shade)
    {
        this.add(new THREE.BoxGeometry(width, height, depth), shade, x, y, z)
    }

    bevel(x, y, z, width, height, depth, radius, shade)
    {
        this.add(new RoundedBoxGeometry(width, height, depth, 1, radius), shade, x, y, z)
    }

    cylinder(x, base, z, bottom, top, height, shade, sides = 14)
    {
        this.add(new THREE.CylinderGeometry(top, bottom, height, sides), shade, x, base + height / 2, z)
    }

    oval(x, y, z, rx, ry, rz, shade, rotation = [0, 0, 0])
    {
        const shape = Math.max(rx,ry,rz)<.09 ? new THREE.IcosahedronGeometry(1) : new THREE.SphereGeometry(1,12,8)
        this.add(shape, shade, x, y, z, [rx, ry, rz], rotation)
    }

    stem(start, end, bottom, top, shade, sides = 8)
    {
        const a = new THREE.Vector3(...start), b = new THREE.Vector3(...end)
        const direction = b.clone().sub(a)
        const shape = new THREE.CylinderGeometry(top, bottom, direction.length(), sides)
        shape.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, direction.normalize()))
        const mid = a.lerp(b, 0.5)
        this.add(shape, shade, mid.x, mid.y, mid.z)
    }

    surface(points, triangles, shade)
    {
        const geometry = new THREE.BufferGeometry()
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3))
        geometry.setIndex(triangles)
        geometry.computeVertexNormals()
        this.add(geometry, shade)
    }

    lathe(x, y, z, profile, shade, segments = 16)
    {
        this.add(new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), segments), shade, x, y, z)
    }

    moving(name,pivot,draw)
    {
        const stationary=this.parts
        this.parts=[]
        draw()
        const geometry=this.finish()
        geometry.translate(-pivot[0],-pivot[1],-pivot[2])
        this.movable.push({name,pivot,geometry})
        this.parts=stationary
    }
    finish()
    {
        const geometry = mergeGeometries(this.parts, false)
        for(const part of this.parts) part.dispose()
        geometry.computeBoundingSphere()
        return geometry
    }
}

const cream = '#fff0c9', glass = '#438393', dark = '#35475a'
const gold = '#ecb654', chalk = '#efdbc3', limestone = '#cfaa86'

function wheel(m, x, z, radius, width)
{
    m.stem([x, radius, z - width / 2], [x, radius, z + width / 2], radius, radius, '#343842', 14)
    const outer = z + Math.sign(z) * (width / 2 + 0.008)
    m.stem([x, radius, outer], [x, radius, outer + Math.sign(z) * 0.015], radius * 0.5, radius * 0.5, '#b7b7a7', 12)
}

function barcelona(m)
{
    m.bevel(0, 0.09, 0, 7.25, 0.18, 5.55, 0.08, '#c4b9a7')
    m.box(-0.9, 0.195, 0.77, 4.65, 0.05, 2.1, '#acaeaa')
    // Corrugated, cantilevered terminal canopy over a continuous blue glass curtain wall.
    m.at(-0.62, 0.2, 0.35, -0.05, () =>
    {
        m.bevel(0, 0.66, 0, 3.76, 1.18, 1.32, 0.09, glass)
        m.box(0, 0.14, 0, 3.86, 0.24, 1.4, '#ddd5c5')
        for(let i = 0; i < 9; i++)
        {
            const x = -1.68 + i * 0.42
            m.box(x, 0.75, 0.665, 0.045, 0.95, 0.05, '#cfdfd7')
            m.box(x + 0.18, 0.83, 0.681, 0.27, 0.48, 0.018, i % 3 === 0 ? '#9ac5bd' : '#6ca7b3')
        }
        m.box(0, 0.62, 0.695, 3.78, 0.05, 0.04, '#dfd4bb')
        for(let i = 0; i < 8; i++)
        {
            const left = -2.04 + i * 0.51, right = left + 0.51
            const roof = z => 1.28 + Math.cos((z + 0.15) * 1.26) * 0.22
            for(const [a, b] of [[-0.97,-0.4],[-0.4,0.24],[0.24,0.74],[0.74,1.01]])
                m.surface([[left,roof(a),a],[left,roof(b),b],[right,roof(b),b],[right,roof(a),a]], [0,1,2,0,2,3], i % 3 === 0 ? '#abd0d2' : '#ede5d4')
            m.stem([left,roof(1.01),1.01],[right,roof(1.01),1.01],0.035,0.035,'#b2cad0')
        }
        for(const x of [-1.71,-0.53,0.65,1.67]) m.cylinder(x, 0.02, 0.94, 0.055, 0.045, 1.25, chalk)
        m.box(-0.57, 0.11, 1.11, 0.97, 0.19, 0.58, '#d7c9b4')
    })
    // El Prat control tower: flared octagonal glass cab, radial mullions and obstruction light.
    m.at(2.35, 0.18, -0.48, 0, () =>
    {
        m.cylinder(0, 0, 0, 0.67, 0.6, 0.19, chalk, 10)
        m.cylinder(0, 0.19, 0, 0.38, 0.27, 2.30, '#d7c6b4', 10)
        for(let y = 0.55; y <= 2.2; y += 0.48) m.box(0, y, 0.31, 0.15, 0.21, 0.05, glass)
        m.cylinder(0, 2.48, 0, 0.42, 0.83, 0.27, '#67889a', 8)
        m.cylinder(0, 2.74, 0, 0.75, 0.84, 0.56, '#72b6c2', 8)
        for(let i = 0; i < 8; i++)
        {
            const a = i * tau / 8
            m.stem([0.75*Math.sin(a),2.74,0.75*Math.cos(a)], [0.84*Math.sin(a),3.30,0.84*Math.cos(a)], 0.037,0.037,dark)
        }
        m.cylinder(0, 3.3, 0, 0.91, 0.72, 0.15, '#f4e9d3', 8)
        m.cylinder(0, 3.45, 0, 0.3, 0.15, 0.14, '#a6bbc0')
        m.cylinder(0, 3.55, 0, 0.032, 0.022, 0.45, dark)
        m.oval(0, 4.03, 0, 0.077, 0.077, 0.077, '#ff755d')
    })
    // Sandstone basilica and the pinched fruit-tipped bell towers on the skyline behind the terminal.
    m.at(-1.60, 0.18, -1.67, 0, () =>
    {
        m.bevel(0, 0.65, 0, 2.45, 1.24, 1.06, 0.15, '#c89568')
        m.cylinder(0, 1.1, -0.10, 0.60, 0.15, 1.63, limestone, 8)
        for(const [i, x] of [-0.95,-0.33,0.33,0.95].entries())
        {
            const tall = i === 1 || i === 2 ? 3.55 : 3.1
            m.lathe(x, 0.52, 0.08, [[0.29,0],[0.29,0.76],[0.20,tall-1.1],[0.12,tall-0.48],[0.068,tall]], '#deb17d', 10)
            for(const slot of [0,1,2])
                m.oval(x, 1.7+slot*0.44, 0.26-slot*0.024, 0.052, 0.14, 0.042, '#856e60')
            m.oval(x, tall+0.56, 0.08, 0.13, 0.16, 0.13, i % 2 ? '#bad397' : '#dfa75d')
            m.stem([x,tall+0.60,0.08],[x,tall+0.87,0.08],0.032,0.028,'#ebd29b')
        }
    })
    for(let i=0;i<4;i++) m.box(-2.22+i*0.68,0.191,1.69,0.36,0.018,0.045,cream)
    m.moving('cart',[1.93,.18,1.14],()=>m.at(1.93,0.18,1.14,-0.3,() =>
    {
        for(const x of [-0.35,0.35]) for(const z of [-0.22,0.22]) wheel(m,x,z,0.13,0.07)
        m.box(0,0.27,0,1.08,0.12,0.50,gold)
        m.bevel(-0.22,0.53,0,0.35,0.40,0.35,0.045,'#c67461')
        m.bevel(0.17,0.49,-0.01,0.35,0.32,0.36,0.045,'#627da0')
    }))
}

function clockFace(m)
{
    m.stem([0,3.60,0.516],[0,3.60,0.56],0.41,0.41,'#87664b',32)
    for(let i=0;i<12;i++)
    {
        const a=i*tau/12
        m.stem([Math.sin(a)*0.28,3.6+Math.cos(a)*0.28,0.59],[Math.sin(a)*0.33,3.6+Math.cos(a)*0.33,0.59],0.014,0.014,dark,4)
    }
    m.stem([0,3.6,0.60],[-0.17,3.70,0.60],0.026,0.022,dark)
    m.stem([0,3.6,0.605],[0.17,3.84,0.605],0.021,0.014,dark)
    m.oval(0,3.60,0.62,0.043,0.043,0.018,gold)
}

function londonBridge(m)
{
    // Cut the three openings into the bridge facade so water and shadows show through the arches.
    const profile = new THREE.Shape()
    profile.moveTo(-2.62,0)
    for(const center of [-1.57,0,1.57])
    {
        profile.lineTo(center-0.61,0)
        profile.quadraticCurveTo(center-0.57,0.58,center,0.61)
        profile.quadraticCurveTo(center+0.57,0.58,center+0.61,0)
    }
    profile.lineTo(2.62,0); profile.lineTo(2.62,0.83); profile.lineTo(-2.62,0.83); profile.closePath()
    m.add(new THREE.ExtrudeGeometry(profile,{depth:0.84,bevelEnabled:false,curveSegments:5}), '#70a49b',0,0,-0.42)
    m.box(0,0.87,0,5.38,0.10,1.00,limestone)
    for(const z of [-0.44,0.44])
    {
        m.box(0,1.13,z,5.35,0.07,0.07,'#5c938c')
        for(let x=-2.55;x<2.68;x+=0.34) m.box(x,1.00,z,0.052,0.25,0.06,'#79a999')
    }
}

function london(m)
{
    m.bevel(0,0.095,0,7.2,0.19,5.65,0.08,'#aeb7a0')
    m.box(0,0.199,-0.25,6.98,0.04,1.8,'#5799a2')
    for(let i=0;i<9;i++) m.box(-3.15+i*0.71,0.224,-0.9+0.09*(i%3),0.31,0.007,0.045,'#9bc4bb')
    m.at(0.72,0.22,-0.24,-0.03,()=>londonBridge(m))
    m.at(-2.35,0.2,0.28,0,() =>
    {
        m.box(0,0.23,0,1.35,0.46,1.30,'#aa825d')
        m.box(0,1.74,0,0.95,2.64,0.95,'#cba775')
        for(const side of [0,Math.PI/2,Math.PI,Math.PI*1.5]) m.at(0,0,0,side,() =>
        {
            for(const x of [-0.32,-0.12,0.12,0.32]) m.box(x,1.74,0.48,0.059,2.28,0.05,'#977452')
        })
        m.box(0,2.98,0,1.09,0.14,1.09,'#e5c28b')
        m.box(0,3.60,0,1.04,1.09,1.04,'#d8b780')
        for(const angle of [0,Math.PI/2,Math.PI,Math.PI*1.5]) m.at(0,0,0,angle,()=>clockFace(m))
        m.box(0,4.18,0,1.23,0.13,1.23,'#e3bd79')
        m.at(0,0,0,Math.PI/4,() =>
        {
            m.cylinder(0,4.24,0,0.80,0.44,0.58,'#4f6061',4)
            m.cylinder(0,4.82,0,0.42,0.40,0.26,'#ad906b',4)
            m.cylinder(0,5.08,0,0.46,0.065,0.79,'#52646a',4)
        })
        m.cylinder(0,5.84,0,0.046,0.012,0.22,gold)
    })
    m.moving('dials',[-2.35,3.8,.28],()=>m.at(-2.35,.2,.28,0,()=>{
        for(const angle of [0,Math.PI/2,Math.PI,Math.PI*1.5])m.at(0,0,0,angle,()=>{
            m.stem([0,3.60,.558],[0,3.60,.583],.36,.36,'#fff2c8',32)
        })
    }))
    // A Routemaster with two passenger decks, a rear entrance, cream waist rail and wheel hubs.
    m.moving('bus',[.74,1.14,-.24],()=>m.at(0.74,1.14,-0.24,-0.03,() =>
    {
        for(const x of [-0.78,0.75]) for(const z of [-0.39,0.39]) wheel(m,x,z,0.226,0.12)
        m.bevel(0,0.61,0,2.32,0.79,0.82,0.12,'#c44843')
        m.bevel(0,1.15,0,2.27,0.70,0.83,0.15,'#cd5048')
        m.box(0,0.94,0,2.22,0.056,0.86,'#f3d89c')
        for(const side of [-1,1])
        {
            for(const y of [0.71,1.22]) for(let i=0;i<5;i++)
                m.bevel(-0.85+i*0.409,y,side*0.414,0.322,0.28,0.04,0.013,glass)
            m.box(-1.00,0.59,side*0.414,0.17,0.54,0.04,dark)
        }
        m.box(1.154,0.72,0,0.03,0.28,0.60,glass)
        m.box(1.122,1.18,0,0.036,0.25,0.58,'#7cabaf')
        for(const z of [-0.27,0.27]) m.oval(1.15,0.49,z,0.035,0.064,0.064,cream)
    }))
    m.at(2.68,0.2,1.32,0,() =>
    {
        m.cylinder(0,0,0,0.36,0.32,0.20,dark)
        m.cylinder(0,0.20,0,0.28,0.28,0.97,'#c64b45')
        m.cylinder(0,1.15,0,0.34,0.32,0.10,'#ae3c3a')
        m.oval(0,1.25,0,0.30,0.13,0.30,'#de6550')
        m.box(0,0.98,0.277,0.27,0.075,0.028,'#3e3541')
        m.box(0,0.68,0.278,0.19,0.22,0.029,cream)
    })
}
function bilbao(m)
{
    m.bevel(0,.09,0,7.6,.18,5.7,.12,'#a7aa97')
    m.box(0,.20,-1.83,7.42,.04,1.67,'#468f9c')
    for(let i=0;i<12;i++) m.box(-3.35+i*.59,.228,-1.83+.24*Math.sin(i),.29,.012,.04,'#9bbfc1')
    // The museum rises from the river in overlapping, twisted titanium sails.
    function sail(x,z,radius,height,angle,shade){
        const rings=[], sides=12, levels=5
        for(let row=0;row<=levels;row++){
            const f=row/levels
            const ring=[]
            for(let j=0;j<=sides;j++){
                const a=angle-1.57+j/sides*3.14+f*.24
                const r=radius*(.78+.42*Math.sin(f*2.85))
                ring.push([x+Math.cos(a)*r-f*.30,.24+f*height*(.84+.16*Math.sin(a*2+.7)),z+Math.sin(a)*r*.70])
            }
            rings.push(ring)
        }
        for(let j=0;j<sides;j++){
            for(let row=0;row<levels;row++){
                const q=[rings[row][j],rings[row][j+1],rings[row+1][j+1],rings[row+1][j]]
                m.surface(q,[0,1,2,0,2,3,0,2,1,0,3,2],shade[(row+j)%shade.length])
            }
            m.stem(rings[levels][j],rings[levels][j+1],.022,.022,'#d5e0da')
        }
        const cap=rings[levels]
        for(let i=0;i<sides;i++)m.surface([[x-.3,.25+height*.91,z],cap[i],cap[i+1]],[0,2,1,0,1,2],shade[0])
    }
    const alloy=['#b8c6c5','#a9b8bb','#c8d1c8','#a5b2b6','#c1c9be']
    m.at(-1.15,.04,-.26,-.39,()=>{
        m.box(0,.68,0,3.95,1.1,1.34,'#a9987c')
        m.bevel(-.2,1.25,-.1,.99,2.30,.88,.17,'#6495a3')
        sail(-1.08,.24,.96,1.85,1.85,alloy);sail(-.12,.25,1.08,2.42,1.27,alloy)
        sail(.96,.12,.97,1.63,.40,alloy);sail(.25,-.36,.83,2.08,-1.26,alloy)
    })
    // Puppy, the planted Westie: upright haunches, paired ears, muzzle and a real floral coat.
    m.at(1.97,.21,1.05,-.32,()=>{
        const flowers=['#ebac43','#db5995','#f2d071','#c85364','#e57c9a','#f9e7c7','#638d51','#597947']
        function coat(x,y,z,rx,ry,rz,count){
            m.oval(x,y,z,rx,ry,rz,'#68904f')
            for(let i=0;i<count;i++){
                const v=1-2*(i+.5)/count,r=Math.sqrt(1-v*v),a=i*2.39996
                m.oval(x+rx*r*Math.cos(a),y+ry*v,z+rz*r*Math.sin(a),.064,.054,.062,flowers[(i*11+Math.floor(i/9))%flowers.length])
            }
        }
        m.cylinder(0,0,0,.8,.73,.15,'#b58e71',16)
        coat(0,.93,-.07,.56,.84,.48,125)
        for(const side of [-1,1]){coat(side*.30,.39,.27,.19,.29,.24,24);coat(side*.37,.48,-.23,.23,.34,.28,23)}
        m.moving('puppy',[1.97,1.72,1.05],()=>{
        coat(0,1.92,.07,.55,.53,.45,94)
        for(const side of [-1,1]){
            m.cylinder(side*.31,2.16,.02,.23,.025,.52,'#507b50',5)
            m.oval(side*.28,2.36,.11,.10,.13,.06,'#dc8ba1')
            m.oval(side*.21,2.01,.475,.068,.067,.056,'#332d31')
        }
        coat(0,1.76,.48,.29,.20,.19,19)
        m.oval(0,1.85,.64,.12,.078,.057,'#342f35')
        })
    })
}

function agra(m)
{
    m.bevel(0,.09,0,7.25,.18,5.65,.12,'#acb07a')
    m.box(0,.20,1.15,1.18,.07,2.92,'#eee0bc')
    m.box(0,.245,1.13,.85,.04,2.83,'#66abae')
    for(let i=0;i<5;i++){
        for(const side of [-1,1])m.oval(side*.88,.45,.14+i*.49,.145,.31,.145,'#54845c')
    }
    m.moving('ripples',[0,.27,1.13],()=>{
        for(let i=0;i<5;i++)m.box(.06,.272,.04+i*.51,.37,.01,.028,'#acd9d1')
    })
    m.at(0,.20,-1.02,0,()=>{
        m.box(0,.18,0,4.60,.36,2.78,'#ded0b6')
        m.bevel(0,1.04,0,2.82,1.38,1.86,.14,'#efe2c7')
        for(const x of [-1.02,1.02])for(const z of [-.70,.70]){
            m.cylinder(x,1.7,z,.33,.31,.27,'#e9d6b2',10)
            m.lathe(x,1.97,z,[[.04,0],[.31,.015],[.32,.13],[.24,.25],[.07,.34],[.02,.41]],'#f7e8cf',14)
        }
        m.cylinder(0,1.69,0,.73,.71,.42,'#dbc9af',22)
        m.lathe(0,2.11,0,[[.58,0],[.76,.10],[.82,.32],[.74,.56],[.54,.77],[.28,.93],[.09,1.08],[.035,1.17]],'#fff0d7',30)
        m.cylinder(0,3.24,0,.046,.018,.34,gold)
        for(const x of [-2.02,2.02])for(const z of [-1.13,1.13]){
            m.cylinder(x,.33,z,.20,.12,1.93,'#f5e6cb')
            for(const h of [1.03,1.73,2.21])m.cylinder(x,h,z,.22,.22,.074,'#cdb79c')
            m.cylinder(x,2.28,z,.145,.148,.17,cream);m.oval(x,2.48,z,.21,.18,.21,'#e5cda7')
        }
        // Inlaid pointed-arch entrance, with recessed teal reveals.
        m.box(0,1.17,.98,1.16,1.64,.2,'#ded0b8')
        const arch=(x,y,z,r,h,shade)=>{
            const pts=[[x-r,y,z],[x+r,y,z],[x+r,y+h*.64,z],[x+r*.70,y+h*.84,z],[x,y+h,z],[x-r*.70,y+h*.84,z],[x-r,y+h*.64,z]]
            m.surface(pts,[0,1,2,0,2,3,0,3,4,0,4,5,0,5,6],shade)
        }
        arch(0,.36,1.09,.49,1.50,'#737675');arch(0,.36,1.10,.37,1.29,'#384758')
        for(const x of [-1.05,-.77,.77,1.05])for(const y of [.43,1.08])arch(x,y,.943,.102,.40,'#8a8c82')
    })
}

function newYork(m)
{
    m.bevel(0,.09,0,7.35,.18,5.66,.12,'#8da3a3')
    m.box(0,.197,1.36,7.12,.03,1.04,'#5a5b68')
    for(let i=0;i<7;i++)m.box(-3+i,.22,1.36,.47,.012,.042,cream)
    for(const [x,z,w,h,stone] of [[-2.67,-1.04,.85,2.6,'#b69789'],[-1.60,-1.43,.94,4.23,'#dac2a5'],[-.40,-1.15,.84,2.56,'#998ea1'],[.55,-1.51,.85,3.12,'#7e9aaf']]){
        m.box(x,.22+h/2,z,w,h,.95,stone);m.box(x,.22+h+.18,z,w*.78,.36,.76,stone)
        for(let row=0;row<Math.floor(h/.33);row++)for(let col=0;col<3;col++)
            m.box(x+(col-1)*w*.25,.42+row*.33,z+.481,w*.10,.14,.02,(row+col)%4?'#5d6b79':'#f4d696')
        if(h>4){m.box(x,h+.85,z,.47,.8,.48,stone);m.cylinder(x,h+1.25,z,.06,.014,.60,gold)}
    }
    m.at(2.22,.20,-.78,-.15,()=>{
        m.box(0,.23,0,1.34,.46,1.17,'#b29683');m.cylinder(0,.45,0,.55,.42,.73,'#ccb797',8)
        m.cylinder(0,1.16,0,.43,.245,1.15,'#689a87',9);m.oval(0,2.48,0,.24,.27,.24,'#8ab49d')
        for(let i=0;i<7;i++){const a=i*tau/7;m.stem([.16*Math.sin(a),2.62,.16*Math.cos(a)],[.38*Math.sin(a),2.89,.38*Math.cos(a)],.066,.008,'#6b9f90')}
        m.stem([.17,2.14,0],[.50,2.92,.09],.13,.084,'#77a48d');m.cylinder(.5,2.91,.09,.095,.16,.21,'#90704d')
        m.oval(.5,3.22,.09,.115,.205,.115,'#ffba57')
        m.add(new THREE.BoxGeometry(.32,.48,.13),'#517f75',-.25,2.03,.19,[1,1,1],[0,-.22,-.12])
    })
    for(const [x,z] of [[-1.8,1.56],[1.03,1.17]]){
        m.moving('taxi',[x,.22,z],()=>m.at(x,.22,z,0,()=>{for(const xx of [-.38,.36])for(const zz of [-.22,.22])wheel(m,xx,zz,.14,.09)
        m.bevel(0,.30,0,1.22,.30,.57,.095,'#f9b833');m.bevel(-.05,.53,0,.65,.27,.48,.08,'#efb348')
        m.box(-.05,.54,.244,.48,.14,.02,'#507c8a');m.box(0,.71,0,.27,.10,.15,cream)}))
    }
}

function tenerife(m)
{
    m.bevel(0,.09,0,7.42,.18,5.52,.12,'#72b2ae')
    m.oval(-.25,.18,-.18,3.47,.35,2.45,'#796b69')
    m.lathe(-1,.25,-.78,[[2.08,0],[1.72,.30],[1.45,.61],[1.19,1.05],[.90,1.39],[.65,1.90],[.38,2.22],[.19,2.63],[.065,2.58]],'#af846e',10)
    m.lathe(-1,2.43,-.78,[[.39,0],[.25,.26],[.19,.44],[.065,.39]],'#e6d7c9',10)
    for(const [x,z] of [[-2.70,.87],[1.92,-.60]]){
        m.stem([x,.3,z],[x+.14,1.65,z],.11,.069,'#976e52')
        for(let i=0;i<7;i++){const a=i*tau/7,dx=Math.sin(a),dz=Math.cos(a),base=[x+.14,1.62,z]
            m.surface([base,[base[0]+.42*dx+.12*dz,1.92,base[2]+.42*dz-.12*dx],[base[0]+.91*dx,1.48,base[2]+.91*dz],[base[0]+.42*dx-.12*dz,1.86,base[2]+.42*dz+.12*dx]],[0,1,2,0,2,3,0,2,1,0,3,2],'#648e66')}
    }
    m.cylinder(.65,.46,1.12,.86,.86,.41,'#d89582',24);m.cylinder(.65,.87,1.12,.90,.89,.12,'#f8ddba',24)
    m.cylinder(.65,.99,1.12,.57,.55,.30,'#da958b',24);m.cylinder(.65,1.29,1.12,.57,.55,.10,'#ffe6c4',24)
    for(let i=0;i<5;i++){const a=i*tau/5,x=.65+Math.cos(a)*.32,z=1.12+Math.sin(a)*.32;
        m.cylinder(x,1.39,z,.03,.03,.31,['#ba6391','#dd9552','#76a99a','#81a3c7','#c8ae67'][i])}
    m.moving('flames',[.65,1.70,1.12],()=>{
        for(let i=0;i<5;i++){const a=i*tau/5;m.oval(.65+Math.cos(a)*.32,1.77,1.12+Math.sin(a)*.32,.041,.078,.041,'#ffe6a0')}
    })
}

export function createBirthdayLandmark(game,index,farSide)
{
    const group=new THREE.Group()
    const miniature=new Miniature()
    ;[barcelona,london,bilbao,agra,newYork,tenerife][index](miniature)
    const signX=farSide*3.32,signZ=-farSide*2.22,signAngle=.62
    miniature.at(signX,.12,signZ,signAngle,()=>{
        miniature.bevel(0,.04,0,1.98,.08,.42,.035,'#a7a393')
        for(const x of [-.74,.74])miniature.box(x,.22,0,.10,.36,.10,'#53646a')
    })
    const material=game.birthdayStone || (game.birthdayStone=new MeshDefaultMaterial({colorNode:attribute('color','vec3')}))
    const mesh=new THREE.Mesh(miniature.finish(),material)
    // Attach the paper to a real point on the tower or skyline, not its bounding box.
    const vertices=mesh.geometry.getAttribute('position'),anchor=new THREE.Vector3()
    let highest=-Infinity
    for(let i=0;i<vertices.count;i++)if(vertices.getY(i)>highest){
        highest=vertices.getY(i);anchor.fromBufferAttribute(vertices,i)
    }
    group.userData.cardAnchor=anchor
    mesh.castShadow=mesh.receiveShadow=true
    group.add(mesh)
    const props=miniature.movable.map(({name,pivot,geometry})=>{
        const glow=name==='dials'?uniform(.86):null
        const surface=glow?new THREE.MeshBasicNodeMaterial({colorNode:attribute('color','vec3').mul(glow)}):material
        const part=new THREE.Mesh(geometry,surface)
        part.name=name
        part.castShadow=part.receiveShadow=true;part.position.fromArray(pivot);group.add(part)
        return {name,pivot,part,glow}
    })
    let animation
    group.userData.activate=()=>{
        animation?.kill()
        animation=gsap.timeline()
        for(const {name,pivot,part,glow} of props){
            part.position.fromArray(pivot);part.rotation.set(0,0,0);part.scale.set(1,1,1)
            if(glow){
                animation.fromTo(glow,{value:.86},{value:4,duration:.32,ease:'sine.out'},0)
                animation.to(glow,{value:.86,duration:1.05,ease:'sine.inOut'},1.2)
            }else if(name==='puppy'){
                animation.to(part.rotation,{z:.32,y:-.24,duration:.38,ease:'back.out(1.6)'},0)
                animation.to(part.rotation,{z:0,y:0,duration:.6},1.35)
            }else if(name==='flames'){
                animation.to(part.scale,{y:.01,duration:.2},0)
                animation.to(part.scale,{y:1,duration:.48},2.8)
            }else if(name==='ripples'){
                animation.to(part.scale,{x:1.9,z:1.09,duration:.34,yoyo:true,repeat:5},0)
            }else{
                const distance=name==='bus'?1.15:name==='cart'?-.83:pivot[0]>0?.85:1.04
                animation.to(part.position,{x:pivot[0]+distance,duration:1,ease:'power1.inOut'},0)
                animation.to(part.position,{x:pivot[0],duration:1.1,ease:'power1.inOut'},1.45)
            }
        }
    }
    const [code,name,region]=destinations[index]
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=160
    const ctx=canvas.getContext('2d');ctx.fillStyle='#283644';ctx.fillRect(0,0,512,160)
    ctx.strokeStyle='#dcc8a0';ctx.lineWidth=6;ctx.strokeRect(7,7,498,146)
    ctx.fillStyle='#ffdc95';ctx.font='bold 57px Pally-Medium, sans-serif';ctx.fillText(code,22,73)
    ctx.fillStyle='#fff1d7';ctx.font='bold 28px Nunito, sans-serif';ctx.fillText(name.toUpperCase()+'   /   '+region,22,127,466)
    const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace
    const label=new THREE.Mesh(new THREE.PlaneGeometry(2.3,.72),new MeshDefaultMaterial({colorNode:texture(tex).rgb,side:THREE.DoubleSide}))
    label.name='Placa '+code
    label.position.set(signX,.79,signZ);label.rotation.y=signAngle;group.add(label);group.name=name
    group.userData.sign=label
    return group
}

export function addDestinationCard(landmark,index) {
    const book=new THREE.Group(),sign=landmark.userData.sign
    book.name='Carta de '+landmark.name;book.position.copy(sign.position)
    book.position.y+=.37;book.rotation.y=sign.rotation.y
    const {canvas,coverReady}=drawCardCover(index)
    const map=new THREE.CanvasTexture(canvas)
    map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4
    coverReady.then(()=>{map.needsUpdate=true})
    const panel=new THREE.Mesh(new THREE.PlaneGeometry(1.48,2.08),new MeshDefaultMaterial({
        colorNode:texture(map).rgb,side:THREE.DoubleSide
    }))
    panel.position.y=1.04
    book.add(panel)
    landmark.add(book)
    return book
}
