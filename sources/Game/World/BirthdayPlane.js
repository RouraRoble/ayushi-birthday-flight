import * as THREE from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const WHEEL_HEIGHT = -1.01
const WING_TIP = 2.69
const NOSE = new THREE.Vector3(0, 1, 0)

function paint(width, height, illustrator)
{
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    illustrator(canvas.getContext('2d'), width, height)
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 4
    return texture
}

function polygon(context, points, fill, stroke = null)
{
    context.beginPath()
    context.moveTo(points[0][0], points[0][1])
    for(const [x, y] of points.slice(1)) context.lineTo(x, y)
    context.closePath()
    context.fillStyle = fill
    context.fill()
    if(stroke)
    {
        context.strokeStyle = stroke
        context.lineWidth = 3
        context.stroke()
    }
}

// Aircraft skin. The seam is underneath and the lettering reads nose-to-tail on either flank.
function fuselageLivery()
{
    return paint(1024, 512, (ctx, w, h) =>
    {
        ctx.fillStyle = '#fcf7e9'
        ctx.fillRect(0, 0, w, h)
        for(const port of [false, true])
        {
            ctx.save()
            if(port)
            {
                ctx.translate(0, h / 2)
                ctx.scale(1, -1)
            }
            else ctx.translate(0, h / 2)

            ctx.beginPath()
            ctx.moveTo(0, 170)
            ctx.bezierCurveTo(260, 188, 630, 176, 827, 159)
            ctx.quadraticCurveTo(974, 142, 1024, 104)
            ctx.lineTo(1024, 256)
            ctx.lineTo(0, 256)
            ctx.closePath()
            ctx.fillStyle = '#163d73'
            ctx.fill()
            ctx.beginPath()
            ctx.moveTo(0, 169)
            ctx.bezierCurveTo(263, 185, 630, 174, 826, 156)
            ctx.quadraticCurveTo(972, 139, 1024, 102)
            ctx.lineWidth = 5
            ctx.strokeStyle = '#43a3db'
            ctx.stroke()

            // Cockpit, eyebrow glazing and four divided cabin windows.
            polygon(ctx, [[752, 91], [785, 47], [841, 50], [892, 83], [815, 112]], '#2c556c', '#19364e')
            polygon(ctx, [[760, 87], [787, 55], [835, 56], [851, 68], [788, 92]], '#68adbd')
            polygon(ctx, [[795, 49], [802, 49], [816, 109], [808, 110]], '#ebeadd')
            for(const x of [376, 459, 542, 625])
            {
                ctx.fillStyle = '#bbc6c3'
                ctx.beginPath()
                ctx.roundRect(x, 94, 52, 47, 12)
                ctx.fill()
                ctx.fillStyle = '#27475b'
                ctx.beginPath()
                ctx.roundRect(x + 3, 98, 45, 37, 9)
                ctx.fill()
                polygon(ctx, [[x + 8, 105], [x + 16, 101], [x + 41, 101], [x + 36, 106], [x + 7, 115]], '#72a8b5')
            }
            ctx.strokeStyle = '#a5afa8'
            ctx.lineWidth = 2
            ctx.beginPath()
            ctx.roundRect(278, 88, 73, 89, 9)
            ctx.stroke()
            ctx.fillStyle = '#294c63'
            ctx.fillRect(289, 108, 46, 26)
            ctx.fillRect(332, 147, 8, 3)

            // Near the sill the normal points out horizontally; above it the title is visible in the overhead view.
            ctx.save()
            if(port)
            {
                ctx.translate(1050, 0)
                ctx.scale(-1, 1)
            }
            ctx.font = 'bold 47px Arial, sans-serif'
            ctx.fillStyle = '#153e70'
            ctx.textAlign = 'center'
            ctx.fillText('UNITED', 526, 85, 276)
            ctx.restore()
            ctx.restore()
        }
    })
}

function wingLivery()
{
    return paint(1024, 256, (ctx, w, h) =>
    {
        ctx.fillStyle = '#f6f4e8'
        ctx.fillRect(0, 0, w, h)
        ctx.fillStyle = '#dae1db'
        ctx.fillRect(0, 0, w, 15)
        for(const x of [0, 948])
        {
            ctx.fillStyle = '#1e579a'
            ctx.fillRect(x, 0, 76, h)
        }
        ctx.fillStyle = '#6bb9db'
        ctx.fillRect(77, 0, 12, h)
        ctx.fillRect(935, 0, 12, h)
        ctx.fillStyle = '#acbdbe'
        ctx.fillRect(93, 184, 315, 2)
        ctx.fillRect(616, 184, 315, 2)
        for(const x of [95, 239, 392, 631, 784, 929]) ctx.fillRect(x, 185, 2, 67)
        ctx.fillStyle = '#244b76'
        ctx.textAlign = 'center'
        ctx.font = '600 42px Arial, sans-serif'
        ctx.fillText('UNITED', 259, 141, 245)
        ctx.font = '600 31px Arial, sans-serif'
        ctx.fillText('N2911AK', 766, 137, 218)
    })
}

