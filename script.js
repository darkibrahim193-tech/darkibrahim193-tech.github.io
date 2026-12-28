
(function(){
  var btn=document.getElementById('menuBtn'),nav=document.getElementById('mainNav');
  function closeMenu(){nav.classList.remove('open');btn.setAttribute('aria-expanded','false');btn.textContent='\u2630';}
  btn.addEventListener('click',function(){
    var open=nav.classList.toggle('open');
    btn.setAttribute('aria-expanded',open?'true':'false');
    btn.textContent=open?'\u2715':'\u2630';
  });
  nav.addEventListener('click',function(e){if(e.target.tagName==='A')closeMenu();});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&nav.classList.contains('open')){closeMenu();btn.focus();}});

  /* Phase 7: unified project + tool filtering/search */
  var projItems=[].slice.call(document.querySelectorAll('.proj-item'));
  var rows=[].slice.call(document.querySelectorAll('.tool-row'));
  var searches=[document.getElementById('projSearch'),document.getElementById('toolSearch')];
  var projCount=document.getElementById('projCount'),toolCount=document.getElementById('toolCount');
  var projEmpty=document.getElementById('projEmpty'),empty=document.getElementById('toolEmpty');
  var showBtn=document.getElementById('showAllBtn');
  var featHead=document.getElementById('featHead'),clientHead=document.getElementById('clientHead');
  var filter='all',expanded=false,LIMIT=10;
  function matches(el,q){
    var cats=(el.dataset.cats||'').split(' ');
    return (filter==='all'||cats.indexOf(filter)>-1)&&(!q||(el.dataset.search||'').indexOf(q)>-1);
  }
  function apply(){
    var q=searches[0].value.trim().toLowerCase();
    var pShown=0,featShown=0,clientShown=0,safeShown=0;
    projItems.forEach(function(el){
      var ok=matches(el,q);
      el.style.display=ok?'':'none';
      if(ok){pShown++;if(el.classList.contains('feat-card'))featShown++;
        else if(el.classList.contains('safephone'))safeShown++;else clientShown++;}
    });
    if(featHead)featHead.style.display=featShown?'':'none';
    if(clientHead)clientHead.style.display=(clientShown||safeShown)?'':'none';
    projEmpty.style.display=pShown===0?'block':'none';
    projCount.textContent=pShown+' of '+projItems.length+' projects';
    var shown=0,matched=0;
    rows.forEach(function(r){
      var ok=matches(r,q);
      if(ok)matched++;
      var visible=ok&&(expanded||q||filter!=='all'||shown<LIMIT);
      r.style.display=visible?'':'none';
      if(visible)shown++;
    });
    empty.style.display=matched===0?'block':'none';
    toolCount.textContent=matched+' of '+rows.length+' tools';
    showBtn.textContent=expanded?'Show fewer tools':'Show all '+rows.length+' tools';
    showBtn.style.display=(q||filter!=='all')?'none':'';
  }
  searches.forEach(function(s){
    s.addEventListener('input',function(){
      searches.forEach(function(o){if(o!==s)o.value=s.value;});
      apply();
    });
  });
  document.querySelectorAll('[data-cat-filter]').forEach(function(b){
    b.addEventListener('click',function(){
      filter=b.dataset.catFilter;
      document.querySelectorAll('[data-cat-filter]').forEach(function(x){
        x.setAttribute('aria-pressed',x.dataset.catFilter===filter?'true':'false');});
      apply();
    });
  });
  showBtn.addEventListener('click',function(){expanded=!expanded;apply();});
  function resetAll(focusEl){
    searches.forEach(function(s){s.value='';});
    filter='all';expanded=false;
    document.querySelectorAll('[data-cat-filter]').forEach(function(x){
      x.setAttribute('aria-pressed',x.dataset.catFilter==='all'?'true':'false');});
    apply();if(focusEl)focusEl.focus();
  }
  document.getElementById('toolReset').addEventListener('click',function(){resetAll(searches[1]);});
  document.getElementById('projReset').addEventListener('click',function(){resetAll(searches[0]);});
  apply();

  /* Phase 7: project detail dialog (content lives in <template> in DOM) */
  var dialog=document.getElementById('projDialog'),dialogBody=document.getElementById('dialogBody'),lastBtn=null;
  function fillLive(scope){if(window.__ghFill)window.__ghFill(scope);}
  document.querySelectorAll('[data-detail-btn]').forEach(function(btn){
    btn.addEventListener('click',function(){
      var item=btn.closest('.proj-item');
      var tpl=item?item.querySelector('template[data-detail]'):null;
      if(!tpl||!dialog)return;
      lastBtn=btn;
      dialogBody.textContent='';
      dialogBody.appendChild(tpl.content.cloneNode(true));
      fillLive(dialogBody);
      if(typeof dialog.showModal==='function'){dialog.showModal();}
      else{dialog.setAttribute('open','');}
      document.getElementById('dialogClose').focus();
    });
  });
  function closeDialog(){
    if(dialog.open&&typeof dialog.close==='function')dialog.close();
    else dialog.removeAttribute('open');
    if(lastBtn)lastBtn.focus();
  }
  document.getElementById('dialogClose').addEventListener('click',closeDialog);
  dialog.addEventListener('click',function(e){if(e.target===dialog)closeDialog();});
  dialog.addEventListener('close',function(){if(lastBtn)lastBtn.focus();});

  var form=document.getElementById('contactForm');
  window.__buildTelegramUrl=function(name,service,message,email,subject){
    var text='Assalamu Alaikum DARK IBRAHIM, I am '+(name||'...')+'. Service: '+service+'.';
    if(subject)text+=' Subject: '+subject+'.';
    if(email)text+=' Email: '+email+'.';
    text+=' '+(message||'');
    return 'https://t.me/Hunter_1B4H14?text='+encodeURIComponent(text);
  };
  /* Phase 9: honest frontend-only form — validates, then opens Telegram
     Personal with the prepared text. Nothing is sent or stored here. */
  function fieldError(input,errId,bad){
    var err=document.getElementById(errId);
    if(err)err.hidden=!bad;
    input.setAttribute('aria-invalid',bad?'true':'false');
    return !bad;
  }
  form.addEventListener('submit',function(e){
    e.preventDefault();
    var fd=new FormData(form);
    var name=String(fd.get('name')||'').trim();
    var message=String(fd.get('message')||'').trim();
    var emailEl=document.getElementById('cfEmail'),subjectEl=document.getElementById('cfSubject');
    var email=String(fd.get('email')||(emailEl?emailEl.value:'')||'').trim();
    var subject=String(fd.get('subject')||(subjectEl?subjectEl.value:'')||'').trim();
    var okName=fieldError(form.elements.name,'cfNameErr',!name);
    var okMsg=fieldError(form.elements.message,'cfMessageErr',!message);
    var status=document.getElementById('cfStatus');
    if(!okName||!okMsg){
      if(status)status.textContent='Please complete the highlighted fields, then try again.';
      (okName?form.elements.message:form.elements.name).focus();
      return;
    }
    if(status)status.textContent='Opening Telegram Personal — review your message there and press send.';
    window.open(window.__buildTelegramUrl(name,fd.get('service'),message,email,subject),'_blank','noopener');
  });
  ['name','message'].forEach(function(n){
    form.elements[n].addEventListener('input',function(){
      fieldError(form.elements[n],n==='name'?'cfNameErr':'cfMessageErr',false);
    });
  });

  /* Phase 9: copy-to-clipboard with fallback + live feedback. No tracking. */
  var copyStatus=document.getElementById('copyStatus');
  function copyDone(btn,label,ok){
    var msg=ok?('Copied: '+label):('Copy failed — please copy manually: '+label);
    if(copyStatus)copyStatus.textContent=msg;
    var span=btn.querySelector('span:last-child')||btn;
    var old=btn.dataset.origText||span.textContent;
    btn.dataset.origText=old;
    span.textContent=ok?'Copied ✓':'Copy failed';
    setTimeout(function(){span.textContent=old;},2200);
  }
  function fallbackCopy(text){
    var ta=document.createElement('textarea');
    ta.value=text;ta.setAttribute('readonly','');
    ta.style.position='fixed';ta.style.opacity='0';
    document.body.appendChild(ta);ta.select();
    var ok=false;
    try{ok=document.execCommand('copy');}catch(e){ok=false;}
    document.body.removeChild(ta);
    return ok;
  }
  document.querySelectorAll('[data-copy]').forEach(function(btn){
    btn.addEventListener('click',function(){
      var text=btn.dataset.copy,label=btn.dataset.copyLabel||text;
      if(navigator.clipboard&&navigator.clipboard.writeText){
        navigator.clipboard.writeText(text).then(
          function(){copyDone(btn,label,true);},
          function(){copyDone(btn,label,fallbackCopy(text));});
      }else{
        copyDone(btn,label,fallbackCopy(text));
      }
    });
  });
})();

