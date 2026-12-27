/* Faqja punon edhe pa këtë skedar: tekstet, fotot dhe gjuhët janë në HTML dhe CSS.
   Këtu: gjuha e ruajtur, "hapur tani", zemrat dhe lëvizjet e vogla. */
{
const PHONE='38344723453';
const $=id=>document.getElementById(id), all=s=>[...document.querySelectorAll(s)];
const LANGS=['sq','de','en'];
const calm=matchMedia('(prefers-reduced-motion: reduce)');
const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};

/* ---------- Tekstet që varen nga gjendja ---------- */
const TXT={
  sq:{title:document.title,open:'Hapur tani, deri në 18:00',today:'Mbyllur tani. Hapemi sot në 08:00',tomorrow:'Mbyllur tani. Hapemi nesër në 08:00',monday:'Mbyllur tani. Hapemi të hënën në 08:00',
      like:'Më pëlqen',count:n=>n===1?'Ju pëlqen 1 kuzhinë':`Ju pëlqejnë ${n} kuzhina`,tray:'Asgjë nuk dërgohet pa ju.',clear:'Hiqi',send:'Pyetni në WhatsApp'},
  de:{title:'Mobileria Migena – Küchen nach Maß in Llugaxhi',open:'Jetzt geöffnet, bis 18:00 Uhr',today:'Jetzt geschlossen. Öffnet heute um 08:00 Uhr',tomorrow:'Jetzt geschlossen. Öffnet morgen um 08:00 Uhr',monday:'Jetzt geschlossen. Öffnet am Montag um 08:00 Uhr',
      like:'Gefällt mir',count:n=>n===1?'1 Küche gefällt Ihnen':`${n} Küchen gefallen Ihnen`,tray:'Nichts wird ohne Sie gesendet.',clear:'Entfernen',send:'In WhatsApp anfragen'},
  en:{title:'Mobileria Migena – Made-to-measure kitchens in Llugaxhi',open:'Open now, until 18:00',today:'Closed now. Opens today at 08:00',tomorrow:'Closed now. Opens tomorrow at 08:00',monday:'Closed now. Opens on Monday at 08:00',
      like:'I like this',count:n=>n===1?'You like 1 kitchen':`You like ${n} kitchens`,tray:'Nothing is sent without you.',clear:'Clear',send:'Ask on WhatsApp'}
};
const lang=()=>LANGS.find(l=>$('lang-'+l).checked)||'sq';

function hours(){
  const t=TXT[lang()];
  const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Belgrade',weekday:'short',hour:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).map(x=>[x.type,x.value]));
  const d=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(p.weekday),h=+p.hour;
  $('open').textContent=d&&h>=8&&h<18?t.open:d&&h<8?t.today:d===6?t.monday:t.tomorrow;
}

/* ---------- Zemrat: vetëm shënojnë, WhatsApp hapet nga butoni më vete ---------- */
const hearts=all('.heart'), known=hearts.map(b=>b.dataset.id);
let liked=[];
try{liked=JSON.parse(store.get('zemrat')||'[]').filter(i=>known.includes(i))}catch{}
const caption=(b,l)=>['b','small'].map(s=>b.closest('.shot').querySelector(`${s} [lang=${l}]`).textContent);
function likes(){
  const l=lang(),t=TXT[l],n=liked.length;
  for(const b of hearts){b.setAttribute('aria-pressed',liked.includes(b.dataset.id));b.setAttribute('aria-label',`${t.like}: ${caption(b,l)[0]}`)}
  if(n){
    $('tray-n').textContent=t.count(n);$('tray-t').textContent=t.tray;$('tray-clear').textContent=t.clear;$('tray-send').textContent=t.send;
    /* mesazhi shkon gjithmonë shqip te mobileria */
    const list=liked.map(id=>{const b=hearts[known.indexOf(id)],[name,info]=caption(b,'sq'),src=b.closest('.pic').querySelector('img').src;
      return `- ${name} (${info[0].toLowerCase()+info.slice(1)})`+(src.startsWith('http')?'\n  '+src:'')});
    const msg=['Përshëndetje Mobileria Migena!',n===1?'Më pëlqen kjo kuzhinë:':'Më pëlqejnë këto kuzhina:',...list,'','A mund të më tregoni më shumë?'].join('\n');
    $('tray-send').href=`https://wa.me/${PHONE}?text=${encodeURIComponent(msg)}`;
  }
  $('tray').classList.toggle('on',n>0);$('tray').inert=!n;
}
const keep=()=>{store.set('zemrat',JSON.stringify(liked));likes()};
for(const b of hearts){
  b.hidden=false;
  b.addEventListener('click',()=>{
    const id=b.dataset.id,on=!liked.includes(id);
    liked=on?[...liked,id]:liked.filter(i=>i!==id);
    b.classList.toggle('pop',on);keep();
  });
}
$('tray-clear').addEventListener('click',()=>{const first=hearts.find(b=>liked.includes(b.dataset.id));liked=[];keep();first?.focus({preventScroll:true})});

