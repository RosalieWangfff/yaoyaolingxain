import{e as _}from"./english-hx3pGvBk.js";import{g as o,o as L,i as x,q as f,t as T,l as y,v as b,w as N,s as k,x as E,y as q,z as H,r as M,A as J}from"./order-model-BP2fBgHe.js";import{b as I}from"./finishes-DwzzYL7p.js";import{m as S}from"./order-model-CigEvvmL.js";const A=1,u=new URLSearchParams(location.search).get("order"),m=o?T:y,h=o?"yyx_booth_piece":u&&L.some(t=>t.pattern.id===u)&&x().unlocked.includes(u)?"yyx_order_"+u:"yyx_current_session",w="yyx_archive",R=50;function G(t){if(o&&!f())return;const e=g(),a={version:A,profile:e?.profile??[],shape:e?.shape??"bottle",color:e?.color??"clay1",bands:e?.bands,heightOffsets:e?.heightOffsets,glazeBaseId:e?.glazeBaseId,...t};try{m.setItem(h,JSON.stringify(a))}catch(n){console.warn("[session] save failed:",n)}}function g(){try{if(o&&!f())return null;const t=m.getItem(h);if(!t)return null;const e=JSON.parse(t);return e.version!==A?(m.removeItem(h),null):e}catch{return null}}function D(){try{m.removeItem(h)}catch{}}function X(t){const e={...t,id:`yyx_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,createdAt:Date.now()},a=C();for(a.push(e);a.length>R;)a.shift();try{y.setItem(w,JSON.stringify(a))}catch(n){console.warn("[archive] save failed:",n)}return e}function C(){try{const t=y.getItem(w);return t?JSON.parse(t):[]}catch{return[]}}function Q(t){const e=C().filter(a=>a.id!==t);try{y.setItem(w,JSON.stringify(e))}catch{}}const B=new URLSearchParams(location.search).get("order"),p=L.find(t=>t.pattern.id===B&&x().unlocked.includes(t.pattern.id));function d(t){return o&&["/","./index.html","./archive.html","./index.html#orders","./index.html#book"].includes(t)?b:p&&["./wheel.html","./glaze.html","./kiln.html"].includes(t)?t+"?order="+p.pattern.id+(E?"&booth="+E:""):t}function P(){if(o){if(!f()){location.replace(b);return}document.body.classList.add("booth-round");const e=document.createElement("button");e.id="resetRound",e.textContent="换人重开",e.onclick=()=>{(document.querySelector(".receipt")||confirm("结束本局，返回展位？未登记的分数不保留。"))&&N()},document.querySelector(".atelier-stages").append(e),document.querySelector(".atelier-brand").ariaLabel="返回展位",document.addEventListener("click",a=>{a.target instanceof Element&&a.target.closest("a")?.getAttribute("href")===b&&(a.preventDefault(),e.click())},!0)}const t=p;if(t){if(document.body.classList.add("on-order"),!location.pathname.endsWith("wheel.html")&&!g()?.profile.length){location.replace(d("./wheel.html"));return}if(window.addEventListener("pageshow",e=>{e.persisted&&location.reload()}),!location.pathname.endsWith("kiln.html")){const e=document.createElement("aside");e.className="sample-card",e.innerHTML=k(t)+'<button class="sample-toggle" type="button" aria-expanded="false" aria-label="放大顾客样图">样图</button><a href="./index.html#orders">回委托簿</a>',o&&e.querySelector("a")?.remove(),document.body.append(e),S(e,t);const a=e.querySelector(".sample-toggle"),n=r=>{e.classList.toggle("expanded",r),a.setAttribute("aria-expanded",String(r)),a.ariaLabel=r?"收起顾客样图":"放大顾客样图",a.textContent=r?"收起":"样图";const s=e.querySelector("canvas");s&&(s.tabIndex=r?0:-1)};n(!1),a.onclick=()=>n(!e.classList.contains("expanded")),document.addEventListener("keydown",r=>{r.key==="Escape"&&e.classList.contains("expanded")&&(r.stopImmediatePropagation(),n(!1))},!0)}document.querySelectorAll("a[href]").forEach(e=>{const a=e.getAttribute("href");e.setAttribute("href",d(a))})}}function U(t,e,a,n){const r=q(t,e),s=document.createElement("dialog");return s.className="receipt delivery",s.setAttribute("aria-labelledby","deliveryTitle"),s.innerHTML=`
    <div class="delivery-glaze">
      <strong data-grade="${a.rarity}">${a.rarity} · ${I[a.rarity]}</strong>
      <span>${a.glazeName}</span>
      ${n?'<a href="./archive.html">已入窑藏 ›</a>':'<span role="status">未能保存</span>'}
    </div>
    <header><h2 id="deliveryTitle">${r.accepted?"委托已完成":"委托待续"}</h2><b>${t.title}</b></header>
    <p aria-live="polite"></p>
    <div class="delivery-actions">
      <button class="inspect">看窑变</button>
      ${r.accepted?`<button class="primary deliver">领取 ${r.coins} 铜钱</button>`:`<a href="./index.html">返回陶坊</a>
           <a class="primary" href="${d("./wheel.html")}">再次制作</a>`}
    </div>`,s.dataset.accepted=String(r.accepted),s.querySelector(".deliver")?.addEventListener("click",()=>{const l=s.querySelector("p");if(JSON.stringify(g())!==JSON.stringify(e)||!J(t,e)){l.textContent="委托已变更，请回委托簿确认。",s.querySelector(".deliver").outerHTML='<a class="primary" href="./index.html#orders">回委托簿</a>';return}D();const i=x().coins;l.textContent="收到 "+r.coins+" 铜钱 · 现有 "+i+" 铜钱",s.querySelector(".deliver").outerHTML='<a href="./index.html#book">纹样图鉴</a><a class="primary" href="./index.html#orders">下一单</a>',s.querySelector(".primary").focus({preventScroll:!0})}),s}function Z(t,e,a=!1){const n=p;if(!n)return;const r=o?document.createElement("dialog"):U(n,t,e,a);if(o){const l=q(n,t);r.className="commission receipt",r.innerHTML=`<h2>${n.title} · ${l.score} 分</h2>
    <div class="fired-label">${e.glazeName} · ${e.rarity} ${I[e.rarity]}</div>
    ${k(n,"receipt")}
    <p>${l.accepted?"达标 · 可登记成绩":"未达标 · 仍可登记"}</p>
    <a href="${d("./wheel.html")}">继续修坯</a> <a href="${d("./glaze.html")}">调整纹样</a>
    <button class="inspect">查看窑变</button>`;const i=document.createElement("form");i.className="sign-score",i.innerHTML='<select aria-label="匠人称号"><option>青瓷匠</option><option>云纹匠</option><option>描金匠</option><option>白瓷匠</option></select><button type="submit">登记成绩</button>';const c=document.createElement("button");c.type="button",c.className="next-round",c.textContent="下一位",c.onclick=N,r.querySelector("p").after(i),r.append(c),i.onsubmit=O=>{if(O.preventDefault(),!f()||JSON.stringify(g())!==JSON.stringify(t)){i.textContent="本局已变更，请重新开窑";return}try{const v=H(i.querySelector("select").value,l.score,e.glazeName);if(!v)return;i.textContent=v<=10?"今日第 "+v+" 名 · "+l.score+" 分":"本局 "+l.score+" 分 · 未进入前十",r.querySelectorAll("a").forEach(z=>z.remove()),c.textContent="下一位 · 返回展位",c.focus(),M()}catch{i.textContent="无法写入本机榜单，本局得分 "+l.score}}}document.body.append(r);const s=document.querySelector("#reFireBtn");s.textContent="委托结算",s.addEventListener("click",l=>{l.stopImmediatePropagation(),r.show(),r.scrollTop=0,o&&S(r,n)},!0),r.querySelector(".inspect")?.addEventListener("click",()=>r.close()),r.show(),r.scrollTop=0,o&&S(r,n)}const V=[{id:"shape",numeral:"壹",label:"拉坯",href:"./wheel.html"},{id:"glaze",numeral:"贰",label:"上釉",href:"./glaze.html"},{id:"kiln",numeral:"叁",label:"开窑",href:"./kiln.html"},{id:"archive",numeral:"肆",label:"窑藏",href:"./archive.html"}];function F(t){return t.includes("glaze")?"glaze":t.includes("kiln")?"kiln":t.includes("archive")||t.includes("showcase")?"archive":"shape"}function $(){if(document.querySelector(".atelier-chrome"))return;const t=F(window.location.pathname);if(document.body.dataset.stage=t,!o&&(t==="shape"||t==="glaze")){const a=document.createElement("link");a.rel="stylesheet",a.href="https://fonts.googleapis.cn/css2?family=Noto+Serif+SC:wght@400;500;600;700&display=swap",document.head.append(a)}const e=document.createElement("div");e.className="atelier-chrome",e.innerHTML=`
    <div class="atelier-atmosphere" aria-hidden="true"></div>
    <a class="atelier-brand" href="./index.html" aria-label="窑窑领先，返回陶坊">
      <span class="atelier-seal" aria-hidden="true">窑</span>
      <span class="atelier-brand-copy">
        <strong>窑窑领先</strong>
        <small>数字陶瓷工坊</small>
      </span>
    </a>
    <nav class="atelier-stages" aria-label="制瓷工序">
      <span class="atelier-stages-title">制瓷四序</span>
      <ol>
        ${V.map(a=>`
          <li>
            <a href="${a.href}" ${a.id===t?'aria-current="page"':""}>
              <span class="stage-numeral">${a.numeral}</span>
              <span class="stage-name">${a.label}</span>
            </a>
          </li>
        `).join("")}
      </ol>
    </nav>
    <div class="atelier-edition" aria-hidden="true">景德镇意象 · 数字实验窑</div>
  `,document.body.appendChild(e),P()}document.readyState==="loading"?document.addEventListener("DOMContentLoaded",$,{once:!0}):$();o||_();export{p as a,d as b,Z as c,X as d,C as e,D as f,Q as g,g as l,G as s};