function tailLivery()
{
    return paint(256, 256, (ctx, w, h) =>
    {
        ctx.fillStyle = '#173e75'
        ctx.fillRect(0, 0, w, h)
        ctx.save()
        ctx.translate(124, 131)
        ctx.rotate(-.29)
        ctx.strokeStyle = '#7ed2f0'
        ctx.lineWidth = 6
        for(const radius of [31, 70, 108])
        {
            ctx.beginPath()
            ctx.ellipse(0, 0, radius, 119, 0, 0, Math.PI * 2)
            ctx.stroke()
        }
        for(const y of [-55, 1, 57])
        {
            ctx.beginPath()
            ctx.ellipse(0, y, 108, 22, 0, 0, Math.PI)
            ctx.stroke()
        }
        ctx.restore()
        ctx.fillStyle = '#4d96c9'
        ctx.fillRect(0, h - 25, w, 5)
    })
}

// A loft along the local X axis. Each station specifies X, centre Y, vertical and lateral radii.
function hull(stations, sides = 28)
{
    const positions = [], uv = [], indices = []
    const first = stations[0][0], length = stations.at(-1)[0] - first
    for(const [x, y, ry, rz] of stations)
    {
        for(let j = 0; j <= sides; j++)
        {
            const turn = j / sides, angle = turn * Math.PI * 2
            positions.push(x, y - Math.cos(angle) * ry, Math.sin(angle) * rz)
            uv.push((x - first) / length, turn)
        }
    }
    const row = sides + 1
    for(let i = 0; i < stations.length - 1; i++)
    {
        for(let j = 0; j < sides; j++)
        {
            const a = i * row + j, b = a + row
            indices.push(a, b, b + 1, a, b + 1, a + 1)
        }
    }
    for(const [index, nose] of [[0, false], [stations.length - 1, true]])
    {
        const start = index * row
        for(let i = 1; i < sides - 1; i++)
        {
            if(nose) indices.push(start, start + i + 1, start + i)
            else indices.push(start, start + i, start + i + 1)
        }
    }
    return indexedGeometry(positions, uv, indices)
}

function indexedGeometry(positions, uv, indices)
{
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    return geometry
}

// Airfoil surfaces share the leading and trailing edges. The section tapers and rises toward each tip.
function airfoil(stations)
{
    const positions = [], uv = [], indices = []
    const span = stations.at(-1)[0]
    const chordSamples = [0, .05, .18, .37, .68, 1, .68, .37, .18, .05]
    const thickness = [0, .63, .97, 1, .59, .045, -.31, -.43, -.47, -.35]
    const row = chordSamples.length
    for(const [z, leading, trailing, y, height] of stations)
    {
        for(let j = 0; j < row; j++)
        {
            const chord = chordSamples[j]
            positions.push(THREE.MathUtils.lerp(leading, trailing, chord), y + thickness[j] * height, z)
            uv.push((z + span) / (2 * span), 1 - chord)
        }
    }
    for(let i = 0; i < stations.length - 1; i++)
    {
        for(let j = 0; j < row; j++)
        {
            const a = i * row + j, b = i * row + (j + 1) % row
            indices.push(a, b, b + row, a, b + row, a + row)
        }
    }
    for(let j = 1; j < row - 1; j++)
    {
        const far = (stations.length - 1) * row
        indices.push(0, j + 1, j, far, far + j, far + j + 1)
    }
    return indexedGeometry(positions, uv, indices)
}

function fin(section, depth)
{
    const shape = new THREE.Shape()
    section.forEach(([x, y], i) => i ? shape.lineTo(x, y) : shape.moveTo(x, y))
    shape.closePath()
    const geometry = new THREE.ExtrudeGeometry(shape, {
        depth, bevelEnabled: true, bevelSegments: 1, steps: 1, bevelSize: .016, bevelThickness: .014
    })
    geometry.translate(0, 0, -depth / 2)
    const position = geometry.getAttribute('position'), uv = geometry.getAttribute('uv')
    geometry.computeBoundingBox()
    const bounds = geometry.boundingBox, size = bounds.getSize(new THREE.Vector3())
    for(let i = 0; i < position.count; i++)
    {
        uv.setXY(i, (position.getX(i) - bounds.min.x) / size.x, (position.getY(i) - bounds.min.y) / size.y)
    }
    return geometry
}