const secs=[...document.querySelectorAll('section[id]')];const links=[...document.querySelectorAll('nav.main a')];const io=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting){links.forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#'+e.target.id))}})},{rootMargin:'-40% 0px -55% 0px'});secs.forEach(s=>io.observe(s));

/* Phase 4: reveal + motion control (progressive, no libraries) */
(function(){
  document.documentElement.classList.add('js');
  var els=[].slice.call(document.querySelectorAll('.reveal'));
  function showAll(){els.forEach(function(e){e.classList.add('in');});}
  if('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    var io=new IntersectionObserver(function(es){
      es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});
    },{rootMargin:'0px 0px -8% 0px',threshold:.08});
    els.forEach(function(e){io.observe(e);});
    setTimeout(showAll,4000);
  } else { showAll(); }
  var btn=document.getElementById('motionBtn');
  if(btn){
    btn.addEventListener('click',function(){
      var on=document.documentElement.classList.toggle('reduce-motion');
      btn.setAttribute('aria-pressed',on?'true':'false');
      btn.textContent=on?'Motion reduced':'Reduce motion';
      if(on)showAll();
    });
  }
})();

/* Phase 4 animation: capped particles + subtle parallax (transform only, rAF, passive) */
(function(){
  var reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var saveData=!!(navigator.connection&&navigator.connection.saveData);
  var cores=navigator.hardwareConcurrency||4;
  var lowPower=saveData||cores<=2;
  var box=document.getElementById('heroParticles');
  if(box&&!reduced&&!lowPower){
    var count=window.innerWidth<=640?10:24;
    var frag=document.createDocumentFragment();
    for(var i=0;i<count;i++){
      var p=document.createElement('span');
      p.className='particle';
      var size=(2+Math.random()*3).toFixed(1);
      p.style.width=size+'px';p.style.height=size+'px';
      p.style.left=(Math.random()*96)+'%';
      p.style.top=(12+Math.random()*78)+'%';
      p.style.animationDuration=(7+Math.random()*8).toFixed(1)+'s';
      p.style.animationDelay=(-Math.random()*10).toFixed(1)+'s';
      frag.appendChild(p);
    }
    box.appendChild(frag);
  }
  var map=document.querySelector('.hero .world-map');
  var stage=document.querySelector('.logo-stage');
  if(!reduced&&!lowPower&&map&&window.innerWidth>640){
    var ticking=false;
    function update(){
      ticking=false;
      var y=window.scrollY||0;
      if(y<window.innerHeight){
        map.style.translate='0 '+(y*0.06).toFixed(1)+'px';
        if(stage)stage.style.translate='0 '+(y*-0.025).toFixed(1)+'px';
      }
    }
    window.addEventListener('scroll',function(){
      if(!ticking){ticking=true;requestAnimationFrame(update);}
    },{passive:true});
  }
  window.__phase4Anim={reduced:reduced,lowPower:lowPower,particles:box?box.children.length:0};
})();

