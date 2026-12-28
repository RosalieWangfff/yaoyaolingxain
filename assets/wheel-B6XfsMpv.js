import{s as p}from"./shape-presets-BfhMUZtP.js";import{l as A,a as b,s as T,b as S}from"./site-chrome-BaRUpLb0.js";import{l as O,w as I}from"./finishes-DwzzYL7p.js";import{l as x,g as w,h as R}from"./order-model-BP2fBgHe.js";import{g as z,h as C,S as H,O as F,W as q,P as V,A as D,G as E,e as g,M as u,f as M,C as f,i as W,V as L,v as U,c as Y,F as G,j,D as v,k as X,a as N,l as _,m as K}from"./OrbitControls-DcDIQ2u5.js";import{c as m}from"./color-configs-BKXl5QtT.js";import{g as P}from"./mobile-detect-DfM_za-D.js";import{c as Z,r as $}from"./order-model-CigEvvmL.js";import"./english-hx3pGvBk.js";const J={classic1:{name:"缠枝莲纹",desc:"金代磁州窑白地黑花缠枝莲纹",origin:"淄博馆藏·金代磁州窑",color:2763306},classic2:{name:"青花龙纹",desc:"明代青花龙纹盘口瓶",origin:"景德镇御窑厂",color:1718876},classic3:{name:"牡丹纹",desc:"唐代鎏金牡丹纹银杯",origin:"何家村窖藏",color:9127187},classic4:{name:"云纹",desc:"清代五彩祥云纹",origin:"故宫博物院",color:4878245},classic5:{name:"山水纹",desc:"宋代青瓷山水纹碗",origin:"龙泉窑",color:4020812},classic6:{name:"鱼纹",desc:"元代青花鱼藻纹大罐",origin:"景德镇陶瓷馆",color:1985899},modern1:{name:"现代几何",desc:"简约几何图案",origin:"原创设计",color:4868682},modern2:{name:"抽象线条",desc:"当代艺术风格",origin:"原创设计",color:7035727}};class Q{constructor(){this.potteryProfile=[],this.heightOffsets=[],this.currentColor="clay1",this.currentShape="bottle",this.patternMesh=null,this.currentPattern=null,this.patternOpacity=.7,this.isDragging=!1,this.lastMouseY=0,this.lastMouseX=0,this.dragSide=1,this.strokePointer=null,this.mode="rotate",this.history=[],this.tipTimer=0,this.teapotExtras=[],this.raycaster=new z,this.hitProfileIndex=8,this.hasHitPottery=!1,this.sculptRange=3,this.sculptStrength=.02,this.hoverHitPoint=new C,this.hoverHitNormal=new C;const t=document.getElementById("app");if(!t)throw new Error("App container not found");this.container=t,this.init()}init(){this.renderLoading(),setTimeout(()=>{this.setupThreeJS(),this.createPottery(),this.setupLights(),this.setupControls(),this.bindEvents(),this.animate()},100)}renderLoading(){this.container.innerHTML=`
      <div class="loading-overlay">
        <div class="loading-logo">窑窑领先</div>
        <div class="loading-dots">
          <span></span><span></span><span></span>
        </div>
      </div>
    `}setupThreeJS(){this.scene=new H,O(this.scene),this.scene.environmentIntensity=.32,this.camera=new F(-1,1,2,-2,.1,100),this.frameWheel(),this.camera.position.set(0,0,5.65),this.renderer=new q({antialias:!0,alpha:!0,powerPreference:"high-performance"}),this.renderer.setClearColor(0,0),this.renderer.setSize(window.innerWidth,window.innerHeight),this.renderer.setPixelRatio(Math.min(window.devicePixelRatio,P().pixelRatioCap)),this.renderer.shadowMap.enabled=!0,this.renderer.shadowMap.type=V,this.renderer.toneMapping=D,this.renderer.toneMappingExposure=1,this.canvasContainer=document.createElement("div"),this.canvasContainer.className="canvas-container",this.canvasContainer.style.cssText=`
      position: absolute; top: 0; left: 0;
      width: 100%; height: 100%; z-index: 5;
    `,this.renderer.domElement.style.position="absolute",this.renderer.domElement.style.top="0",this.renderer.domElement.style.left="0",this.renderer.domElement.style.width="100%",this.renderer.domElement.style.height="100%",this.canvasContainer.appendChild(this.renderer.domElement),this.container.appendChild(this.canvasContainer),this.createWorkbench(),window.addEventListener("resize",()=>this.onWindowResize())}createWorkbench(){this.workbench=new E;const t=new g({color:4866102,roughness:.6,metalness:.15}),s=new u(new M(1.5,.08,16,48),t);s.position.y=-2,s.rotation.x=Math.PI/2,s.receiveShadow=!0,this.workbench.add(s);const e=new u(new f(1.5,1.6,.25,48),new g({color:6049862,roughness:.65,metalness:.1}));e.position.y=-2.1,e.receiveShadow=!0,e.castShadow=!0,this.workbench.add(e);const o=new u(new f(1.4,1.4,.05,48),new g({color:3813414,roughness:.5,metalness:.2}));o.position.y=-1.92,o.receiveShadow=!0,this.workbench.add(o);const i=new u(new M(1.2,.05,16,48),new g({color:7036237,roughness:.7,metalness:.1}));i.position.y=-2.22,i.rotation.x=Math.PI/2,this.workbench.add(i);const a=new g({color:6114871,roughness:.75,metalness:.05});[{x:1.1,z:0},{x:-1.1,z:0},{x:0,z:1.1},{x:0,z:-1.1}].forEach(k=>{const y=new u(new f(.08,.1,.8,16),a);y.position.set(k.x,-2.65,k.z),y.castShadow=!0,this.workbench.add(y)});const l=new g({color:5062183,roughness:.8,metalness:.05}),c=new u(new f(.05,.05,2,12),l);c.position.y=-2.85,c.rotation.z=Math.PI/2,this.workbench.add(c);const h=new u(new f(.05,.05,2,12),l);h.position.y=-2.85,h.rotation.x=Math.PI/2,this.workbench.add(h);const n=new u(new f(1,1,.08,32),new g({color:4865068,roughness:.7,metalness:.1}));n.position.y=-3,n.castShadow=!0,n.receiveShadow=!0,this.workbench.add(n),this.scene.add(this.workbench);const d=new M(.15,.015,12,48),B=new W({color:13149294,transparent:!0,opacity:.7});this.highlightRing=new u(d,B),this.highlightRing.rotation.x=Math.PI/2,this.highlightRing.visible=!1,this.scene.add(this.highlightRing)}createPottery(){this.pottery=new E;const t=A();t&&t.profile.length>0&&p[t.shape]?(this.currentShape=t.shape,document.querySelectorAll(".shape-card").forEach(s=>{s.classList.toggle("active",s.dataset.shape===t.shape)}),this.currentColor=t.color,this.potteryProfile=[...t.profile],this.heightOffsets=t.heightOffsets?[...t.heightOffsets]:new Array(t.profile.length).fill(0)):(b&&(this.currentShape=b.shape.id),this.initPotteryProfile()),this.initPotteryMaterial(),this.updatePotteryMesh(),this.pottery.position.y=-1.89,this.scene.add(this.pottery)}persistSession(){T({profile:[...this.potteryProfile],heightOffsets:[...this.heightOffsets],shape:this.currentShape,color:this.currentColor})}initPotteryMaterial(){const t=m[this.currentColor]||m.clay1;this.potteryMaterial=I(t.color)}initPotteryProfile(){const t=p[this.currentShape];t?this.potteryProfile=[...t.profile]:this.potteryProfile=[...p.bottle.profile],this.heightOffsets=new Array(this.potteryProfile.length).fill(0)}updatePotteryMesh(){const t=this.pottery.getObjectByName("potteryMesh");t instanceof u&&(t.geometry.dispose(),this.pottery.remove(t));const s=p[this.currentShape],e=s?s.height:1.7,o=this.potteryProfile.length,i=.7;for(;this.heightOffsets.length<o;)this.heightOffsets.push(0);const a=[];for(let c=0;c<o;c++){const h=c/(o-1)*e*i,n=(this.heightOffsets[c]||0)*i;a.push(new L(this.potteryProfile[c]*i,h+n))}const r=U(a,64),l=new u(r,this.potteryMaterial);l.name="potteryMesh",l.castShadow=!0,l.receiveShadow=!0,this.pottery.add(l),this.removeTeapotExtras(),this.currentShape==="teapot"&&(this.teapotExtras=Z(this.pottery,this.potteryMaterial,e*i,i,this.potteryProfile,this.heightOffsets)),this.updateControlsTarget((e+(this.heightOffsets.at(-1)??0))*i),this.persistSession()}frameWheel(){const t=window.innerHeight,s=window.innerWidth/t,e=window.innerWidth<=760&&s<1,o=e?(document.querySelector("#toolPanel")?.getBoundingClientRect().bottom||130)+12:0,i=document.querySelector(".left-toolbar [data-tool=undo]"),a=e?(i?.getBoundingClientRect().top||t-170)-12:t,r=Math.max(2,(e&&!w?1.94:1.7)/s,e?1.48*t/Math.max(140,a-o):0),l=e?r*((o+a)/t-1)-.22:0;Object.assign(this.camera,{left:-r*s,right:r*s,top:r+l,bottom:-r+l}),this.camera.updateProjectionMatrix()}frontView(){this.controls.enableDamping=!1,this.controls.update(),this.camera.position.set(0,this.controls.target.y,5.65),this.camera.zoom=1,this.camera.updateProjectionMatrix(),this.pottery.rotation.y=0,this.controls.update(),this.controls.enableDamping=!0}updateControlsTarget(t){if(this.controls){const s=this.pottery.position.y+t*.6;this.camera.position.y+=s-this.controls.target.y,this.controls.target.set(0,s,0),this.controls.update()}}removeTeapotExtras(){$(this.pottery,this.teapotExtras),this.teapotExtras=[]}setShape(t){p[t]&&(this.currentShape=t,this.history=[],this.initPotteryProfile(),this.updatePotteryMesh(),this.patternMesh&&(this.pottery.remove(this.patternMesh),this.patternMesh=null,this.currentPattern=null),this.showFeedback(`切换为${p[t].name}`))}setPotteryColor(t){this.currentColor=t;const s=m[t];s&&this.potteryMaterial&&(this.potteryMaterial.color.setHex(s.color),this.potteryMaterial.needsUpdate=!0),this.persistSession()}applyPattern(t){const s=J[t];if(!s)return;this.currentPattern=t,this.patternMesh&&(this.pottery.remove(this.patternMesh),this.patternMesh=null);const e=this.pottery.getObjectByName("potteryMesh");if(e?.geometry){const o=new Y({color:s.color,roughness:.9,metalness:0,transparent:!0,opacity:this.patternOpacity,side:G,depthWrite:!1});this.patternMesh=new u(e.geometry,o),this.patternMesh.scale.set(1.01,1.01,1.01),this.pottery.add(this.patternMesh)}this.showFeedback(`已应用：${s.name}`)}removePattern(){this.patternMesh&&(this.pottery.remove(this.patternMesh),this.patternMesh=null,this.currentPattern=null,this.showFeedback("已移除纹样"))}setPatternOpacity(t){if(this.patternOpacity=t,this.patternMesh){const s=this.patternMesh.material;s.opacity=t,s.needsUpdate=!0}}castToPottery(t,s){const e=this.renderer.domElement.getBoundingClientRect(),o=new L((t-e.left)/e.width*2-1,-((s-e.top)/e.height)*2+1);this.raycaster.setFromCamera(o,this.camera);const i=this.pottery.getObjectByName("potteryMesh");if(!i)return this.hasHitPottery=!1,!1;const a=this.raycaster.intersectObject(i,!1);if(a.length===0)return this.hasHitPottery=!1,!1;const r=a[0].point.y-this.pottery.position.y,l=p[this.currentShape].height,c=this.potteryProfile.map((n,d)=>(l*d/16+(this.heightOffsets[d]??0))*.7),h=c.findIndex(n=>n>=r);return this.hitProfileIndex=h<0?16:h===0?0:h-1+(r-c[h-1])/(c[h]-c[h-1]),this.hasHitPottery=!0,!0}modifyPottery(t,s){const e=this.mode==="sculpt"?(t-this.lastMouseX)*this.dragSide:s-this.lastMouseY;if(this.lastMouseX=t,this.lastMouseY=s,!e||!this.hasHitPottery)return;const o=e*this.sculptStrength*.16;this.mode==="sculpt"?this.applyAroundHit(o):this.mode==="lift"?this.applyHeightOffset(Math.abs(o)+.005):this.mode==="press"?this.applyHeightOffset(-(Math.abs(o)+.005)):this.mode==="smooth"&&this.applySmooth(Math.abs(o)),this.updatePotteryMesh()}applyAroundHit(t,s=0){const e=this.hitProfileIndex+s,o=this.sculptRange;for(let i=0;i<this.potteryProfile.length;i++){const a=Math.abs(i-e),r=R(a,o);this.potteryProfile[i]=Math.max(Math.min(.3,p[this.currentShape].profile[i]),Math.min(2.8,this.potteryProfile[i]+t*r))}}applyHeightOffset(t){const s=Math.round(this.hitProfileIndex),e=this.sculptRange,o=this.heightOffsets.length;for(let a=Math.max(0,s-e);a<=Math.min(o-1,s+e);a++){const r=Math.abs(a-s),l=Math.exp(-r*r/(e*e*.5));this.heightOffsets[a]+=t*l*.3}const i=p[this.currentShape].height/(o-1);this.heightOffsets[0]=0;for(let a=1;a<o;a++)this.heightOffsets[a]=Math.max(this.heightOffsets[a-1]-i*.96,this.heightOffsets[a])}applySmooth(t){if(t<=0)return;const s=Math.round(this.hitProfileIndex),e=this.sculptRange,o=Math.max(0,s-e),i=Math.min(this.potteryProfile.length-1,s+e),a=Math.min(6,Math.ceil(t*80));for(let r=0;r<a;r++)this.smoothProfile(o,i)}applyCut(){const t=this.potteryProfile.length-1,s=p[this.currentShape].height,e=this.heightOffsets.map((r,l)=>s*l/t+r),o=(r,l)=>{const c=Math.floor(l);return r[c]+(r[Math.min(c+1,t)]-r[c])*(l-c)},i=this.hitProfileIndex,a=o(e,i);if(a<s*.18||e[t]-a<s*.012){this.showFeedback("切线离底足或口沿太近，请往中间移");return}this.saveBackup(),this.potteryProfile=this.potteryProfile.map((r,l)=>o(this.potteryProfile,i*l/t)),this.heightOffsets=e.map((r,l)=>o(e,i*l/t)-s*l/t),this.updatePotteryMesh(),this.showFeedback("已切去上段 · Ctrl + Z 撤销")}smoothProfile(t,s){const e=[...this.potteryProfile];for(let o=t+1;o<s;o++)this.potteryProfile[o]=e[o-1]*.3+this.potteryProfile[o]*.4+this.potteryProfile[o+1]*.3}saveBackup(){this.history.push({profile:[...this.potteryProfile],offsets:[...this.heightOffsets]}),this.history.length>30&&this.history.shift()}undoPottery(){const t=this.history.pop();t&&(this.potteryProfile=t.profile,this.heightOffsets=t.offsets,this.updatePotteryMesh(),this.showFeedback("已撤销"))}resetPottery(){this.saveBackup(),this.initPotteryProfile(),this.updatePotteryMesh(),this.showFeedback("泥胚已重置")}setMode(t){this.onMouseUp(!1),this.mode=t,this.controls.enabled=t==="rotate",this.updateModeUI();const s={rotate:"拖动旋转 · F 正视",sculpt:"向内拖收窄，向外拖扩张 · 拖空白处旋转",lift:"拖动抬高局部",press:"拖动压低局部",smooth:"在凹凸处拖动，柔化轮廓",cut:"上下拖动金线，松手切去上段 · Esc 取消"};(window.innerWidth>760||t==="cut")&&this.showFeedback(s[t])}updateModeUI(){document.querySelectorAll(".mode-btn").forEach(t=>{const s=t.getAttribute("data-mode");t.classList.toggle("active",s===this.mode)})}setupLights(){this.scene.add(new j(16775408,.8));const t=new v(16770244,1.56);t.position.set(-4,6,5),t.castShadow=!0,t.shadow.mapSize.width=P().shadowMapSize,t.shadow.mapSize.height=P().shadowMapSize,t.shadow.camera.near=.5,t.shadow.camera.far=50,t.shadow.camera.left=-5,t.shadow.camera.right=5,t.shadow.camera.top=5,t.shadow.camera.bottom=-5,t.shadow.bias=-1e-4,t.shadow.radius=4,this.scene.add(t);const s=new v(15134975,.5);s.position.set(3,3,-2),this.scene.add(s);const e=new v(16777215,.7);e.position.set(0,8,0),this.scene.add(e);const o=new v(16768460,.4);o.position.set(0,-3,2),this.scene.add(o);const i=new X(16772829,.5,15);i.position.set(-2,2,4),this.scene.add(i)}setupControls(){this.controls=new N(this.camera,this.renderer.domElement),this.controls.enableDamping=!0,this.controls.enablePan=!1,this.controls.dampingFactor=.05,this.controls.minZoom=.65,this.controls.maxZoom=2.6,this.controls.maxPolarAngle=Math.PI*.85,this.controls.minPolarAngle=Math.PI*.15,this.updateControlsTarget((p[this.currentShape].height+(this.heightOffsets.at(-1)??0))*.7),this.controls.update()}bindEvents(){const t=this.renderer.domElement;this.controls.mouseButtons.RIGHT=_.ROTATE,t.addEventListener("pointerdown",e=>this.beginStroke(e),!0),t.addEventListener("pointermove",e=>this.moveStroke(e)),t.addEventListener("pointerup",e=>{e.pointerId===this.strokePointer&&this.onMouseUp()});const s=e=>{e.pointerId===this.strokePointer&&this.onMouseUp(!1)};t.addEventListener("pointercancel",s),t.addEventListener("lostpointercapture",s),t.addEventListener("pointerleave",()=>{this.isDragging||(this.highlightRing.visible=!1)}),document.addEventListener("keydown",e=>this.onKeyDown(e)),this.setupToolbarEvents(),this.renderUI(),this.frameWheel(),this.bindToolSettings(),this.bindClayPalette(),document.querySelectorAll(".shape-card").forEach(e=>e.classList.toggle("active",e.dataset.shape===this.currentShape)),b&&(this.setMode("sculpt"),this.container.querySelectorAll(".nav-btn").forEach(e=>e.href=S(e.dataset.href??"/")))}beginStroke(t){if(this.isDragging||!t.isPrimary)return;const s=this.mode==="rotate"||t.button!==0||!this.castToPottery(t.clientX,t.clientY);if(this.controls.enabled=s,s)return;this.strokePointer=t.pointerId,this.renderer.domElement.setPointerCapture(t.pointerId);const e=this.renderer.domElement.getBoundingClientRect();this.dragSide=t.clientX<e.left+e.width/2?-1:1,this.lastMouseX=t.clientX,this.lastMouseY=t.clientY,this.isDragging=!0,this.updateHighlightRing(),this.mode!=="cut"&&this.saveBackup()}moveStroke(t){if(!(this.mode==="rotate"||!t.isPrimary)){if(!this.isDragging){!t.buttons&&this.castToPottery(t.clientX,t.clientY)?this.updateHighlightRing():this.highlightRing.visible=!1;return}this.strokePointer===t.pointerId&&(this.mode==="cut"?this.previewCut(t.clientX,t.clientY):(this.modifyPottery(t.clientX,t.clientY),this.updateHighlightRing()))}}updateHighlightRing(){const s=(p[this.currentShape]?.height??1.7)*.7,e=this.potteryProfile.length,i=this.hitProfileIndex/(e-1)*s,a=Math.floor(this.hitProfileIndex),r=d=>K.lerp(d[a],d[Math.min(a+1,e-1)],this.hitProfileIndex-a),l=this.pottery.position.y+i+r(this.heightOffsets)*.7,c=r(this.potteryProfile)*.7+.015,h=Math.max(.4,this.sculptRange/3);this.highlightRing.position.set(0,l,0),this.highlightRing.scale.set(c/.15,c/.15,h);const n=this.highlightRing.material;n.depthTest=this.mode!=="cut",n.color.setHex(this.mode==="cut"?16768118:13149294),n.opacity=this.mode==="cut"?1:.45+Math.min(.45,this.sculptStrength*10),this.highlightRing.visible=!0}previewCut(t,s){this.castToPottery(t,s)?this.updateHighlightRing():this.highlightRing.visible=!1}onMouseUp(t=!0){t&&this.mode==="cut"&&this.isDragging&&this.highlightRing.visible&&this.applyCut(),this.strokePointer=null,this.isDragging=!1,this.controls.enabled=this.mode==="rotate",this.highlightRing.visible=!1}onKeyDown(t){if(!(document.querySelector("#toolSettings[open]")||t.target instanceof HTMLInputElement||t.isComposing)&&!((t.ctrlKey||t.metaKey)&&t.key.toLowerCase()!=="z"))switch(t.key.toLowerCase()){case",":document.querySelector("#toolSettings")?.showModal();break;case"1":case"2":case"3":case"4":case"5":case"6":this.container.querySelectorAll(".mode-btn")[Number(t.key)-1]?.click();break;case"escape":this.setMode("rotate");break;case"r":this.resetPottery();break;case"z":(t.ctrlKey||t.metaKey)&&(t.preventDefault(),this.onMouseUp(!1),this.undoPottery());break}}bindClayPalette(){const t=document.querySelector(".color-selector"),s=t.querySelector("#clayToggle"),e=i=>{s.setAttribute("aria-expanded",String(i)),t.classList.toggle("choosing",i)},o=()=>{for(const i of t.querySelectorAll(".color-btn")){const a=i.dataset.color===this.currentColor;i.classList.toggle("active",a),i.setAttribute("aria-pressed",String(a)),a&&s.style.setProperty("--clay",i.style.backgroundColor)}};o(),s.onclick=()=>e(!t.classList.contains("choosing")),document.addEventListener("pointerdown",i=>{i.target instanceof Node&&!t.contains(i.target)&&e(!1)}),document.addEventListener("click",i=>{i.target instanceof Element&&i.target.closest(".color-btn")&&(e(!1),requestAnimationFrame(o))}),t.addEventListener("keydown",i=>{i.key==="Escape"&&(e(!1),s.focus())})}bindToolSettings(){const t=document.querySelector("#toolSettings");t.querySelector("#mobileFront").addEventListener("click",()=>{this.frontView(),t.close()}),document.querySelector("#sculptSettings").addEventListener("click",()=>t.showModal()),this.container.querySelectorAll(".mode-btn").forEach((e,o)=>{const i=String(o+1);e.setAttribute("aria-keyshortcuts",i);const a=document.createElement("kbd");a.textContent=i,e.appendChild(a)});const s=t.querySelectorAll("input[type=range]");for(const e of s){const o="yyx_"+e.id;e.value=w?e.defaultValue:x.getItem(o)??e.defaultValue,w||e.addEventListener("input",()=>x.setItem(o,e.value)),e.dispatchEvent(new Event("input",{bubbles:!0}))}t.querySelector("#resetSettings").addEventListener("click",()=>{for(const e of s)e.value=e.defaultValue,e.dispatchEvent(new Event("input",{bubbles:!0}))})}setupToolbarEvents(){const t=s=>{const o=s.target.closest(".nav-btn");if(o){s.preventDefault(),s.stopPropagation(),s.stopImmediatePropagation();const i=S(o.getAttribute("data-href")??"");if(i){console.log("[nav] navigating to:",i);try{window.top&&window.top!==window.self?window.top.location.href=i:window.location.href=i}catch{window.location.href=i}return}}};document.addEventListener("click",t,!0),document.addEventListener("click",s=>{const e=s.target,o=e.closest(".tool-card");if(o){const n=o.getAttribute("data-tool");console.log("[toolbar] tool clicked:",n),n==="undo"?this.undoPottery():n==="front"&&this.frontView()}const i=e.closest(".shape-card");if(i){document.querySelectorAll(".shape-card").forEach(d=>d.classList.remove("active")),i.classList.add("active");const n=i.getAttribute("data-shape");n&&this.setShape(n)}const a=e.closest(".color-btn");if(a){document.querySelectorAll(".color-btn").forEach(d=>d.classList.remove("active")),a.classList.add("active");const n=a.getAttribute("data-color");if(n){this.setPotteryColor(n);const d=m[n];this.showFeedback(`切换为${d?.name||"泥土胚"}`)}}const r=e.closest(".mode-btn");if(r){const n=r.getAttribute("data-mode");n&&this.setMode(n)}const l=e.closest(".pattern-card");if(l){document.querySelectorAll(".pattern-card").forEach(d=>d.classList.remove("active")),l.classList.add("active");const n=l.getAttribute("data-pattern");n&&this.applyPattern(n)}if(e.closest("#glazeCloseBtn")&&this.toggleGlazePanel(),e.closest(".shape-toggle-btn")){const n=document.querySelector(".shape-panel");n&&n.classList.toggle("open");return}const h=document.querySelector(".shape-panel");if(h&&h.classList.contains("open")&&!h.contains(e)&&!e.closest(".shape-toggle-btn")&&h.classList.remove("open"),e.closest("#removePatternBtn")){this.removePattern(),document.querySelectorAll(".pattern-card").forEach(d=>d.classList.remove("active"));const n=document.getElementById("patternInfo");n&&(n.innerHTML='<span class="pattern-desc">选择一种纹样预览</span>')}},!0),this.container.addEventListener("input",s=>{const e=s.target;if(e.id==="opacitySlider"){const o=e,i=document.getElementById("opacityValue"),a=parseInt(o.value);i&&(i.textContent=a+"%"),this.setPatternOpacity(a/100)}else if(e.id==="rangeSlider"){const i=parseInt(e.value);this.sculptRange=i;const a=document.getElementById("rangeValue");a&&(a.textContent=String(i))}else if(e.id==="strengthSlider"){const i=parseInt(e.value);this.sculptStrength=i/1e3;const a=document.getElementById("strengthValue");a&&(a.textContent=this.sculptStrength.toFixed(3))}})}toggleGlazePanel(){const t=document.getElementById("glazePanel");t&&t.classList.toggle("visible")}renderUI(){const t=this.canvasContainer;this.container.innerHTML="",this.container.innerHTML=`
      <div class="flat-background"></div>
      <div class="decorative-corner top-left"></div>
      <div class="decorative-corner top-right"></div>

      <div class="top-bar">
        <div class="title-container"><span class="title-text">拉坯</span></div>
      </div>

      <!-- 左侧工具栏 -->
      <div class="left-toolbar">
        <div class="tool-card" data-tool="undo">
          <div class="tool-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7v6h6"/><path d="M3 13a9 9 0 1 0 3-7.7L3 7"/></svg>
          </div>
          <div class="tool-text"><span class="tool-name">撤销</span></div>
        </div>
        <button class="tool-card" type="button" id="sculptSettings" aria-haspopup="dialog" title="拉坯设置（,）">
          <div class="tool-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 7h5m5 0h8M3 17h9m5 0h4"/><circle cx="10.5" cy="7" r="2.5"/><circle cx="14.5" cy="17" r="2.5"/></svg>
          </div>
          <span class="tool-name">设置</span>
        </button>
        <div class="tool-divider"></div>
        <button class="tool-card" data-tool="front" title="回到正视图（F）" aria-keyshortcuts="F">
          <div class="tool-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5"/><circle cx="12" cy="12" r="4"/><path d="M3 12h18"/><path d="M8 12h8"/></svg>
          </div>
          <div class="tool-text"><span class="tool-name">正视</span></div>
        </button>
        <a class="tool-card nav-btn" data-href="./glaze.html" href="./glaze.html" target="_top">
          <div class="tool-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 3v18"/><path d="M3 12h18"/><circle cx="12" cy="12" r="4"/></svg>
          </div>
          <div class="tool-text"><span class="tool-name">上釉</span></div>
        </a>
        <a class="tool-card nav-btn" data-href="./kiln.html" href="./kiln.html" target="_top">
          <div class="tool-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 3h8l2 6-4 2-4-2 2-6z"/><path d="M12 11v6"/><path d="M8 21h8"/><path d="M10 17h4"/></svg>
          </div>
          <div class="tool-text"><span class="tool-name">成品</span></div>
        </a>
        <a class="tool-card nav-btn" data-href="./archive.html" href="./archive.html" target="_top">
          <div class="tool-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16v4H4z"/><path d="M6 8v10a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/></svg>
          </div>
          <div class="tool-text"><span class="tool-name">窑藏</span></div>
        </a>
      </div>

      <!-- 右侧形状选择 -->
      <div class="right-toolbar" id="rightToolbar">
        <button class="shape-toggle-btn" id="shapeToggle" title="选择器型">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3l8 6v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9l8-6z"/></svg>
        </button>
        <div class="shape-panel" id="shapePanel">
          <div class="shape-card active" data-shape="bottle">
            <div class="shape-icon">
              <svg viewBox="0 0 36 50" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M14 2h8v3c0 3-1 5-2 7l-1 2v2c3 1 6 5 6 10v10c0 4-3 8-7 8h-2c-4 0-7-4-7-8V26c0-5 3-9 6-10v-2l-1-2c-1-2-2-4-2-7V2z"/>
              </svg>
            </div>
            <span class="shape-text">瓶子</span>
          </div>
        <div class="shape-card" data-shape="bowl">
          <div class="shape-icon">
            <svg viewBox="0 0 36 50" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M4 18c0 14 6 22 14 22s14-8 14-22"/>
              <ellipse cx="18" cy="18" rx="14" ry="5"/>
              <path d="M12 38c0 2 3 4 6 4s6-2 6-4"/>
            </svg>
          </div>
          <span class="shape-text">碗</span>
        </div>
        <div class="shape-card" data-shape="cup">
          <div class="shape-icon">
            <svg viewBox="0 0 36 50" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M8 8h16l-2 32H10L8 8z"/>
              <ellipse cx="16" cy="8" rx="8" ry="3"/>
              <path d="M24 12c4 0 6 3 6 6s-2 6-6 6"/>
              <path d="M10 44h12"/>
            </svg>
          </div>
          <span class="shape-text">杯子</span>
        </div>
        <div class="shape-card" data-shape="teapot">
          <div class="shape-icon">
            <svg viewBox="0 0 48 50" fill="none" stroke="currentColor" stroke-width="1.5">
              <ellipse cx="22" cy="30" rx="12" ry="9"/>
              <ellipse cx="22" cy="18" rx="7" ry="2.5"/>
              <path d="M17 18v-3c0-2 2-3 5-3s5 1 5 3v3"/>
              <circle cx="22" cy="10" r="2.5"/>
              <path d="M34 26c5 0 8 3 8 7s-3 7-8 7"/>
              <path d="M10 28c-4 0-6 2-6 5s2 5 6 5"/>
            </svg>
          </div>
          <span class="shape-text">茶壶</span>
        </div>
        <div class="shape-card" data-shape="sculpture">
          <div class="shape-icon">
            <svg viewBox="0 0 36 50" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M14 44c-2-1-3-3-3-5 0-3 2-5 3-8 1-3 0-5-1-7s-2-5-1-8c1-4 4-6 4-9 0-2-1-4-2-5"/>
              <path d="M22 44c2-1 3-3 3-5 0-3-2-5-3-8-1-3 0-5 1-7s2-5 1-8c-1-4-4-6-4-9 0-2 1-4 2-5"/>
              <ellipse cx="18" cy="20" rx="8" ry="6"/>
              <ellipse cx="18" cy="38" rx="10" ry="6"/>
            </svg>
          </div>
          <span class="shape-text">葫芦瓶</span>
        </div>
        </div>
      </div>

      <!-- 陶艺颜色选择 -->
      <div class="color-selector">
        <span class="color-label">泥料</span>
        <button type="button" id="clayToggle" aria-controls="clayMenu" aria-expanded="false">泥色</button>
        <div class="color-options" id="clayMenu">
          <button class="color-btn active" data-color="clay1" style="background: #885342" title="陶艺粘土"></button>
          <button class="color-btn" data-color="clay2" style="background: #965A3E" title="混合辣味"></button>
          <button class="color-btn" data-color="clay3" style="background: #81613C" title="椰子色"></button>
          <button class="color-btn" data-color="clay4" style="background: #86483C" title="郊狼棕"></button>
          <button class="color-btn" data-color="clay5" style="background: #8C472F" title="铁石色"></button>
          <button class="color-btn" data-color="clay6" style="background: #9E5B40" title="骡鹿色"></button>
          <button class="color-btn" data-color="clay7" style="background: #954535" title="乌贼皮"></button>
          <button class="color-btn" data-color="clay8" style="background: #826644" title="栗色"></button>
          <button class="color-btn" data-color="clay9" style="background: #8B5F4D" title="生棕褐"></button>
          <button class="color-btn" data-color="clay10" style="background: #944747" title="赤褐色"></button>
          <button class="color-btn" data-color="clay11" style="background: #8D3F3F" title="铜锈色"></button>
        </div>
      </div>

      <!-- 雕刻工具盘（模式 + 参数） -->
      <div class="tool-panel" id="toolPanel">
        <div class="mode-bar" id="modeBar">
          <button class="mode-btn active" data-mode="rotate" title="旋转视角（按 1）">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 12a9 9 0 1 1-3.6-7.2"/><path d="M21 3v6h-6"/></svg>
            <span>旋转</span>
          </button>
          <button class="mode-btn" data-mode="sculpt" title="捏塑 · 向内收窄，向外扩张（按 2）">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 12h20M7 7l-5 5 5 5M17 7l5 5-5 5"/></svg>
            <span>捏塑</span>
          </button>
          <button class="mode-btn" data-mode="lift" title="提口：把命中区往上抬（按 3）">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 4v16"/><path d="M6 10l6-6 6 6"/></svg>
            <span>提口</span>
          </button>
          <button class="mode-btn" data-mode="press" title="按压：把命中区往下压（按 4）">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 20V4"/><path d="M6 14l6 6 6-6"/></svg>
            <span>按压</span>
          </button>
          <button class="mode-btn" data-mode="smooth" title="抚平：让点击处趋于平滑（按 5）">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 14c3-3 6-3 9 0s6 3 9 0"/><path d="M3 19h18" stroke-dasharray="2 2"/></svg>
            <span>抚平</span>
          </button>
          <button class="mode-btn" data-mode="cut" title="拖动金线，松手切去上段（按 6）">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 6l12 12"/><path d="M18 6L6 18"/><path d="M4 4l4 0"/><path d="M16 4l4 0"/></svg>
            <span>切割</span>
          </button>
        </div>
        <div id="feedbackTip" role="status" hidden></div>
      </div>
      <dialog id="toolSettings" aria-labelledby="settingsTitle">
        <form method="dialog">
          <header class="flex items-center justify-between"><h2 id="settingsTitle">拉坯设置</h2><button aria-label="关闭设置">×</button></header>
          <p>范围决定一次能捏动多宽，力度决定拖动时泥坯变形多少。</p>
        <div class="tool-params">
          <div class="param-row">
            <span class="param-label">范围</span>
            <input type="range" min="1" max="6" step="1" value="3" class="param-slider" id="rangeSlider" aria-label="范围" />
            <span class="param-value" id="rangeValue">3</span>
          </div>
          <div class="param-row">
            <span class="param-label">力度</span>
            <input type="range" min="5" max="80" step="5" value="20" class="param-slider" id="strengthSlider" aria-label="力度" />
            <span class="param-value" id="strengthValue">0.020</span>
          </div>
        </div>
          <section class="touch-guide">
            <div><strong>触屏手势</strong><button type="button" id="mobileFront">回到正视</button></div>
            <p>旋转&emsp;滑动空白处，双指缩放。</p>
            <p>捏塑&emsp;按住坯身，向内收、向外扩。</p>
            <p>提口&emsp;选中后向上滑，抬高局部。</p>
            <p>按压&emsp;选中后向下滑，压低局部。</p>
          </section>
          <div class="keyboard-help">1–6 切换工具  右键旋转  F 正视  R 重置坯体  Ctrl + Z 撤销</div>
          <footer class="flex items-center justify-between"><button id="resetSettings" type="button">恢复默认</button><button class="done">完成</button></footer>
        </form>
      </dialog>
      <!-- 上釉面板 -->
      <div class="glaze-panel" id="glazePanel">
        <div class="glaze-header">
          <span class="glaze-title">非遗纹样库</span>
          <button class="glaze-close" id="glazeCloseBtn">&times;</button>
        </div>
        <div class="pattern-grid" id="patternGrid">
          <div class="pattern-card" data-pattern="classic1"><div class="pattern-preview" style="background: #2A2A2A"></div><span class="pattern-name">缠枝莲纹</span></div>
          <div class="pattern-card" data-pattern="classic2"><div class="pattern-preview" style="background: #1A3A5C"></div><span class="pattern-name">青花龙纹</span></div>
          <div class="pattern-card" data-pattern="classic3"><div class="pattern-preview" style="background: #8B4513"></div><span class="pattern-name">牡丹纹</span></div>
          <div class="pattern-card" data-pattern="classic4"><div class="pattern-preview" style="background: #4A6FA5"></div><span class="pattern-name">云纹</span></div>
          <div class="pattern-card" data-pattern="classic5"><div class="pattern-preview" style="background: #3D5A4C"></div><span class="pattern-name">山水纹</span></div>
          <div class="pattern-card" data-pattern="classic6"><div class="pattern-preview" style="background: #1E4D6B"></div><span class="pattern-name">鱼纹</span></div>
          <div class="pattern-card" data-pattern="modern1"><div class="pattern-preview" style="background: #4A4A4A"></div><span class="pattern-name">现代几何</span></div>
          <div class="pattern-card" data-pattern="modern2"><div class="pattern-preview" style="background: #6B5B4F"></div><span class="pattern-name">抽象线条</span></div>
        </div>
        <div class="glaze-controls">
          <div class="opacity-control">
            <span class="opacity-label">透明度</span>
            <input type="range" id="opacitySlider" min="20" max="100" value="70" class="opacity-slider">
            <span class="opacity-value" id="opacityValue">70%</span>
          </div>
          <button class="glaze-btn remove" id="removePatternBtn">移除纹样</button>
        </div>
        <div class="pattern-info" id="patternInfo">
          <span class="pattern-desc">选择一种纹样预览</span>
        </div>
      </div>


    `,this.container.appendChild(t),this.container.querySelectorAll(".shape-card").forEach(e=>e.classList.toggle("active",e.dataset.shape===this.currentShape));const s=document.querySelector(".loading-overlay");s&&s.classList.add("hidden")}showFeedback(t){const s=document.querySelector("#feedbackTip");s&&(clearTimeout(this.tipTimer),s.textContent=t,s.hidden=!1,this.tipTimer=window.setTimeout(()=>{s.hidden=this.mode!=="cut",s.hidden||(s.textContent="上下拖动金线，松手切去上段 · Esc 取消")},2100))}onWindowResize(){this.frameWheel(),this.renderer.setSize(window.innerWidth,window.innerHeight)}animate(){requestAnimationFrame(()=>this.animate()),this.controls.update(),this.renderer.render(this.scene,this.camera)}}document.addEventListener("DOMContentLoaded",()=>{new Q});
