// WebViews may reject even reading the storage property. Keep failed writes
// available for this document only and never report them as durable saves.
let warned = false
function warn() {
  if (warned || typeof document==='undefined') return
  warned = true
  const show = () => {
    const status = document.createElement('div')
    status.setAttribute('role', 'status')
    status.className = 'fixed inset-x-4 top-14 z-[9999] bg-stone-900 text-amber-100 p-3 text-center text-sm pointer-events-none'
    status.textContent = '浏览器存储受限，切换页面可能丢失作品。请开启网站存储。'
    document.body.append(status)
    setTimeout(() => status.remove(), 6000)
  }
  if (document.body) show()
  else document.addEventListener('DOMContentLoaded', show, {once:true})
}

function storeFor(getStorage: () => Storage) {
  const pending = new Map<string,string|null>()
  function write(key:string,value:string|null) {
    try {
      if (value === null) getStorage().removeItem(key)
      else getStorage().setItem(key,value)
      pending.delete(key)
    } catch {
      pending.set(key,value)
      warn()
    }
  }
  return {
    getItem(key:string) {
      if (pending.has(key)) return pending.get(key) ?? null
      try { return getStorage().getItem(key) }
      catch { warn(); return null }
    },
    setItem:write,
    removeItem:(key:string)=>write(key,null),
    hasPending:(key:string)=>pending.has(key)
  }
}

export const localStore = storeFor(() => globalThis.localStorage)
export const sessionStore = storeFor(() => globalThis.sessionStorage)

