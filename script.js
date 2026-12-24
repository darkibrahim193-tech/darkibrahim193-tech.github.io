const menuBtn=document.getElementById('menuBtn'),navLinks=document.getElementById('navLinks');
function setMenu(open){navLinks.classList.toggle('open',open);menuBtn.setAttribute('aria-expanded',String(open));menuBtn.setAttribute('aria-label',open?'Close menu':'Open menu');menuBtn.textContent=open?'✕':'☰';}
menuBtn.addEventListener('click',()=>setMenu(!navLinks.classList.contains('open')));
navLinks.addEventListener('click',e=>{if(e.target.tagName==='A')setMenu(false);});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&navLinks.classList.contains('open')){setMenu(false);menuBtn.focus();}});
/* Scrollspy: highlight the section in view */
const spyLinks=[...navLinks.querySelectorAll('a[href^="#"]')];
const spyMap=new Map(spyLinks.map(a=>[a.getAttribute('href').slice(1),a]));
if('IntersectionObserver' in window){
  const spy=new IntersectionObserver(es=>{es.forEach(en=>{if(en.isIntersecting){spyLinks.forEach(a=>a.classList.remove('active'));const a=spyMap.get(en.target.id);if(a)a.classList.add('active');}});},{rootMargin:'-40% 0px -55% 0px'});
  spyMap.forEach((a,id)=>{const el=document.getElementById(id);if(el)spy.observe(el);});
}
/* Tools search / filter / show more */
const cards=[...document.querySelectorAll('.tool-card')];
const status=document.getElementById('toolStatus'),search=document.getElementById('toolSearch'),moreBtn=document.getElementById('showMore');
let filter='all',expanded=false;
function applyTools(){
  const q=search.value.trim().toLowerCase();let shown=0,matched=0;
  cards.forEach((c,i)=>{
    const ok=(filter==='all'||c.dataset.category===filter)&&(!q||c.dataset.search.includes(q));
    if(ok)matched++;
    const visible=ok&&(expanded||q||filter!=='all'||i<12);
    c.hidden=!visible;if(visible)shown++;
  });
  status.textContent='Showing '+shown+' of '+matched+' matching tools (35 total)';
  moreBtn.hidden=expanded||!!q||filter!=='all';
  const empty=document.getElementById('toolEmpty');if(empty)empty.hidden=matched!==0;
  const reset=document.getElementById('toolReset');if(reset)reset.hidden=!q&&filter==='all';
}
document.querySelectorAll('.filters button').forEach(b=>b.addEventListener('click',()=>{
  document.querySelectorAll('.filters button').forEach(x=>x.setAttribute('aria-pressed','false'));
  b.setAttribute('aria-pressed','true');filter=b.dataset.filter;applyTools();
}));
search.addEventListener('input',applyTools);
moreBtn.addEventListener('click',()=>{expanded=true;applyTools();});
document.getElementById('toolReset').addEventListener('click',()=>{
  search.value='';filter='all';expanded=false;
  document.querySelectorAll('.filters button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.filter==='all')));
  applyTools();search.focus();
});
search.addEventListener('keydown',e=>{if(e.key==='Escape'&&search.value){search.value='';applyTools();}});
applyTools();
/* Reveal on scroll (content stays visible without JS) */
if('IntersectionObserver' in window){
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}}),{threshold:.08});
  document.querySelectorAll('.reveal').forEach(el=>io.observe(el));
}else{document.querySelectorAll('.reveal').forEach(el=>el.classList.add('in'));}
document.getElementById('year').textContent=new Date().getFullYear();
/* Telegram inquiry form: validate locally, open Telegram with the message
   prefilled (t.me/<username>?text=...), copy as fallback. Nothing is sent
   from this page and no field value leaves the browser until the visitor
   presses Send inside Telegram. */
