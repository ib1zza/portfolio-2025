(() => {
  "use strict";
  const get = id => document.getElementById(id);
  const pane = get("pane"), view = get("city"), detail = get("detail");
  const ctx = view.getContext("2d", { alpha: false });
  const [sky, ...prints] = get("works").querySelectorAll("img");
  const count = prints.length;
  const number = n => String(n).padStart(2, "0");
  const wrap = n => (n % count + count) % count;
  const nav = get("track"), ride = get("ride");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const embedded = window.parent !== window && location.protocol === "about:";
  const bell = (type, index) => {
    if (embedded) window.parent.postMessage({ nightLine:type, index }, "*");
  };

  let index = 0, pos = 0, flight, grab, raf, timer;
  let playing = false, closeup = false, ready = false, active = true;
  const stations = [];
  const step = 796;
  let span = 820;
  const white = "#fff", black = "#000";
  function rect(x,y,w,h,ink=black) {
    ctx.fillStyle = ink;
    ctx.fillRect(x,y,w,h);
  }
  function platform() {
    rect(0,383,span,65);
    const offset = Math.round(pos * step);
    for(let x=-(offset % 40)-40;x<span;x+=40){
      rect(x,332,5,50);
      rect(x+1,333,1,47,white);
      rect(x-1,326,7,9);
      rect(x,327,3,2,white);
      rect(x+2,324,2,2);
      for(let d=0;d<18;d++){
        rect(x+4+d,343+d*2,2,3);
        rect(x+39-d,343+d*2,2,3);
      }
    }
    rect(0,332,span,6);rect(0,333,span,1,white);
    rect(0,378,span,6);rect(0,378,span,1,white);
    rect(0,383,span,2,white);
    rect(0,392,span,1,white);
    for(let x=-(offset % 84)-84;x<span;x+=84) {
      rect(x,385,1,7,white);
      for(let i=0;i<8;i++) rect(x+8-i*2,393+i*2,2,2,white);
      rect(x-30,415,82,1,white);
    }
    rect(0,409,span,3,white);
    rect(0,421,span,1,white);
    rect(0,439,span,2,white);
  }

  function lamp(cx) {
    const x = Math.round(cx);
    ctx.save();
    ctx.translate(x,0);
    rect(-4,144,9,243);
    rect(-2,165,1,200,white);
    rect(-8,370,17,18);rect(-9,387,19,3);
    rect(-6,373,1,14,white);
    rect(-13,107,27,42);rect(-16,104,33,5);
    for(let j=0;j<14;j++){
      rect(-15+j,104-j,31-j*2,1);
      rect(-9+j,105-j,1,1,white);
    }
    rect(-1,86,3,11);rect(-4,88,9,2);
    rect(-17,106,35,1,white);
    rect(-11,111,10,35,white);rect(2,111,9,35,white);
    rect(-14,144,29,4);rect(-8,150,17,3);rect(-6,154,13,4);
    for(let i=0;i<8;i++){
      rect(-18-i,78-i*4,1,3,white);rect(18+i,78-i*4,1,3,white);
      rect(-42-i*3,125,2,1,white);rect(42+i*3,125,2,1,white);
    }
    ctx.restore();
  }

  function poster(cx,n){
    const photo=prints[n];
    const ratio = Math.min(290/photo.naturalWidth,306/photo.naturalHeight);
    const w=Math.min(290,Math.max(1,Math.round(photo.naturalWidth*ratio)));
    const h=Math.min(306,Math.max(1,Math.round(photo.naturalHeight*ratio)));
    const width=Math.max(132,w+24), x=-Math.floor(width/2);
    ctx.save();ctx.translate(Math.round(cx),0);
    for(const dx of [x+14,x+width-24]){
      rect(dx,320,11,69);rect(dx+1,331,2,54,white);rect(dx-3,387,16,5);
    }
    const top=197-Math.floor(h/2)-11;
    const bottom=top+h+22;
    rect(x-5,top-5,width+10,h+34);rect(x-2,top-2,width+4,h+26,white);
    rect(x,top,width,h+22);rect(x+3,top+3,width-6,h+16,white);
    rect(x-8,top-11,width+16,7);rect(x-5,top-10,width+10,1,white);
    rect(x-7,bottom+4,width+14,6);rect(x-5,bottom+5,width+10,1,white);
    ctx.drawImage(photo,-Math.floor(w/2),top+11,w,h);
    for(const side of [x+7,x+width-9]){
      rect(side,top+6,2,2);rect(side,bottom-7,2,2);
    }
    ctx.restore();
  }

  function paint() {
    if(!ready || closeup) return;
    ctx.imageSmoothingEnabled=false;
    const extra = view.height-448;
    const rise=Math.floor(extra*.28);
    const horizon=Math.round(pos*243+Math.min((820-span)/2,26));
    rect(0,0,span,view.height);
    if(rise){
      for(let i=0;i<36;i++){
        const sx=(((i*i*59+123-horizon)%650)+650)%650;
        const sy=(i*i*401+7)%131;
        if(sy>=rise)continue;
        rect(sx,sy,2,2,white);
        if(i%5===0){rect(sx+1,sy-4,1,10,white);rect(sx-3,sy+1,9,1,white)}
      }
    }
    for(let x=-((horizon%sky.naturalWidth)+sky.naturalWidth)%sky.naturalWidth;x<span;x+=sky.naturalWidth){
      ctx.drawImage(sky,x,rise);
      for(let y=rise+448;y<383+extra;y+=64)
        ctx.drawImage(sky,0,384,sky.naturalWidth,64,x,y,sky.naturalWidth,64);
    }
    ctx.save();
    ctx.translate(0,extra);
    platform();
    const origin=span/2;
    for(let stop=Math.floor(pos)-1;stop<=Math.ceil(pos)+1;stop++){
      const x=origin+(stop-pos)*step;
      if(x>-180&&x<span+180) poster(x,wrap(stop));
      if(x+283>-80&&x+283<span+80) lamp(x+283);
    }
    ctx.restore();
  }

  function size(){
    const width=pane.clientWidth;
    const height=pane.clientHeight;
    if(!width||!height) return;
    span=Math.max(488,Math.min(1400,Math.round(448*width/height)));
    view.width=span;
    view.height=Math.min(1100,Math.max(448,Math.round(span*height/width)));
    view.style.objectFit="contain";
    paint();
  }
  function select(){
    for(const [i,button] of stations.entries()){
      if(i===index) button.setAttribute("aria-current","step");
      else button.removeAttribute("aria-current");
      button.setAttribute("aria-label","Print "+number(i+1)+(prints[i].alt?" · "+prints[i].alt:""));
    }
    get("plate").textContent=closeup?"":prints[index].alt;
    get("counter").textContent=number(index+1)+" / "+number(count);
    pane.setAttribute("aria-label",(closeup?"Return to the tram":"View print "+number(index+1))+
      (prints[index].alt?" · "+prints[index].alt:""));
    pane.setAttribute("aria-pressed",String(closeup));
    detail.hidden=!closeup;
    view.hidden=closeup;
    if(closeup){
      detail.src=prints[index].src;
      detail.alt=prints[index].alt;
    }
  }

  function run(){
    clearTimeout(timer);
    ride.setAttribute("aria-pressed",String(playing));
    ride.textContent=playing?"Stop":"Ride";
    if(playing&&ready&&active&&!document.hidden&&!flight){
      timer=setTimeout(()=>move(1),3100);
    }
  }
  function halt(){
    playing=false;
    run();
  }
  function settle(){
    pos=flight.to;
    flight=null;
    paint();
    select();
    run();
  }
  function animate(now){
    if(!flight) return;
    if(!active||document.hidden||motion.matches){settle();return}
    const t=Math.max(0,Math.min(1,(now-flight.start)/flight.duration));
    if(t===1){settle();return}
    pos=flight.from+(flight.to-flight.from)*t*t*(3-2*t);
    paint();
    raf=requestAnimationFrame(animate);
  }
  function go(destination,short=false){
    if(!ready) return;
    cancelAnimationFrame(raf);
    clearTimeout(timer);
    const next=wrap(destination);
    if(index!==next){
      index=next;
      bell("station",index);
      select();
    }
    const duration=short?420:Math.min(1900,940+Math.abs(pos-destination)*215);
    flight={from:pos,to:destination,start:performance.now(),duration};
    get("plate").textContent="";
    if(closeup||motion.matches||pos===destination) settle();
    else raf=requestAnimationFrame(animate);
  }
  function move(delta){
    go((flight?.to??Math.round(pos))+delta);
  }
  function jump(i){
    const target=flight?.to??Math.round(pos);
    const next=wrap(i-wrap(target));
    go(target+(next>count/2?next-count:next));
  }
  function inspect(){
    if(!ready) return;
    halt();
    if(flight) settle();
    closeup=!closeup;
    select();
    paint();
  }
  function interrupt(){
    if(flight){cancelAnimationFrame(raf);settle()}
    run();
  }
  function arrow(n){
    halt();
    move(n);
  }

  for(let i=0;i<count;i++){
    const li=document.createElement("li"), button=document.createElement("button");
    button.type="button";
    button.onclick=()=>{halt();jump(i)};
    li.append(button);nav.append(li);stations.push(button);
  }
  get("back").onclick=()=>arrow(-1);
  get("next").onclick=()=>arrow(1);
  ride.onclick=()=>{
    if(!ready) return;
    if(playing){halt();return}
    if(closeup) inspect();
    playing=true;
    run();
    move(1);
  };

  let moved=false;
  pane.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||!ready) return;
    moved=false;
    if(closeup) return;
    halt();
    const start=flight?.to??Math.round(pos);
    cancelAnimationFrame(raf);
    flight=null;
    grab={x:e.clientX,from:pos,to:start,id:e.pointerId};
    pane.setPointerCapture(e.pointerId);
  };
  pane.onpointermove=e=>{
    if(!grab||e.pointerId!==grab.id) return;
    const distance=e.clientX-grab.x;
    if(!moved&&Math.abs(distance)<5) return;
    moved=true;
    get("plate").textContent="";
    pos=grab.from-distance/Math.max(165,pane.clientWidth*.68);
    paint();
  };
  function release(e){
    if(!grab||e.pointerId!==grab.id) return;
    const distance=e.clientX-grab.x;
    const {from,to}=grab;
    grab=null;
    if(e.type==="pointerup"&&moved){
      const offset=pos-from;
      go(Math.round(from)+(Math.abs(distance)<24?0:Math.round(offset)||-Math.sign(distance)),true);
    }else go(to,true);
  }
  pane.onpointerup=release;
  pane.onlostpointercapture=release;
  pane.onclick=e=>{
    if(moved&&e.detail){moved=false;return}
    inspect();
  };
  document.addEventListener("keydown",e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||grab) return;
    switch(e.key){
      case "ArrowLeft":arrow(-1);break;
      case "ArrowRight":arrow(1);break;
      case "Home":halt();jump(0);break;
      case "End":halt();jump(count-1);break;
      case "Escape":
        if(closeup)inspect();
        else if(playing)halt();
        else bell("close",index);
        break;
      case " ":
        if(e.target.closest?.("button"))return;
        ride.click();break;
      case "Enter":
        if(e.target.closest?.("button"))return;
        inspect();break;
      default:return;
    }
    e.preventDefault();
  });

  if(embedded){
    window.addEventListener("message",e=>{
      const data=e.data;
      if(e.source!==window.parent)return;
      if(data?.nightLine==="caption"){
        halt();
        if(flight) interrupt();
        window.parent.postMessage({nightLine:"caption",id:data.id,index},"*");
        return;
      }
      if(data?.nightLine!=="editor")return;
      active=!!data.active;
      if(typeof data.title==="string"){
        document.title=get("headline").textContent=data.title.trim()||"Night Line";
      }
      if(Array.isArray(data.captions)){
        prints.forEach((photo,i)=>{photo.alt=String(data.captions[i]||"").trim()});
      }
      if(data.writing) {
        halt();
        if(flight) interrupt();
      }
      if(!active)interrupt();
      else if(!flight)run();
      select();
    });
  }
  new ResizeObserver(size).observe(pane);
  motion.addEventListener("change",()=>{if(motion.matches)halt();interrupt()});
  document.addEventListener("visibilitychange",interrupt);
  window.addEventListener("pagehide",()=>{clearTimeout(timer);cancelAnimationFrame(raf)});
  window.addEventListener("pageshow",interrupt);
  Promise.all([sky,...prints].map(img=>img.decode())).then(()=>{
    ready=true;
    get("status").hidden=true;
    select();
    size();
    run();
    bell("ready",0);
    if(!motion.matches&&!document.hidden&&active){
      pos=-.37;
      paint();
      go(0);
    }
  }).catch(()=>{
    get("status").textContent="The prints could not be loaded. Open the complete HTML file in a browser.";
  });
})();