/* ---------- Gjuha ---------- */
function update(){
  const l=lang();
  document.documentElement.lang=l;document.title=TXT[l].title;
  for(const b of hearts)b.closest('.pic').querySelector('img').alt=caption(b,l).join('. ');
  hours();likes();
}
const saved=store.get('gjuha');
if(LANGS.includes(saved))$('lang-'+saved).checked=true;
for(const l of LANGS)$('lang-'+l).addEventListener('change',()=>{update();store.set('gjuha',l)});
$('year').textContent=new Date().getFullYear();
update();setInterval(hours,60000);

/* ---------- Fotot shfaqen butë kur ngarkohen ---------- */
for(const img of all('.pic img')){
  if(img.complete)continue;
  const p=img.parentElement,done=()=>p.classList.remove('wait');
  p.classList.add('wait');img.addEventListener('load',done,{once:true});img.addEventListener('error',done,{once:true});
}

/* ---------- Fotot anohen pak sipas shpejtësisë së lëvizjes (më së shumti 3 gradë) ---------- */
{
  const MAX=3,seen=new Set();
  let lastY=scrollY,lastT=0,tilt=0,frame=0;
  const io=new IntersectionObserver(es=>{for(const e of es){if(e.isIntersecting)seen.add(e.target);else{seen.delete(e.target);e.target.style.transform=''}}});
  all('.pic').forEach(p=>io.observe(p));
  function step(now){
    const dt=Math.min(50,Math.max(1,now-lastT)),v=(scrollY-lastY)/dt;lastY=scrollY;lastT=now;
    const goal=calm.matches?0:Math.max(-MAX,Math.min(MAX,v*4));
    tilt+=(goal-tilt)*(1-Math.exp(-dt/90));
    const rest=Math.abs(tilt)<.02&&!goal;
    if(rest)tilt=0;
    for(const p of seen)p.style.transform=rest?'':`perspective(900px) rotateX(${tilt.toFixed(3)}deg)`;
    frame=rest?0:requestAnimationFrame(step);
  }
  addEventListener('scroll',()=>{if(!frame&&!calm.matches){lastT=performance.now()-16;frame=requestAnimationFrame(step)}},{passive:true});
}

/* ---------- Butonat e WhatsApp-it tërhiqen pak nga miu (vetëm kompjuter) ---------- */
if(matchMedia('(hover:hover) and (pointer:fine)').matches){
  const ZONE=70,PULL=8,btns=all('[data-magnet]');
  let x=0,y=0,busy=0;
  addEventListener('pointermove',e=>{
    x=e.clientX;y=e.clientY;if(busy)return;
    busy=requestAnimationFrame(()=>{busy=0;
      const rs=btns.map(b=>b.getBoundingClientRect());
      btns.forEach((b,i)=>{
        const r=rs[i],near=!calm.matches&&x>r.left-ZONE&&x<r.right+ZONE&&y>r.top-ZONE&&y<r.bottom+ZONE;
        const pull=(d,half)=>(Math.max(-1,Math.min(1,d/(half+ZONE)))*PULL).toFixed(1)+'px';
        b.style.translate=near?`${pull(x-(r.left+r.right)/2,r.width/2)} ${pull(y-(r.top+r.bottom)/2,r.height/2)}`:'';
      });
    });
  },{passive:true});
}