const TELEGRAM_INQUIRY_URL='https://t.me/Hunter_1B4H14';
function inquiryFields(){
  return{
    service:document.getElementById('fService'),
    name:document.getElementById('fName'),
    email:document.getElementById('fEmail'),
    subject:document.getElementById('fSubject'),
    message:document.getElementById('fMsg')
  };
}
function inquiryText(){
  const f=inquiryFields();
  const lines=[
    'Hello DARK IBRAHIM,',
    '',
    'New Project Inquiry',
    '-------------------',
    'Service: '+f.service.value,
    'Name: '+f.name.value.trim(),
    'Email: '+(f.email.value.trim()||'Not provided'),
    'Subject: '+f.subject.value.trim(),
    '',
    'Project Details:',
    f.message.value.trim(),
    '',
    'Via darkibrahim193-tech.github.io'
  ];
  return lines.join('\n');
}
function setFieldError(field,errorId,invalid){
  const err=document.getElementById(errorId);
  if(err)err.hidden=!invalid;
  if(invalid)field.setAttribute('aria-invalid','true');
  else field.removeAttribute('aria-invalid');
  return !invalid;
}
function validateInquiry(){
  const f=inquiryFields();
  const checks=[
    setFieldError(f.service,'fServiceError',!f.service.value),
    setFieldError(f.name,'fNameError',f.name.value.trim().length<2),
    setFieldError(f.email,'fEmailError',!!f.email.value.trim()&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email.value.trim())),
    setFieldError(f.subject,'fSubjectError',f.subject.value.trim().length<3),
    setFieldError(f.message,'fMsgError',f.message.value.trim().length<20)
  ];
  const order=[f.service,f.name,f.email,f.subject,f.message];
  const firstInvalid=order[checks.indexOf(false)];
  return firstInvalid||null;
}
function formNote(text,kind){
  const note=document.getElementById('formNote');
  note.textContent=text;
  note.className='form-note'+(kind?' '+kind:'');
}
async function copyText(text){
  if(navigator.clipboard&&window.isSecureContext){try{await Promise.race([navigator.clipboard.writeText(text),new Promise((_,rej)=>setTimeout(()=>rej(new Error('clipboard timeout')),900))]);return;}catch(e){/* fall through to legacy copy */}}
  const ta=document.createElement('textarea');ta.value=text;ta.style.position='fixed';ta.style.opacity='0';
  document.body.appendChild(ta);ta.select();
  const ok=document.execCommand&&document.execCommand('copy');ta.remove();
  if(!ok)throw new Error('copy failed');
}
(function initInquiryForm(){
  const form=document.getElementById('inquiryForm');
  if(!form)return;
  const f=inquiryFields();
  const errorIds={fService:'fServiceError',fName:'fNameError',fEmail:'fEmailError',fSubject:'fSubjectError',fMsg:'fMsgError'};
  Object.values(f).forEach(field=>{
    const clear=()=>{if(field.getAttribute('aria-invalid')==='true')setFieldError(field,errorIds[field.id],false);};
    field.addEventListener('input',clear);
    field.addEventListener('change',clear);
  });
  form.addEventListener('submit',e=>{
    e.preventDefault();
    const invalid=validateInquiry();
    if(invalid){
      formNote('Please complete the highlighted fields, then try again.','error');
      invalid.focus();
      return;
    }
    const url=TELEGRAM_INQUIRY_URL+'?text='+encodeURIComponent(inquiryText());
    const opened=window.open(url,'_blank','noopener');
    if(opened){
      formNote('Telegram is opening with your message ready. Please press Send in Telegram to deliver it — nothing has been sent yet.','success');
    }else{
      formNote('Telegram could not open automatically in this browser. Tap “Copy Message”, then paste it into Telegram @Hunter_1B4H14 and press Send.','error');
      document.getElementById('copyInquiry').focus();
    }
  });
  document.getElementById('copyInquiry').addEventListener('click',async()=>{
    const invalid=validateInquiry();
    if(invalid){
      formNote('Please complete the highlighted fields, then copy your message.','error');
      invalid.focus();
      return;
    }
    try{
      await copyText(inquiryText());
      formNote('Message copied. Open Telegram @Hunter_1B4H14, paste it there, and press Send.','success');
    }catch(e){
      formNote('Copy failed on this browser. Please use “Send Inquiry via Telegram” instead, or copy your message manually.','error');
    }
  });
})();
/* ---- Admin panel data (data/site.json): notice, notice cards, promo ----
   Hero/texts/accent are intentionally NOT auto-applied: the approved
   premium copy stays until the owner updates those admin values. */
