import { localStore, sessionStore } from './storage'
export const boothHome='/booth.html'
export const boothKey='yyx_booth_round'
export const scoreKey='yyx_booth_today_v1'
export const boothOrder='P001'
const params=typeof window==='undefined'?new URLSearchParams():new URLSearchParams(location.search)
export const round=params.get('booth')
export const atBooth=!!round
export const exhibition=atBooth || (typeof window!=='undefined' && location.pathname.endsWith('booth.html'))

export function currentRound(){
  return atBooth && params.get('order')===boothOrder && sessionStore.getItem(boothKey)===round
}
export function resetRound(){
  sessionStore.removeItem(boothKey)
  sessionStore.removeItem('yyx_booth_piece')
}
export function nextPlayer(){
  resetRound()
  location.replace(boothHome)
}
export function beginRound(){
  resetRound()
  const token=crypto.getRandomValues(new Uint32Array(4)).join('-')
  sessionStore.setItem(boothKey,token)
  if(sessionStore.hasPending(boothKey)) return
  location.href='/wheel.html?order='+boothOrder+'&booth='+token
}
export interface Score {id:string; name:string; score:number; glaze:string; time:number}
export function day(now=new Date()){
  return [now.getFullYear(),now.getMonth()+1,now.getDate()].join('-')
}
export function rankScores(rows:Score[],today=day()){
  return rows.filter(row=>day(new Date(row.time))===today)
    .sort((a,b)=>b.score-a.score||a.time-b.time)
    .map((row,_,all)=>({...row,rank:1+all.findIndex(x=>x.score===row.score)}))
}
export function readScores():Score[]{
  try{
    const data:unknown=JSON.parse(localStore.getItem(scoreKey) ?? '[]')
    if(!Array.isArray(data)) return []
    return (data as unknown[]).filter((r):r is Score=>!!r && typeof r==='object' &&
      'id' in r && typeof r.id==='string' && 'name' in r && typeof r.name==='string' &&
      'time' in r && typeof r.time==='number' && 'glaze' in r && typeof r.glaze==='string' &&
      'score' in r && typeof r.score==='number' && r.score>=0 && r.score<=100)
  }catch { return [] }
}
export function submitScore(name:string,score:number,glaze:string){
  if(!round || !currentRound()) return null
  const previous=readScores()
  const row={id:round,name:name.trim().slice(0,12)||'无名匠人',score,glaze,time:Date.now()}
  const ranked=rankScores([...previous.filter(r=>r.id!==round),row])
  localStore.setItem(scoreKey,JSON.stringify(ranked.slice(0,100)))
  if(localStore.hasPending(scoreKey)) throw new Error('Score storage unavailable')
  return ranked.find(r=>r.id===round)?.rank
}
