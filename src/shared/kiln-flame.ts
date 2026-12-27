// Advected noise shapes the flame front. Sparks move separately in the updraft.
const noise = Float32Array.from({length:65536},()=>Math.random())
function sample(x:number,y:number) {
  const u=Math.floor(x), v=Math.floor(y)
  const i=(u+v*256)&65535
  const a=x-u, b=y-v
  const s=a*a*(3-2*a),t=b*b*(3-2*b)
  return (noise[i]*(1-s)+noise[(i+1)&65535]*s)*(1-t)
    +(noise[(i+256)&65535]*(1-s)+noise[(i+257)&65535]*s)*t
}

export class KilnFlame {
  private canvas=document.querySelector<HTMLCanvasElement>('#flames')!
  private ctx=this.canvas.getContext('2d')!
  private buffer=document.createElement('canvas')
  private field=this.buffer.getContext('2d')!
  private pixels=this.field.createImageData(180,150)
  private previous=0
  constructor(){
    this.buffer.width=180
    this.buffer.height=150
  }
  clear(){this.ctx.clearRect(0,0,540,450)}
  mist(t:number){
    const pixels=this.pixels.data
    for(let j=0;j<150;j++) for(let i=0;i<180;i++){
      const x=i/180-.5,y=j/150
      const rise=y+t*.78
      const u=x*6+sample(x*5+20,rise*4)*1.25+12
      const v=rise*5+sample(u,4+t)*.8
      const density=sample(u,v)*.55+sample(2*u,2*v)*.3+sample(u*5,v*5)*.15
      const envelope=Math.max(0,1-x*x*4)*Math.max(0,1-(rise-.68)**2*2)
      const k=(j*180+i)*4
      pixels[k]=255
      pixels[k+1]=192+54*t
      pixels[k+2]=136+100*t
      pixels[k+3]=Math.max(0,density-.19)*155*envelope*(1-t)
    }
    this.field.putImageData(this.pixels,0,0)
    this.clear()
    this.ctx.drawImage(this.buffer,0,0,540,450)
  }
  draw(time:number,heat:number){
    if (time-this.previous<.034) return
    this.previous=time
    const pixels=this.pixels.data
    for(let j=0;j<150;j++){
      const h=1-j/150
      for(let i=0;i<180;i++){
        const x=i/180
        const u=10*x+.85*sample(4*x,h*6-time*3)
        const v=h*3.8-time*3.1
        const turbulence=sample(u,v)*.58+sample(u*2.1,v*1.7)*.28+sample(u*4.2,v*3)*.14
        const edge=Math.min(1,10*x,10*(1-x))
        const height=(.2+.88*heat)*edge*(.58+.42*Math.abs(x*2-1))
        const f=Math.max(0,1.2*(turbulence+.16)-h/(height+.001))
        const k=(j*180+i)*4
        pixels[k]=f*800
        pixels[k+1]=f*f*390
        pixels[k+2]=f**4*145
        pixels[k+3]=Math.min(1,f*3)*255*heat*edge
      }
    }
    this.field.putImageData(this.pixels,0,0)
    this.clear()
    this.ctx.drawImage(this.buffer,0,0,540,450)
    for(let i=0;i<95;i++){
      const life=(time*(.35+noise[i]*.65)+noise[i+100])%1
      const x=48+noise[i+200]*444+Math.sin(time*3+i+life*3)*13
      this.ctx.fillStyle='rgba(255,186,94,'+(1-life)*heat+')'
      this.ctx.fillRect(x,432-life*419,1+noise[i],2+noise[i+300]*6)
    }
  }
}
