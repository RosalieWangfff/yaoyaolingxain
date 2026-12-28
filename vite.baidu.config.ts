import { relativeLinks } from './vite.links'
import { defineConfig } from 'vite'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const pages=['index','wheel','glaze','kiln','showcase','archive','booth']
const offlineLinks=(text:string)=>relativeLinks(text)
  .replaceAll('target="_top"','target="_self"')
export default defineConfig({
  base:'./',
  build:{
    outDir:'dist-baidu',
    assetsDir:'',
    rollupOptions:{input:Object.fromEntries(pages.map(p=>[p,resolve(__dirname,p+'.html')]))}
  },
  plugins:[{
    name:'baidu-offline',
    enforce:'pre',
    transform(src,id){
      if(id.endsWith('/folio-refs.json')){
        const refs: {url?:string}[]=JSON.parse(src.replace(/^\uFEFF/,''))
        for(const ref of refs)delete ref.url
        return JSON.stringify(refs)
      }
      if(id.includes('/src/')&&id.endsWith('.ts'))return offlineLinks(src).replaceAll('window.top.location.href','window.location.href')
    },
    transformIndexHtml(html,ctx){
      const page=ctx.path.split('/').pop()?.split('.')[0]
      return relativeLinks(html)
        .replace(/<meta name="viewport"[^>]*>/,'<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, minimum-scale=1, user-scalable=no, viewport-fit=cover">')
        .replace(/<link [^>]*https:\/\/fonts\.[^>]*>/g,'')
        .replace(/<input type="search"[^>]*>/,'')
        .replace(/<button [^>]*id="shareBtn"[^>]*>[^<]*<\/button>/,'')
        .replace('target="_blank"','target="_self"').replace('在新窗口打开榜单 ↗','查看榜单')
        .replace('<html ', '<html data-baidu data-page="'+page+'" ')
        .replace('</head>','<style>'+readFileSync('src/baidu.css','utf8')+'</style></head>')
    },
    generateBundle(_,bundle){
      for(const [path,item] of Object.entries(bundle)){
        if(item.type==='asset'&&path.endsWith('.css')&&typeof item.source==='string')item.source=relativeLinks(item.source)
      }
    }
  }]
})