/* Phase 7: GitHub live data — progressive enhancement only.
   Static verified data is primary; no token; textContent only;
   sessionStorage cache (30 min); stops on rate limit; silent fallback. */
(function(){
  var TTL=30*60*1000, KEY='di-gh-live-v1', cache={};
  try{cache=JSON.parse(sessionStorage.getItem(KEY)||'{}');}catch(e){cache={};}
  function validRepo(r){return /^darkibrahim193-tech\/[A-Za-z0-9_.-]+$/.test(r);}
  function render(scope){
    (scope||document).querySelectorAll('[data-gh-repo]').forEach(function(el){
      var d=cache[el.dataset.ghRepo];
      if(!d||!d.text)return;
      el.textContent=d.text; el.hidden=false;
    });
  }
  window.__ghFill=render;
  render(document);
  var repos=[];
  document.querySelectorAll('[data-gh-repo]').forEach(function(el){
    var r=el.dataset.ghRepo;
    if(validRepo(r)&&repos.indexOf(r)===-1)repos.push(r);
  });
  var now=Date.now();
  var stale=repos.filter(function(r){return !(cache[r]&&now-cache[r].at<TTL);});
  if(!stale.length)return;
  if(location.protocol==='file:'||!navigator.onLine)return;
  if(!window.fetch)return;
  var stopped=false;
  function save(){try{sessionStorage.setItem(KEY,JSON.stringify(cache));}catch(e){}}
  function fetchJson(url){
    var ctl=('AbortController' in window)?new AbortController():null;
    var t=ctl?setTimeout(function(){ctl.abort();},6000):null;
    return fetch(url,{headers:{'Accept':'application/vnd.github+json'},
      signal:ctl?ctl.signal:undefined}).then(function(res){
      if(t)clearTimeout(t);
      if(res.status===403||res.status===429){stopped=true;throw new Error('rate');}
      if(!res.ok)throw new Error('http '+res.status);
      return res.json();
    },function(err){if(t)clearTimeout(t);throw err;});
  }
  function one(repo){
    if(stopped)return Promise.resolve();
    return fetchJson('https://api.github.com/repos/'+repo).then(function(d){
      if(!d||d.private)return;
      var parts=[];
      if(d.language)parts.push(String(d.language));
      if(typeof d.stargazers_count==='number')parts.push('★ '+d.stargazers_count);
      parts.push('Public on GitHub');
      return fetchJson('https://api.github.com/repos/'+repo+'/releases/latest')
        .then(function(rel){if(rel&&rel.tag_name)parts.push('Latest release '+String(rel.tag_name));})
        .catch(function(){})
        .then(function(){
          cache[repo]={at:Date.now(),text:'GitHub live · '+parts.join(' · ')};
          save();render(document);
        });
    }).catch(function(err){if(err&&err.name==='TypeError')stopped=true;/* silent: static data stays; stop on network failure */});
  }
  stale.reduce(function(chain,repo){
    return chain.then(function(){return one(repo);});
  },Promise.resolve());
})();