(function siteData(){
  function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;}
  function applyNotice(notice){
    const banner=document.getElementById('noticeBanner');
    if(!banner||!notice||typeof notice!=='object')return;
    if(notice.enabled===false){banner.style.display='none';return;}
    banner.style.display='';
    if(typeof notice.tag==='string'&&notice.tag.trim())document.getElementById('noticeTag').textContent=notice.tag;
    const p=document.getElementById('noticeText');
    if(typeof notice.text!=='string')return;
    p.textContent='';
    if(typeof notice.strong==='string'&&notice.strong.trim())p.appendChild(el('strong','',notice.strong));
    const label=typeof notice.linkLabel==='string'?notice.linkLabel:'';
    const url=typeof notice.linkUrl==='string'?notice.linkUrl:'';
    const at=label?notice.text.indexOf(label):-1;
    if(at>=0&&/^https:\/\//.test(url)){
      p.appendChild(document.createTextNode(notice.text.slice(0,at)));
      const a=el('a','',label);a.href=url;a.target='_blank';a.rel='noopener';p.appendChild(a);
      p.appendChild(document.createTextNode(notice.text.slice(at+label.length)));
    }else p.appendChild(document.createTextNode(notice.text));
  }
  function applyNoticeCards(data){
    const wrap=document.getElementById('noticeCards');if(!wrap)return;
    const list=Array.isArray(data.noticeCards)&&data.noticeCards.length?data.noticeCards:(data.noticeCard?[data.noticeCard]:[]);
    wrap.textContent='';
    list.forEach(card=>{
      if(!card||typeof card!=='object')return;
      const name=typeof card.name==='string'?card.name.trim():'';
      if(card.enabled!==true||!name)return;
      const art=el('article','notice-card');
      const image=typeof card.image==='string'?card.image.trim():'';
      if(/^[A-Za-z0-9._-]+\.(jpe?g|png|webp)$/i.test(image)){
        const img=el('img','notice-card-image');img.src=image;img.alt=name;img.loading='lazy';art.appendChild(img);
      }
      const body=el('div','notice-card-body');
      if(typeof card.badge==='string'&&card.badge.trim())body.appendChild(el('span','notice-tag',card.badge.trim()));
      body.appendChild(el('h3','',name));
      if(typeof card.description==='string'&&card.description.trim())body.appendChild(el('p','',card.description.trim()));
      const username=typeof card.telegramUsername==='string'?card.telegramUsername.trim().replace(/^@/,''):'';
      if(/^[A-Za-z][A-Za-z0-9_]{4,31}$/.test(username)){
        const a=el('a','btn btn-red',(typeof card.contactLabel==='string'&&card.contactLabel.trim()?card.contactLabel.trim():'Contact on Telegram')+' ↗');
        a.href='https://t.me/'+username+'?text='+encodeURIComponent('Assalamu alaikum, I want to know about '+name+'.');
        a.target='_blank';a.rel='noopener';body.appendChild(a);
      }
      art.appendChild(body);wrap.appendChild(art);
    });
  }
  function applyPromo(codes){
    const section=document.getElementById('promo');
    if(!section||!Array.isArray(codes))return;
    const now=new Date(),today=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');
    const usable=codes.filter(p=>p&&p.code&&p.active!==false&&(!p.expiry||p.expiry>=today));
    if(!usable.length)return;
    section.style.display='';
    const input=document.getElementById('promoInput'),result=document.getElementById('promoResult');
    const applies={course:'Course',tool:'Tool',both:'Course & Tools'};
    const discount=p=>p.discountType==='percent'?p.discountValue+'% off':p.discountValue+' BDT off';
    function check(){
      const target=(input.value||'').trim().toUpperCase().replace(/\s+/g,'');
      result.textContent='';if(!target)return;
      const promo=codes.filter(p=>p&&String(p.code||'').toUpperCase()===target)[0];
      if(!promo||promo.active===false||(promo.expiry&&promo.expiry<today)){
        result.appendChild(el('p','promo-error',promo&&promo.expiry&&promo.expiry<today?'This promo code has expired.':'That code is not valid. Check it and try again.'));return;
      }
      result.appendChild(el('p','promo-discount',discount(promo)+' — '+(applies[promo.appliesTo]||'Course & Tools')));
      if(promo.description)result.appendChild(el('p','',promo.description));
      if(promo.expiry)result.appendChild(el('p','','Valid until '+promo.expiry+'.'));
      if(promo.note)result.appendChild(el('p','',promo.note));
      const claim=el('a','btn btn-red','Claim on Telegram ↗');
      claim.target='_blank';claim.rel='noopener';
      claim.href='https://t.me/Hunter_1B4H14?text='+encodeURIComponent('Assalamu alaikum, I want to claim promo code '+promo.code+' ('+discount(promo)+' on '+(applies[promo.appliesTo]||'Course & Tools')+').');
      result.appendChild(claim);
    }
    document.getElementById('promoApplyBtn').addEventListener('click',check);
    input.addEventListener('keydown',e=>{if(e.key==='Enter')check();});
  }
  /* Phase 10 sync: admin hero lead, availability and accent now
     apply live (textContent only, validated accent hex). Values in
     data/site.json match the approved homepage, so this changes
     nothing until the owner edits them in the admin panel. */
  function applySyncedContent(data){
    try{
      const accent=data.design&&data.design.accent;
      if(typeof accent==='string'&&/^#[0-9a-fA-F]{6}$/.test(accent))
        document.documentElement.style.setProperty('--red',accent);
      const hero=data.hero||{};
      const lead=document.querySelector('.lead');
      if(lead&&typeof hero.lead==='string'&&hero.lead.trim())lead.textContent=hero.lead.trim();
      const eyebrow=document.querySelector('.eyebrow');
      if(eyebrow&&typeof hero.availability==='string'&&hero.availability.trim()){
        const dot=eyebrow.querySelector('i');
        eyebrow.textContent='';
        if(dot)eyebrow.appendChild(dot);
        eyebrow.appendChild(document.createTextNode(hero.availability.trim()));
      }
    }catch(e){/* static homepage stays */}
  }
  try{
    fetch('data/site.json',{cache:'no-store'})
      .then(r=>r.ok?r.json():null)
      .then(data=>{if(!data)return;applyNotice(data.notice);applyNoticeCards(data);applyPromo(data.promoCodes);applySyncedContent(data);})
      .catch(()=>{/* static fallback stays */});
  }catch(e){/* static fallback stays */}
})();
/* ---- Anonymous views + star ratings (Abacus, no cookies) ----
   Same counters/pools as the current live site, so historical
   votes carry over. Counting only on the live hostname. */
