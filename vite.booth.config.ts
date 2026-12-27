import { defineConfig } from 'vite'

// Local WebStorm debugging needs a direct HMR socket, without the hosted proxy.
export default defineConfig({
  server: { host:'127.0.0.1',port:5173,strictPort:true }
})