/* Phase 12.5: component-specific motion (no libraries, transform/opacity) */
(function(){
  var mq=window.matchMedia('(prefers-reduced-motion: reduce)');
  var fine=window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  var saveData=!!(navigator.connection&&navigator.connection.saveData);
  var lowPower=saveData||(navigator.hardwareConcurrency||4)<=2;
  function reduced(){return mq.matches||document.documentElement.classList.contains('reduce-motion');}
  var groups=[
    ['tool','.tool-row'],['doc','.res8-doc'],['project','.feat-card,.proj'],
    ['cert','.cert'],['skill','.exp6-card,.identity-panel,.skill-group,.tech-group'],
    ['research','.res8-card,.res8-step,.tl-item'],['social','.c9-card,.link-row'],
    ['stat','.proof > div'],['cta','.c9-primary,.c9-collab-card,.install-card']
  ];
  var all=[];
  groups.forEach(function(g){
    document.querySelectorAll(g[1]).forEach(function(el,i){
      if(!el.dataset.motion)el.dataset.motion=g[0];
      el.style.setProperty('--d',Math.min(i%6,5)*55+'ms');
      all.push(el);
    });
  });
  /* platform identity for social cards */
  document.querySelectorAll('.c9-card').forEach(function(el){
    var s=el.querySelector('strong');var t=((s?s.textContent:'')||'').toLowerCase();
    ['telegram','github','youtube','instagram','facebook','tiktok','website'].forEach(function(p){
      if(t.indexOf(p)>-1&&!el.dataset.platform)el.dataset.platform=p;
    });
  });
  /* staggered entrance: only below-fold elements start hidden */
  function show(el){el.classList.remove('m-pre');el.classList.add('m-in');}
  if('IntersectionObserver' in window&&!reduced()){
    var io=new IntersectionObserver(function(es){
      es.forEach(function(e){if(e.isIntersecting){show(e.target);io.unobserve(e.target);}});
    },{rootMargin:'0px 0px -6% 0px',threshold:.06});
    all.forEach(function(el){
      if(el.getBoundingClientRect().top>window.innerHeight*.92){el.classList.add('m-pre');io.observe(el);}
      else el.classList.add('m-in');
    });
    setTimeout(function(){all.forEach(show);},3500);
  }else all.forEach(show);
  /* verified stat count-up: exact final values, static text is the fallback */
  var stats=[].slice.call(document.querySelectorAll('.proof b'));
  function countUp(){
    if(reduced())return;
    stats.forEach(function(b){
      var raw=b.textContent.trim(),target=parseInt(raw.replace(/[^0-9]/g,''),10);
      if(!target)return;
      var suffix=raw.indexOf('+')>-1?'+':'',t0=null,dur=900;
      function frame(t){
        if(!t0)t0=t;var p=Math.min((t-t0)/dur,1),v=Math.round(target*(1-Math.pow(1-p,3)));
        b.textContent=v.toLocaleString('en-US')+suffix;
        if(p<1&&!reduced())requestAnimationFrame(frame);else b.textContent=raw;
      }
      requestAnimationFrame(frame);
    });
  }
  if('IntersectionObserver' in window&&stats.length){
    var so=new IntersectionObserver(function(es){
      if(es.some(function(e){return e.isIntersecting;})){countUp();so.disconnect();}
    },{threshold:.4});
    so.observe(stats[0]);
  }
  /* project tilt + certificate spotlight: desktop fine-pointer only */
  if(fine&&!lowPower){
    document.querySelectorAll('.feat-card,.proj').forEach(function(el){
      var raf=0;
      el.addEventListener('pointermove',function(e){
        if(reduced())return;
        var r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
        cancelAnimationFrame(raf);
        raf=requestAnimationFrame(function(){
          el.style.transform='perspective(800px) rotateX('+(-y*4).toFixed(2)+'deg) rotateY('+(x*4).toFixed(2)+'deg) translateY(-3px)';
        });
      });
      el.addEventListener('pointerleave',function(){cancelAnimationFrame(raf);el.style.transform='';});
    });
    document.querySelectorAll('.cert').forEach(function(el){
      el.addEventListener('pointermove',function(e){
        var r=el.getBoundingClientRect();
        el.style.setProperty('--mx',((e.clientX-r.left)/r.width*100)+'%');
        el.style.setProperty('--my',((e.clientY-r.top)/r.height*100)+'%');
      });
    });
  }
  /* filter/search transition: fade visible items, no layout thrash */
  function popVisible(){
    if(reduced())return;
    document.querySelectorAll('.proj-item,.tool-row').forEach(function(el){
      if(el.offsetParent!==null){el.classList.remove('m-pop');void el.offsetWidth;el.classList.add('m-pop');}
    });
  }
  document.querySelectorAll('[data-cat-filter]').forEach(function(b){
    b.addEventListener('click',function(){requestAnimationFrame(popVisible);});
  });
  ['projSearch','toolSearch'].forEach(function(id){
    var s=document.getElementById(id);
    if(s)s.addEventListener('input',function(){requestAnimationFrame(popVisible);});
  });
  /* back-to-top */
  var topBtn=document.getElementById('toTop');
  if(topBtn){
    var ticking=false;
    window.addEventListener('scroll',function(){
      if(!ticking){ticking=true;requestAnimationFrame(function(){
        topBtn.classList.toggle('show',window.scrollY>700);ticking=false;
      });}
    },{passive:true});
    topBtn.addEventListener('click',function(){
      window.scrollTo({top:0,behavior:reduced()?'auto':'smooth'});
    });
  }
  window.__phase125={tagged:all.length,reduced:reduced(),finePointer:fine,lowPower:lowPower};
})();

