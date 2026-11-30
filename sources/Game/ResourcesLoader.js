import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import * as THREE from 'three/webgpu'
import { Game } from './Game.js'

class AirfieldTextureLoader extends KTX2Loader {
    init() {
        if(!this.transcoderPending){
            const binary=new THREE.FileLoader(this.manager).setResponseType('arraybuffer')
            this.transcoderPending=binary.loadAsync(this.transcoderPath+'basis_transcoder.wasm').then(bytes=>{
                this.workerPool.setWorkerCreator(()=>{
                    const worker=new Worker(this.transcoderPath+'texture-worker.js')
                    const copy=bytes.slice(0)
                    worker.postMessage({type:'init',config:this.workerConfig,transcoderBinary:copy},[copy])
                    return worker
                })
            })
        }
        return this.transcoderPending
    }
    dispose(){this.workerPool.dispose()}
}

export class ResourcesLoader
{
    constructor()
    {
        this.game = Game.getInstance()
        this.loaders = new Map()
        this.cache = new Map()
    }

    getLoader(_type)
    {
        if(this.loaders.has(_type))
            return this.loaders.get(_type)

        let loader = null
        
        if(_type === 'texture')
        {
            loader = new THREE.TextureLoader()
        }
        else if(_type === 'textureKtx')
        {
            loader = new AirfieldTextureLoader()
            loader.setTranscoderPath('./basis/')
            loader.detectSupport(this.game.rendering.renderer)
        }
        else if(_type === 'draco')
        {
            loader = new DRACOLoader()
            loader.setDecoderPath('./draco/')
            loader.preload()
        }
        else if(_type === 'gltf')
        {
            const dracoLoader = this.getLoader('draco')

            const ktx2Loader = this.getLoader('textureKtx')
            
            loader = new GLTFLoader()
            loader.setDRACOLoader(dracoLoader)
            loader.setKTX2Loader(ktx2Loader)
        }

        this.loaders.set(_type, loader)

        return loader
    }

    async load(files, onProgress = null)
    {
        let remaining = files.length
        const resources = await Promise.all(files.map(async ([name, url, type, prepare]) => {
            try {
                if (!this.cache.has(url)) {
                    const resource = await this.getLoader(type).loadAsync(url)
                    prepare?.(resource)
                    this.cache.set(url, resource)
                }
            } catch (cause) {
                throw new Error(`No se pudo cargar ${url}`, {cause})
            }
            remaining--
            onProgress?.(remaining, files.length)
            return [name, this.cache.get(url)]
        }))
        return Object.fromEntries(resources)
    }
}
