export const relativeLinks=(text:string)=>text
  .replace(/(["'(\x60=])\/(?=folio\/|data\/|[\w-]+\.(?:html|webp|png|svg|jpg))/g,'$1./')
  .replace(/\/#orders/g,'/index.html#orders').replace(/\/#book/g,'/index.html#book')
  .replace(/(["'(\x60=])\/index\.html#/g,'$1./index.html#')
  .replace(/href="\/"/g,'href="./index.html"')
