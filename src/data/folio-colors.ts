// The first colour is the porcelain ground. SVG pigments remain transparent between strokes.
export function paletteForStudy(id:number):string[]{
  if(id>=87) return paletteForStudy([1,34,53,74,65,9,9,24,44,44][id-87])
  if(id<=8||id>=34&&id<=43)return ['#173d39','#efd28e','#94703d','#56988a','#fff0bb']
  if(id<=23)return ['#edf0df','#214d51','#78aaa0','#b8cdb1','#fff9df']
  if(id<=33)return ['#f6f4e9','#103974','#739ac7','#406aa7','#fffdf2']
  if(id<=52)return ['#fffaed','#233f50','#e79d91','#64a59a','#ffe2a2']
  if(id<=64)return ['#361f21','#f6d692','#c34526','#812e20','#fff1c3']
  if(id<=73)return ['#fff1cd','#733624','#d58342','#398679','#ffdc80']
  return ['#f5e3c0','#58382f','#ce7353','#59988c','#ffedb9']
}