/* ---- Admin panel data (data/site.json): notice, notice cards, promo ----
   Notice/cards/promo only — hero/texts/design sync is intentionally NOT
   applied, so the current design copy is never overwritten. All values
   are rendered with textContent/createElement only, and links are
   accepted only when they are https:// URLs. If the fetch fails, the
   static fallback markup stays as-is. */
(function siteData(){
  function el(tag,cls,text){
    var e=document.createElement(tag);
    if(cls)e.className=cls;
    if(text)e.textContent=text;
    return e;
  }
  function safeHttps(url){
    if(typeof url!=='string')return '';
    url=url.trim();
    if(!/^https:\/\//i.test(url)||/[\s"'<>]/.test(url))return '';
    try{return new URL(url).protocol==='https:'?url:'';}catch(e){return '';}
  }
  function applyNotice(notice){
    var banner=document.getElementById('noticeBanner');
    if(!banner||!notice||typeof notice!=='object')return;
    if(notice.enabled===false){banner.style.display='none';return;}
    banner.style.display='';
    var tag=document.getElementById('noticeTag');
    if(tag&&typeof notice.tag==='string'&&notice.tag.trim())tag.textContent=notice.tag.trim();
    var p=document.getElementById('noticeText');
    if(!p||typeof notice.text!=='string')return;
    p.textContent='';
    if(typeof notice.strong==='string'&&notice.strong.trim())
      p.appendChild(el('strong','',notice.strong.trim()));
    var label=typeof notice.linkLabel==='string'?notice.linkLabel:'';
    var url=safeHttps(notice.linkUrl);
    var at=label?notice.text.indexOf(label):-1;
    if(at>=0&&url){
      p.appendChild(document.createTextNode(notice.text.slice(0,at)));
      var a=el('a','',label);
      a.href=url;a.target='_blank';a.rel='noopener noreferrer';
      p.appendChild(a);
      p.appendChild(document.createTextNode(notice.text.slice(at+label.length)));
    }else{
      p.appendChild(document.createTextNode(notice.text));
    }
  }
  function applyNoticeCards(data){
    var wrap=document.getElementById('noticeCards');
    if(!wrap)return;
    var list=(Array.isArray(data.noticeCards)&&data.noticeCards.length)
      ?data.noticeCards:(data.noticeCard?[data.noticeCard]:[]);
    wrap.textContent='';
    list.forEach(function(card){
      if(!card||typeof card!=='object')return;
      var name=typeof card.name==='string'?card.name.trim():'';
      if(card.enabled!==true||!name)return;
      var art=el('article','notice-card');
      var image=typeof card.image==='string'?card.image.trim():'';
      var imgSrc=safeHttps(image);
      if(!imgSrc&&/^(assets\/)?[A-Za-z0-9._-]+\.(jpe?g|png|webp)$/i.test(image))imgSrc=image;
      if(imgSrc){
        var img=el('img','notice-card-image');
        img.src=imgSrc;img.alt=name;img.loading='lazy';
        art.appendChild(img);
      }
      var body=el('div','notice-card-body');
      if(typeof card.badge==='string'&&card.badge.trim())
        body.appendChild(el('span','notice-tag',card.badge.trim()));
      body.appendChild(el('h3','',name));
      if(typeof card.description==='string'&&card.description.trim())
        body.appendChild(el('p','',card.description.trim()));
      var username=typeof card.telegramUsername==='string'
        ?card.telegramUsername.trim().replace(/^@/,''):'';
      if(/^[A-Za-z][A-Za-z0-9_]{4,31}$/.test(username)){
        var a=el('a','btn btn-red',
          (typeof card.contactLabel==='string'&&card.contactLabel.trim()
            ?card.contactLabel.trim():'Contact on Telegram')+' \u2197');
        a.href='https://t.me/'+username+'?text='+
          encodeURIComponent('Assalamu alaikum, I want to know about '+name+'.');
        a.target='_blank';a.rel='noopener noreferrer';
        body.appendChild(a);
      }
      art.appendChild(body);
      wrap.appendChild(art);
    });
  }
  function applyPromo(codes){
    var section=document.getElementById('promo');
    if(!section||!Array.isArray(codes))return;
    var now=new Date();
    var today=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+
      '-'+String(now.getDate()).padStart(2,'0');
    function expiryOk(p){
      return !p.expiry||(/^\d{4}-\d{2}-\d{2}$/.test(p.expiry)&&p.expiry>=today);
    }
    var usable=codes.filter(function(p){
      return p&&p.code&&p.active!==false&&expiryOk(p);
    });
    if(!usable.length)return;
    var input=document.getElementById('promoInput');
    var result=document.getElementById('promoResult');
    var applyBtn=document.getElementById('promoApplyBtn');
    if(!input||!result||!applyBtn)return;
    section.style.display='';
    var applies={course:'Course',tool:'Tool',both:'Course & Tools'};
    function discount(p){
      var v=String(p.discountValue==null?'':p.discountValue);
      return p.discountType==='percent'?v+'% off':v+' BDT off';
    }
    function check(){
      var target=(input.value||'').trim().toUpperCase().replace(/\s+/g,'');
      result.textContent='';
      if(!target)return;
      var promo=null;
      codes.forEach(function(p){
        if(!promo&&p&&String(p.code||'').trim().toUpperCase().replace(/\s+/g,'')===target)promo=p;
      });
      if(!promo||promo.active===false||!expiryOk(promo)){
        result.appendChild(el('p','promo-error',
          promo&&promo.expiry&&promo.expiry<today
            ?'This promo code has expired.'
            :'That code is not valid. Check it and try again.'));
        return;
      }
      result.appendChild(el('p','promo-discount',
        discount(promo)+' \u2014 '+(applies[promo.appliesTo]||'Course & Tools')));
      if(typeof promo.description==='string'&&promo.description.trim())
        result.appendChild(el('p','',promo.description.trim()));
      if(promo.expiry)
        result.appendChild(el('p','','Valid until '+promo.expiry+'.'));
      if(typeof promo.note==='string'&&promo.note.trim())
        result.appendChild(el('p','',promo.note.trim()));
      var claim=el('a','btn btn-red','Claim on Telegram \u2197');
      claim.target='_blank';claim.rel='noopener noreferrer';
      claim.href='https://t.me/Hunter_1B4H14?text='+encodeURIComponent(
        'Assalamu alaikum, I want to claim promo code '+promo.code+
        ' ('+discount(promo)+' on '+(applies[promo.appliesTo]||'Course & Tools')+').');
      result.appendChild(claim);
    }
    applyBtn.addEventListener('click',check);
    input.addEventListener('keydown',function(e){if(e.key==='Enter')check();});
  }
  if(!window.fetch)return;
  try{
    fetch('data/site.json',{cache:'no-store'})
      .then(function(r){return r.ok?r.json():null;})
      .then(function(data){
        if(!data||typeof data!=='object')return;
        applyNotice(data.notice);
        applyNoticeCards(data);
        applyPromo(data.promoCodes);
      })
      .catch(function(){/* static fallback stays */});
  }catch(e){/* static fallback stays */}
})();

/* ---- Anonymous views + star ratings (Abacus, no cookies) ----
   Same namespace/pools as the previous live site, so historical
   counts and votes carry over. Views increment only on the live
   hostname, once per session; elsewhere read-only. Fetch only
   (CSP connect-src allows the exact Abacus origin). */
(function viewsAndRatings(){
  var API='https://abacus.jasoncameron.dev',NS='darkibrahim193-tech-github-io';
  var isLive=location.hostname==='darkibrahim193-tech.github.io';
  function sget(s,k){try{return window[s].getItem(k);}catch(e){return null;}}
  function sset(s,k,v){try{window[s].setItem(k,v);}catch(e){}}
  var nextSlot=0,queue=[];
  function counter(action,key,prio){return new Promise(function(resolve,reject){queue.push({action:action,key:key,prio:(action==='hit'?0:(prio||2)),resolve:resolve,reject:reject});pump();});}
  function pump(){
    if(pump.busy)return;pump.busy=true;
    (function step(){
      if(!queue.length){pump.busy=false;return;}
      var bi=0;queue.forEach(function(q,i){if(q.prio<queue[bi].prio)bi=i;});
      var item=queue.splice(bi,1)[0],now=Date.now();
      var wait=Math.max(0,nextSlot-now);if(item.action==='hit')wait=Math.min(wait,700);
      nextSlot=Math.max(now,nextSlot)+100;
      setTimeout(function(){counterNow(item.action,item.key).then(item.resolve,item.reject);step();},wait);
    })();
  }
  function counterNow(action,key){
    var ctrl=('AbortController' in window)?new AbortController():null;
    var timer=ctrl?setTimeout(function(){ctrl.abort();},action==='hit'?30000:15000):null;
    var opts={cache:'no-store'};if(ctrl)opts.signal=ctrl.signal;
    return fetch(API+'/'+action+'/'+NS+'/'+key,opts).then(function(r){
      if(timer)clearTimeout(timer);
      if(r.status===404)return 0;
      if(!r.ok)throw new Error('counter '+r.status);
      return r.json().then(function(d){return Number(d&&d.value)||0;});
    }).catch(function(e){if(timer)clearTimeout(timer);throw e;});
  }
  function hitWithRetry(key,left){
    return counter('hit',key).catch(function(err){
      if(left<=1)throw err;
      return new Promise(function(r){setTimeout(r,4000);}).then(function(){return hitWithRetry(key,left-1);});
    });
  }
  function dhakaDate(){
    try{var s=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Dhaka',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
      if(/^\d{4}-\d{2}-\d{2}$/.test(s))return s;}catch(e){}
    return new Date().toISOString().slice(0,10);
  }
  function fmt(n){return n.toLocaleString('en-US');}
  var todayEl=document.getElementById('viewsToday'),totalEl=document.getElementById('viewsTotal');
  if(todayEl&&totalEl){
    var counted=sget('sessionStorage','di-view-counted')==='1';
    var action=(isLive&&!counted)?'hit':'get';
    Promise.all([counter(action,'views-'+dhakaDate(),1),counter(action,'views-total',1)])
      .then(function(v){
        if(!v[0]&&!v[1])throw new Error('counter unavailable');
        todayEl.textContent=fmt(v[0]);totalEl.textContent=fmt(v[1]);
        if(action==='hit')sset('sessionStorage','di-view-counted','1');
      })
      .catch(function(){todayEl.textContent='—';totalEl.textContent='—';});
  }
  function fetchAverage(slug,prio){
    var keys=[];[1,2,3,4,5].forEach(function(st){keys.push('rating-'+slug+'-'+st);keys.push('rating-'+slug+'-x'+st);});
    return Promise.all(keys.map(function(k){return counter('get',k,prio||2);})).then(function(counts){
      var total=0,sum=0;
      [1,2,3,4,5].forEach(function(st,i){var net=Math.max(0,counts[i*2]-counts[i*2+1]);total+=net;sum+=net*st;});
      return{count:total,sum:sum,average:total?sum/total:0};
    });
  }
  var footer={count:null,sum:0};
  function renderFooter(){
    var avg=document.getElementById('ratingAverage'),cnt=document.getElementById('ratingCount');
    if(!avg||!cnt||footer.count===null)return;
    avg.textContent=footer.count?(footer.sum/footer.count).toFixed(1)+' / 5':'—';
    cnt.textContent=fmt(footer.count);
    if(footer.count>0)sset('localStorage','di-footer-rating',JSON.stringify({count:footer.count,sum:footer.sum,ts:Date.now()}));
  }
  (function paintFooter(){
    try{var c=JSON.parse(sget('localStorage','di-footer-rating'));
      if(c&&c.count>0&&Date.now()-c.ts<6*60*60*1000){footer={count:c.count,sum:c.sum};renderFooter();return;}}catch(e){}
    var loaded=false;
    function load(){if(loaded)return;loaded=true;
      fetchAverage('global',1).then(function(r){footer={count:r.count,sum:r.sum};renderFooter();
        if(!r.count){loaded=false;setTimeout(load,15000);}})
      .catch(function(){loaded=false;setTimeout(load,15000);});}
    var avg=document.getElementById('ratingAverage');
    if(avg&&'IntersectionObserver' in window){
      var io=new IntersectionObserver(function(es){if(es.some(function(en){return en.isIntersecting;})){io.disconnect();load();}},{rootMargin:'200px'});
      io.observe(avg);setTimeout(load,20000);
    }else setTimeout(load,4000);
  })();
  var widgets={},pools={};
  function stored(slug){var v=parseInt(sget('localStorage','di-rating-'+slug),10);return(v>=1&&v<=5)?v:0;}
  function paint(w,value){w.buttons.forEach(function(b,i){b.classList.toggle('is-filled',i<value);b.setAttribute('aria-pressed',i<value?'true':'false');});}
  function setLabel(slug,text){(widgets[slug]||[]).forEach(function(w){w.label.textContent=text;});}
  function poolState(slug){
    if(!pools[slug]){pools[slug]={count:null,sum:0,loading:null};
      try{var c=JSON.parse(sget('localStorage','di-rating-stats-'+slug));
        if(c&&c.count>0&&Date.now()-c.ts<6*60*60*1000){pools[slug].count=c.count;pools[slug].sum=c.sum;pools[slug].fresh=true;}}catch(e){}}
    return pools[slug];
  }
  function renderCount(slug){
    var st=poolState(slug);
    var text=st.count===null?'★ —':(!st.count?'No ratings yet':'★ '+(st.sum/st.count).toFixed(1)+' · '+fmt(st.count)+(st.count===1?' rating':' ratings'));
    (widgets[slug]||[]).forEach(function(w){if(w.countEl)w.countEl.textContent=text;});
  }
  function saveCache(slug){var st=poolState(slug);if(st.count!==null)sset('localStorage','di-rating-stats-'+slug,JSON.stringify({count:st.count,sum:st.sum,ts:Date.now()}));}
  function loadPool(slug){
    var st=poolState(slug);renderCount(slug);
    if(st.fresh||st.loading)return st.loading;
    st.loading=fetchAverage(slug).then(function(r){st.count=r.count;st.sum=r.sum;st.fresh=true;saveCache(slug);renderCount(slug);})
      .catch(function(){st.loading=null;});
    return st.loading;
  }
  var poolObserver=('IntersectionObserver' in window)?new IntersectionObserver(function(es){
    es.forEach(function(en){if(en.isIntersecting){poolObserver.unobserve(en.target);var el=en.target;
      setTimeout(function(){var r=el.getBoundingClientRect();
        if(r.bottom>-400&&r.top<window.innerHeight+400)loadPool(el.getAttribute('data-rating-slug'));
        else poolObserver.observe(el);},350);}});
  },{rootMargin:'200px'}):null;
  function rate(slug,value){
    var old=stored(slug),wasLoaded=poolState(slug).count!==null;
    if(old===value){setLabel(slug,'Your rating '+value+'★ is already saved — tap another star to change');return;}
    if(!isLive){setLabel(slug,'Rating works on the live website');return;}
    (widgets[slug]||[]).forEach(function(w){w.buttons.forEach(function(b){b.disabled=true;});paint(w,value);});
    setLabel(slug,'Saving your rating…');
    hitWithRetry('rating-'+slug+'-'+value,3).then(function(){
      sset('localStorage','di-rating-'+slug,String(value));
      (widgets[slug]||[]).forEach(function(w){w.buttons.forEach(function(b){b.disabled=false;});});
      setLabel(slug,'Thanks! You rated '+value+'★ — tap another star to change');
      if(wasLoaded){var st=poolState(slug);if(!old)st.count+=1;st.sum+=value-(old||0);saveCache(slug);renderCount(slug);}
      if(footer.count!==null){if(!old)footer.count+=1;footer.sum+=value-(old||0);renderFooter();}
      var secondary=['rating-global-'+value];
      if(old){secondary.push('rating-'+slug+'-x'+old);secondary.push('rating-global-x'+old);}
      secondary.forEach(function(k){hitWithRetry(k,3).catch(function(){});});
    }).catch(function(){
      (widgets[slug]||[]).forEach(function(w){w.buttons.forEach(function(b){b.disabled=false;});paint(w,old);});
      setLabel(slug,'Could not save rating — please tap a star again');
    });
  }
  function createWidget(slug,title,kind){
    var wrap=document.createElement('div');wrap.className='star-rating';wrap.setAttribute('data-rating-slug',slug);
    var stars=document.createElement('span');stars.className='stars';stars.setAttribute('role','group');stars.setAttribute('aria-label','Rate '+title);
    var countEl=document.createElement('span');countEl.className='star-count';
    var label=document.createElement('span');label.className='star-label';label.setAttribute('role','status');label.setAttribute('aria-live','polite');
    var widget={wrap:wrap,label:label,countEl:countEl,buttons:[]};
    [1,2,3,4,5].forEach(function(value){
      var btn=document.createElement('button');btn.type='button';btn.className='star-btn';btn.textContent='★';
      btn.setAttribute('aria-label','Rate '+title+' '+value+(value===1?' star':' stars'));
      btn.addEventListener('mouseenter',function(){paint(widget,value);});
      btn.addEventListener('mouseleave',function(){paint(widget,stored(slug));});
      btn.addEventListener('focus',function(){paint(widget,value);});
      btn.addEventListener('blur',function(){paint(widget,stored(slug));});
      btn.addEventListener('click',function(){rate(slug,value);});
      stars.appendChild(btn);widget.buttons.push(btn);
    });
    var mine=stored(slug);
    label.textContent=mine?'Your rating: '+mine+'★':(kind==='app'?'Rate this app':'Rate this tool');
    paint(widget,mine);
    wrap.appendChild(stars);wrap.appendChild(countEl);wrap.appendChild(label);
    (widgets[slug]=widgets[slug]||[]).push(widget);
    renderCount(slug);
    if(poolObserver)poolObserver.observe(wrap);else setTimeout(function(){loadPool(slug);},2000);
    return wrap;
  }
  document.querySelectorAll('.tool-row[data-rating-slug]').forEach(function(card){
    card.appendChild(createWidget(card.getAttribute('data-rating-slug'),card.getAttribute('data-rating-title')||'this tool','tool'));
  });
  var safephoneMount=document.getElementById('safephoneRating');
  if(safephoneMount)safephoneMount.appendChild(createWidget('safephone-bd','SafePhone BD','app'));
  /* PDF star popup: no PDF cards/links on this homepage, so no
     PDF pools are mounted here (previous live pools untouched). */
})();