function rod(start, end, radius, sides = 8)
{
    const a = new THREE.Vector3(...start), b = new THREE.Vector3(...end)
    const delta = b.clone().sub(a)
    const geometry = new THREE.CylinderGeometry(radius, radius, delta.length(), sides)
    geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(NOSE, delta.normalize()))
    a.lerp(b, .5)
    return geometry.translate(a.x, a.y, a.z)
}

function ellipsoid(x, y, z, rx, ry, rz)
{
    return new THREE.SphereGeometry(1, 14, 10).scale(rx, ry, rz).translate(x, y, z)
}

export class BirthdayPlane
{
    constructor(materials)
    {
        this.group = new THREE.Group()
        this.group.name = 'Ayushi — United UA 2911'
        this.group.rotation.order = 'YXZ'
        this.surfaces = []
        this.textures = []
        this.batches = new Map()
        this.gearBatches = new Map()
        this.gear = new THREE.Group()
        this.gear.name = 'Landing gear'
        this.propellers = []
        this.contacts = []
        this.lights = new THREE.Group()

        const surface = (name, colour, map = null) =>
        {
            const base = new THREE.MeshStandardMaterial({ color: colour, map })
            base.name = name
            const converted = materials.createFromMaterial(base)
            if(converted !== base) base.dispose()
            converted.name = name
            converted.shadowSide = THREE.BackSide
            this.surfaces.push(converted)
            if(map) this.textures.push(map)
            return converted
        }
        const markedHull = surface('Cabin and United livery', 0xffffff, fuselageLivery())
        const markedWings = surface('Ailerons and wing registration', 0xffffff, wingLivery())
        const globe = surface('Atlantic globe tail', 0xffffff, tailLivery())
        const cream = surface('Warm ivory enamel', '#fff4dc')
        const blue = surface('United cobalt', '#2465aa')
        const navy = surface('Deep ocean enamel', '#233955')
        const metal = surface('Brushed alloy', '#adbfcc')
        const rubber = surface('Rubber and propeller graphite', '#243040')
        const yellow = surface('Safety yellow', '#ffd67e')

        this.add(hull([
            [-2.24, .22, .042, .048], [-2.12, .20, .094, .12], [-1.78, .15, .165, .188],
            [-1.38, .11, .23, .24], [-.94, .07, .327, .33], [-.53, .075, .405, .396],
            [.37, .075, .427, .414], [.72, .064, .414, .396], [1.05, .057, .354, .35],
            [1.32, .026, .269, .287], [1.57, .036, .15, .184], [1.69, .062, .029, .048]
        ]), markedHull)

        const wing = [
            [0, .49, -.76, -.175, .125], [.99, .45, -.77, -.145, .112],
            [2.22, .19, -.69, -.010, .088], [2.55, .050, -.57, .047, .068],
            [WING_TIP, -.04, -.44, .105, .048]
        ]
        const symmetric = half => [...half.slice(1).reverse().map(([z, ...rest]) => [-z, ...rest]), ...half]
        this.add(airfoil(symmetric(wing)), markedWings)
        this.add(airfoil(symmetric([
            [0, -1.53, -2.22, .28, .064], [.54, -1.67, -2.22, .32, .051],
            [.89, -1.90, -2.20, .36, .034], [.99, -2.03, -2.16, .385, .025]
        ])), cream)
        this.add(fin([
            [-2.17, .23], [-2.12, .35], [-2.22, 1.11], [-2.17, 1.23],
            [-1.92, 1.235], [-1.83, 1.16], [-1.30, .40], [-1.11, .275]
        ], .072), globe)

        for(const side of [-1, 1])
        {
            const z = side * 1.06
            // Nacelles are built into the wing; the spinner and blades are forward of the cowl.
            const nacelle = hull([
                [-.59, -.115, .065, .048], [-.39, -.08, .148, .145], [0, -.045, .214, .181],
                [.55, -.02, .215, .186], [.70, -.015, .203, .181], [.77, -.012, .166, .154]
            ], 18).translate(0, 0, z)
            this.add(nacelle, navy)
            this.add(ellipsoid(.73, -.008, z, .133, .198, .171), metal)
            this.add(ellipsoid(.86, -.008, z, .152, .125, .128), blue)
            this.add(ellipsoid(.33, -.247, z, .23, .075, .114), rubber)

            const rotor = new THREE.Group()
            rotor.position.set(.845, -.008, z)
            rotor.name = side < 0 ? 'Port propeller' : 'Starboard propeller'
            const darkBlades = [], bladeTips = []
            for(let i = 0; i < 3; i++)
            {
                const angle = i * Math.PI * 2 / 3
                const blade = ellipsoid(0, .267, -.029, .029, .259, .081)
                blade.rotateX(angle)
                darkBlades.push(blade)
                const tip = ellipsoid(0, .484, -.037, .027, .064, .048)
                tip.rotateX(angle)
                bladeTips.push(tip)
            }
            this.attachBatch(darkBlades, rubber, rotor)
            this.attachBatch(bladeTips, yellow, rotor)
            this.group.add(rotor)
            this.propellers.push(rotor)

            // Main tricycle gear and oleos.
            const hub = [0, WHEEL_HEIGHT + .183, z * .64]
            this.add(rod([.07, -.17, z * .44], hub, .046), metal, this.gearBatches)
            this.add(rod([-.20, -.17, z * .44], [hub[0], hub[1]+.14, hub[2]], .025), navy, this.gearBatches)
            this.addWheel(hub, .183, side, rubber, metal)
            this.contacts.push(new THREE.Vector3(hub[0], WHEEL_HEIGHT, hub[2]))

            this.add(rod([-.72, .18, side*.38], [-1.25, .205, side*.28], .014, 5), metal)
            const light = new THREE.Mesh(ellipsoid(-.11, .12, side * WING_TIP, .098, .065, .047),
                materials.getFromName(side < 0 ? 'emissiveOrangeRadialGradient' : 'emissiveGreenRadialGradient'))
            this.lights.add(light)
        }
        const front = [1.05, WHEEL_HEIGHT + .14, 0]
        this.add(rod([1.06, -.20, 0], front, .038), metal, this.gearBatches)
        this.add(rod([.82, -.24, 0], [1.05, front[1]+.13, 0], .020), navy, this.gearBatches)
        this.addWheel(front, .14, 1, rubber, metal)
        this.contacts.push(new THREE.Vector3(front[0], WHEEL_HEIGHT, 0))
        this.add(ellipsoid(.03, .49, 0, .070, .034, .066), metal)
        this.beacon = new THREE.Mesh(ellipsoid(.03, .53, 0, .052, .037, .050), materials.getFromName('emissiveOrangeRadialGradient'))
        this.lights.add(this.beacon)
        this.group.add(this.lights)
        for(const [material, geometries] of this.batches) this.attachBatch(geometries, material, this.group)
        this.batches.clear()
        for(const [material, geometries] of this.gearBatches) this.attachBatch(geometries, material, this.gear)
        this.gearBatches.clear()
        this.group.add(this.gear)
    }

