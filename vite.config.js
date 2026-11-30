import 'dotenv/config'
import restart from 'vite-plugin-restart'
import wasm from 'vite-plugin-wasm'
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'

// Basis generates decoder functions at runtime. Serve its code in a dedicated worker
// with its own response policy, so the game itself never needs JavaScript eval.
const textureWorker = 'basis/texture-worker.js'
const workerBody = [
    ...['EngineFormat','EngineType','TranscoderFormat','BasisFormat'].map(name =>
        'const _'+name+' = '+JSON.stringify(KTX2Loader[name])+';'),
    'importScripts("./basis_transcoder.js");',
    '('+KTX2Loader.BasisWorker.toString()+')();'
].join('\n')

export default {
    root: 'sources/', // Sources files (typically where index.html is)
    envDir: '../',  // Directory where the env file is located
    publicDir: '../static/', // Path from "root" to static assets (files that are served as they are)
    base: './', // Public path (what's after the domain)
    server:
    {
        // https: true,
        host: '127.0.0.1',
        open: false
    },
    build:
    {
        outDir: '../dist', // Output in the dist/ folder
        emptyOutDir: true, // Empty the folder first
        sourcemap: false // Add sourcemap
    },
    plugins:
    [
        {
            name:'hangar-texture-worker',
            generateBundle(){this.emitFile({type:'asset',fileName:textureWorker,source:workerBody})},
            configureServer(server){
                server.middlewares.use('/'+textureWorker,(_req,res)=>{
                    res.setHeader('Content-Type','text/javascript; charset=utf-8')
                    res.end(workerBody)
                })
            }
        },
        wasm(),
        restart({ restart: [ '../static/**', ] }) // Restart server on static file change
    ]
}