(function viewsAndRatings(){
  const API='https://abacus.jasoncameron.dev',NS='darkibrahim193-tech-github-io';
  const isLive=location.hostname==='darkibrahim193-tech.github.io';
  const sget=(s,k)=>{try{return window[s].getItem(k);}catch(e){return null;}};
  const sset=(s,k,v)=>{try{window[s].setItem(k,v);}catch(e){}};
  let cbSeq=0;
  function counterJsonp(action,key){
    return new Promise((resolve,reject)=>{
      const name='diCounterCb'+(++cbSeq)+'_'+Math.floor(Math.random()*1e9);
      const script=document.createElement('script');
      const timer=setTimeout(()=>{cleanup();const e=new Error('counter timeout');e.isTimeout=true;reject(e);},action==='hit'?30000:15000);
      function cleanup(){clearTimeout(timer);try{delete window[name];}catch(e){window[name]=undefined;}if(script.parentNode)script.parentNode.removeChild(script);}
      window[name]=d=>{cleanup();resolve(Number(d&&d.value)||0);};
      script.onerror=()=>{cleanup();if(action==='get')resolve(0);else reject(new Error('counter load failed'));};
      script.src=API+'/'+action+'/'+NS+'/'+key+'?callback='+name;
      (document.head||document.body).appendChild(script);
    });
  }
  function counterNow(action,key){
    if(action==='hit'||!('fetch' in window))return counterJsonp(action,key);
    const ctrl=('AbortController' in window)?new AbortController():null;
    const timer=ctrl?setTimeout(()=>ctrl.abort(),15000):null;
    const opts={cache:'no-store'};if(ctrl)opts.signal=ctrl.signal;
    return fetch(API+'/'+action+'/'+NS+'/'+key,opts)
      .then(r=>{if(timer)clearTimeout(timer);if(r.status===404)return{value:0};if(!r.ok)throw new Error('counter '+r.status);return r.json();})
      .then(d=>Number(d.value)||0)
      .catch(e=>{if(timer)clearTimeout(timer);if(e&&e.name==='AbortError')throw e;return counterJsonp(action,key);});
  }
  let nextSlot=0;const queue=[];let pumping=false;
  function counter(action,key){return new Promise((resolve,reject)=>{queue.push({action,key,resolve,reject});pump();});}
  function pump(){
    if(pumping)return;pumping=true;
    (function step(){
      if(!queue.length){pumping=false;return;}
      let idx=0;for(let i=0;i<queue.length;i++){if(queue[i].action==='hit'){idx=i;break;}}
      const item=queue.splice(idx,1)[0],now=Date.now();
      let wait=Math.max(0,nextSlot-now);if(item.action==='hit')wait=Math.min(wait,700);
      nextSlot=Math.max(now,nextSlot)+100;
      setTimeout(()=>{counterNow(item.action,item.key).then(item.resolve,item.reject);step();},wait);
    })();
  }
  function hitWithRetry(key,left){
    return counter('hit',key).catch(err=>{
      if(left<=1||(err&&err.isTimeout))throw err;
      return new Promise(r=>setTimeout(r,4000)).then(()=>hitWithRetry(key,left-1));
    });
  }
  function dhakaDate(){
    try{const s=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Dhaka',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
      if(/^\d{4}-\d{2}-\d{2}$/.test(s))return s;}catch(e){}
    return new Date().toISOString().slice(0,10);
  }
  const fmt=n=>n.toLocaleString('en-US');
  const todayEl=document.getElementById('viewsToday'),totalEl=document.getElementById('viewsTotal');
  if(todayEl&&totalEl){
    const counted=sget('sessionStorage','di-view-counted')==='1';
    const action=(isLive&&!counted)?'hit':'get';
    Promise.all([counter(action,'views-'+dhakaDate()),counter(action,'views-total')])
      .then(v=>{if(!v[0]&&!v[1])throw new Error('counter unavailable');todayEl.textContent=fmt(v[0]);totalEl.textContent=fmt(v[1]);if(action==='hit')sset('sessionStorage','di-view-counted','1');})
      .catch(()=>{todayEl.textContent='—';totalEl.textContent='—';});
  }
  function fetchAverage(slug){
    const keys=[];[1,2,3,4,5].forEach(st=>{keys.push('rating-'+slug+'-'+st);keys.push('rating-'+slug+'-x'+st);});
    return Promise.all(keys.map(k=>counter('get',k))).then(counts=>{
      let total=0,sum=0;
      [1,2,3,4,5].forEach((st,i)=>{const net=Math.max(0,counts[i*2]-counts[i*2+1]);total+=net;sum+=net*st;});
      return{count:total,sum,average:total?sum/total:0};
    });
  }
  let footer={count:null,sum:0};
  function renderFooter(){
    const avg=document.getElementById('ratingAverage'),cnt=document.getElementById('ratingCount');
    if(!avg||!cnt||footer.count===null)return;
    avg.textContent=footer.count?(footer.sum/footer.count).toFixed(1)+' / 5':'—';
    cnt.textContent=fmt(footer.count);
    if(footer.count>0)sset('localStorage','di-footer-rating',JSON.stringify({count:footer.count,sum:footer.sum,ts:Date.now()}));
  }
  (function paintFooter(){
    try{const c=JSON.parse(sget('localStorage','di-footer-rating'));
      if(c&&c.count>0&&Date.now()-c.ts<6*60*60*1000){footer={count:c.count,sum:c.sum};renderFooter();return;}}catch(e){}
    let loaded=false;
    function load(){if(loaded)return;loaded=true;
      fetchAverage('global').then(r=>{footer={count:r.count,sum:r.sum};renderFooter();
        if(!r.count){loaded=false;setTimeout(load,15000);}})
      .catch(()=>{loaded=false;setTimeout(load,15000);});}
    const avg=document.getElementById('ratingAverage');
    if(avg&&'IntersectionObserver' in window){
      const io=new IntersectionObserver(es=>{if(es.some(en=>en.isIntersecting)){io.disconnect();load();}},{rootMargin:'200px'});
      io.observe(avg);setTimeout(load,20000);
    }else setTimeout(load,4000);
  })();
  const widgets={};let popupSlug=null;
  const stored=slug=>{const v=parseInt(sget('localStorage','di-rating-'+slug),10);return(v>=1&&v<=5)?v:0;};
  function paint(w,value){w.buttons.forEach((b,i)=>b.classList.toggle('is-filled',i<value));}
  function setLabel(slug,text){(widgets[slug]||[]).forEach(w=>w.label.textContent=text);}
  const pools={};
  function poolState(slug){
    if(!pools[slug]){pools[slug]={count:null,sum:0,loading:null};
      try{const c=JSON.parse(sget('localStorage','di-rating-stats-'+slug));
        if(c&&c.count>0&&Date.now()-c.ts<6*60*60*1000){pools[slug].count=c.count;pools[slug].sum=c.sum;pools[slug].fresh=true;}}catch(e){}}
    return pools[slug];
  }
  function renderCount(slug){
    const st=poolState(slug);
    const text=st.count===null?'★ —':(!st.count?'No ratings yet':'★ '+(st.sum/st.count).toFixed(1)+' · '+fmt(st.count)+(st.count===1?' rating':' ratings'));
    (widgets[slug]||[]).forEach(w=>{if(w.countEl)w.countEl.textContent=text;});
  }
  function saveCache(slug){const st=poolState(slug);if(st.count!==null)sset('localStorage','di-rating-stats-'+slug,JSON.stringify({count:st.count,sum:st.sum,ts:Date.now()}));}
  function loadPool(slug){
    const st=poolState(slug);renderCount(slug);
    if(st.fresh||st.loading||!isLive)return st.loading;
    st.loading=fetchAverage(slug).then(r=>{st.count=r.count;st.sum=r.sum;st.fresh=true;st.loading=null;saveCache(slug);renderCount(slug);})
      .catch(()=>{st.loading=null;});
    return st.loading;
  }
  const poolObserver=('IntersectionObserver' in window)?new IntersectionObserver(es=>{
    es.forEach(en=>{if(en.isIntersecting){poolObserver.unobserve(en.target);loadPool(en.target.getAttribute('data-rating-slug'));}});
  },{rootMargin:'300px'}):null;
  function rate(slug,value){
    const old=stored(slug),wasLoaded=poolState(slug).count!==null;
    if(old===value){setLabel(slug,'Your rating '+value+'★ is already saved — tap another star to change');return;}
    if(!isLive){setLabel(slug,'Rating works on the live website');return;}
    (widgets[slug]||[]).forEach(w=>{w.buttons.forEach(b=>b.disabled=true);paint(w,value);});
    setLabel(slug,'Saving your rating…');
    hitWithRetry('rating-'+slug+'-'+value,3).then(()=>{
      sset('localStorage','di-rating-'+slug,String(value));
      (widgets[slug]||[]).forEach(w=>w.buttons.forEach(b=>b.disabled=false));
      setLabel(slug,'Thanks! You rated '+value+'★ — tap another star to change');
      if(wasLoaded){const st=poolState(slug);if(!old)st.count+=1;st.sum+=value-(old||0);saveCache(slug);renderCount(slug);}
      if(footer.count!==null){if(!old)footer.count+=1;footer.sum+=value-(old||0);renderFooter();}
      if(popupSlug===slug){popupSlug=null;setTimeout(closePopup,1400);}
      const secondary=['rating-global-'+value];
      if(old){secondary.push('rating-'+slug+'-x'+old);secondary.push('rating-global-x'+old);}
      secondary.forEach(k=>hitWithRetry(k,3).catch(()=>{}));
    }).catch(()=>{
      (widgets[slug]||[]).forEach(w=>{w.buttons.forEach(b=>b.disabled=false);paint(w,old);});
      setLabel(slug,'Could not save rating — please tap a star again');
    });
  }
  function createWidget(slug,title,kind){
    const wrap=document.createElement('div');wrap.className='star-rating';wrap.setAttribute('data-rating-slug',slug);
    const stars=document.createElement('span');stars.className='stars';stars.setAttribute('role','group');stars.setAttribute('aria-label','Rate '+title);
    const countEl=document.createElement('span');countEl.className='star-count';
    const label=document.createElement('span');label.className='star-label';
    const widget={wrap,label,countEl,buttons:[]};
    [1,2,3,4,5].forEach(value=>{
      const btn=document.createElement('button');btn.type='button';btn.className='star-btn';btn.textContent='★';
      btn.setAttribute('aria-label','Rate '+title+' '+value+(value===1?' star':' stars'));
      btn.addEventListener('mouseenter',()=>paint(widget,value));
      btn.addEventListener('mouseleave',()=>paint(widget,stored(slug)));
      btn.addEventListener('click',()=>rate(slug,value));
      stars.appendChild(btn);widget.buttons.push(btn);
    });
    const mine=stored(slug);
    label.textContent=mine?'Your rating: '+mine+'★':(kind==='tool'?'Rate this tool':kind==='app'?'Rate this app':'Rate this PDF');
    paint(widget,mine);
    wrap.appendChild(stars);wrap.appendChild(countEl);wrap.appendChild(label);
    (widgets[slug]=widgets[slug]||[]).push(widget);
    renderCount(slug);
    if(kind==='popup')loadPool(slug);
    else if(poolObserver)poolObserver.observe(wrap);
    else setTimeout(()=>loadPool(slug),2000);
    return wrap;
  }
  function slugFromPdf(href){
    const m=(href||'').match(/pdfs\/([^\/]+)\.pdf($|\?)/);
    return m?m[1].toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''):null;
  }
  document.querySelectorAll('.tool-card').forEach(card=>{
    const link=card.querySelector('.tool-links a[href$=".pdf"]');
    if(!link)return;
    const slug=slugFromPdf(link.getAttribute('href'));if(!slug)return;
    const h3=card.querySelector('h3');
    card.appendChild(createWidget(slug,h3?h3.textContent.trim():slug,'tool'));
  });
  const safephoneMount=document.getElementById('safephoneRating');
  if(safephoneMount)safephoneMount.appendChild(createWidget('safephone-bd','SafePhone BD','app'));
  /* Optional rating popup after a PDF download starts */
  const popup=document.createElement('div');
  popup.className='rating-popup';popup.setAttribute('role','dialog');popup.setAttribute('aria-label','Rate this PDF');
  const ph=document.createElement('h4');ph.textContent='How was this PDF?';
  const pt=document.createElement('p');pt.className='rating-popup-title';
  const pp=document.createElement('p');pp.textContent='Your download has started. Star rating is optional.';
  const holder=document.createElement('div');
  const closeBtn=document.createElement('button');closeBtn.type='button';closeBtn.className='rating-popup-close';closeBtn.textContent='No thanks';
  popup.append(ph,pt,pp,holder,closeBtn);document.body.appendChild(popup);
  let popupTimer=null;
  function closePopup(){popupSlug=null;popup.classList.remove('is-open');if(popupTimer)clearTimeout(popupTimer);}
  closeBtn.addEventListener('click',closePopup);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closePopup();});
  document.addEventListener('click',e=>{
    let el=e.target;while(el&&el.tagName!=='A')el=el.parentElement;
    if(!el)return;
    const href=el.getAttribute('href')||'';
    if(!/\.pdf($|\?)/.test(href))return;
    const slug=slugFromPdf(href);if(!slug)return;
    const pool=slug+'-pdf';
    if(stored(pool))return;
    if(sget('sessionStorage','di-rating-popup-shown')==='1')return;
    sset('sessionStorage','di-rating-popup-shown','1');
    const card=el.closest('.tool-card');
    const title=card&&card.querySelector('h3')?card.querySelector('h3').textContent.trim():slug;
    setTimeout(()=>{
      popupSlug=pool;pt.textContent=title;holder.textContent='';
      holder.appendChild(createWidget(pool,title,'popup'));
      popup.classList.add('is-open');
      popupTimer=setTimeout(closePopup,15000);
    },700);
  });
})();