    add(geometry, material, batches = this.batches)
    {
        if(!batches.has(material)) batches.set(material, [])
        batches.get(material).push(geometry)
    }

    addWheel([x, y, z], radius, side, rubber, metal)
    {
        const tire = new THREE.TorusGeometry(radius * .73, radius * .27, 8, 18)
        this.add(tire.translate(x, y, z), rubber, this.gearBatches)
        const hub = new THREE.CylinderGeometry(radius * .53, radius * .53, radius * .48, 14)
        this.add(hub.rotateX(Math.PI / 2).translate(x, y, z), metal, this.gearBatches)
        this.add(ellipsoid(x, y, z + side * radius * .25, radius*.20, radius*.20, .019), rubber, this.gearBatches)
    }

    attachBatch(geometries, material, parent)
    {
        const items = geometries.map(geometry => geometry.index ? geometry.toNonIndexed() : geometry)
        const combined = mergeGeometries(items)
        const mesh = new THREE.Mesh(combined, material)
        mesh.name = material.name
        mesh.castShadow = mesh.receiveShadow = true
        parent.add(mesh)
        for(const geometry of new Set([...geometries, ...items])) geometry.dispose()
    }

    update(delta, elapsed, speed, revealed, gearExtension)
    {
        const spin = delta * (13 + Math.min(Math.abs(speed) || 0, 22) * 1.7)
        this.propellers[0].rotation.x += spin
        this.propellers[1].rotation.x -= spin
        this.lights.visible = revealed
        this.beacon.visible = elapsed % 1.45 < .12
        this.gear.visible = gearExtension > .002
        this.gear.scale.set(1, .10 + .90 * gearExtension, .56 + .44 * gearExtension)
        this.gear.position.y = -.15 * (1 - gearExtension)
    }

    dispose()
    {
        this.group.traverse(child => { if(child.geometry) child.geometry.dispose() })
        for(const material of this.surfaces) material.dispose()
        for(const texture of this.textures) texture.dispose()
        this.group.removeFromParent()
    }
}