/* ---------- Videot: luajnë pa zë vetëm kur shihen, butoni i ndal ---------- */
for(const c of all('.clip')){
  const v=c.querySelector('video'),b=c.querySelector('button');
  let stopped=calm.matches||!!navigator.connection?.saveData,near=false;
  const show=()=>{b.classList.toggle('off',v.paused);b.setAttribute('aria-label',`${v.paused?'Play':'Pause'}: ${v.getAttribute('aria-label')}`)};
  const run=()=>{if(near&&!stopped)v.play().catch(()=>{});else v.pause()};
  v.muted=true;v.controls=false;b.hidden=false;show();
  v.addEventListener('play',show);v.addEventListener('pause',show);
  b.addEventListener('click',()=>{stopped=!v.paused;near=true;run()});
  new IntersectionObserver(es=>{near=es.at(-1).isIntersecting;run()},{threshold:.35}).observe(v);
}

/* ---------- Prekja e fotos e hap të madhe; "mbrapa" e mbyll ---------- */
{
  const T={sq:['Mbyll','Pyetni në WhatsApp','Para','Pas'],de:['Schließen','In WhatsApp anfragen','Zurück','Weiter'],en:['Close','Ask on WhatsApp','Previous','Next']};
  const el=(t,c)=>Object.assign(document.createElement(t),{className:c||''});
  const d=el('dialog','view'),top=el('div','view-top'),n=el('span'),x=el('button'),track=el('div','track'),end=el('div','view-end');
  const prev=el('button','btn line step'),wa=el('a','btn red'),next=el('button','btn line step');
  x.type=prev.type=next.type='button';x.textContent='×';prev.textContent='‹';next.textContent='›';wa.target='_blank';wa.rel='noopener';track.tabIndex=0;
  top.append(n,x);end.append(prev,wa,next);d.append(top,track,end);document.body.append(d);
  let from=null;
  const at=()=>Math.round(track.scrollLeft/track.clientWidth),tell=()=>{n.textContent=`${at()+1} / ${track.children.length}`};
  const go=i=>track.scrollTo({left:i*track.clientWidth,behavior:calm.matches?'instant':'smooth'});
  function open(img){
    const box=img.closest('.strip,.rows'),imgs=[...box.querySelectorAll('.pic img,:scope>img')],t=T[lang()];
    from=img;x.ariaLabel=t[0];wa.textContent=t[1];prev.ariaLabel=t[2];next.ariaLabel=t[3];
    wa.href=(box.closest('.kind')||$('m-kuzhina')).querySelector('a').href;
    track.replaceChildren(...imgs.map(i=>Object.assign(el('img'),{src:i.src,alt:i.alt})));
    d.showModal();track.scrollTo({left:imgs.indexOf(img)*track.clientWidth,behavior:'instant'});tell();
    history.pushState({foto:1},'');
  }
  track.addEventListener('scroll',tell,{passive:true});
  prev.addEventListener('click',()=>go(at()-1));next.addEventListener('click',()=>go(at()+1));
  x.addEventListener('click',()=>d.close());
  d.addEventListener('close',()=>{if(history.state?.foto)history.back();from?.focus({preventScroll:true})});
  addEventListener('popstate',()=>{if(d.open)d.close()});
  for(const i of all('.strip img,.pic img')){
    i.tabIndex=0;i.setAttribute('role','button');
    i.addEventListener('click',()=>open(i));
    i.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open(i)}});
  }
}
}
