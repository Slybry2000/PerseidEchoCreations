// Home page: the sky, the seven chapters, the book reader and the films.
(() => {
  'use strict';
  const $ = (s,root=document)=>root.querySelector(s);
  const $$ = (s,root=document)=>Array.from(root.querySelectorAll(s));
  const root=document.documentElement, mast=$('.mast'), toggle=$('.toggle'), menu=$('#mainmenu');
  const media=matchMedia('(prefers-reduced-motion:reduce)');
  function expand(open){
    if(open===menu.classList.contains('open'))return;
    toggle.textContent=open?'Close':'Menu';toggle.setAttribute('aria-expanded',String(open));menu.classList.toggle('open',open);
  }
  toggle.onclick=()=>expand(!menu.classList.contains('open'));
  document.addEventListener('click',e=>{ if(!toggle.contains(e.target)) expand(false) });
  document.addEventListener('focusin',e=>{ if(!e.target.closest('.mast')) expand(false) });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&menu.classList.contains('open')){expand(false);toggle.focus()} });

  const chaps=$$('.chap'), keys=chaps.map(c=>c.dataset.slug), titles=chaps.map(c=>c.dataset.name);
  const spread=$('#reader'), chapters=$$('.chapter'), cinema=$('#cinema'), pile=$('.pile'), spines=$$('.pile a');
  const wrap=(n,max=7)=>(n+max)%max;
  let selected=0, sky=null, live=-1;

  // ---- colors of the header follow whatever is underneath it
  // Only touch a style when its value really changed: the browser re-measures the page after every touch.
  const seen=new WeakMap(), put=(el,k,v)=>{let o=seen.get(el);if(!o)seen.set(el,o={});if(o[k]!==v){o[k]=v;el.style.setProperty(k,v)}};
  const zones=$$('[data-on]');
  function tone(){
    let on='#fff3d8',off='#0d0f1c',flip='none';
    const hit=zones.find(z=>{const r=z.getBoundingClientRect();return r.top<=44&&r.bottom>44});
    if(hit&&hit.classList.contains('chap')){
      const n=live>=0&&live<7?live:chaps.indexOf(hit),s=getComputedStyle(chaps[n]);on=s.getPropertyValue('--type').trim();off=s.getPropertyValue('--stock').trim();
      if(['automation','playbooks'].includes(keys[n]))flip='brightness(0)';
    } else if(hit){const v=hit.dataset.on;if(v==='ink'){on='#171714';off='#f4f2eb'}else if(v!=='sky'&&v!=='cream'){[on,off]=v.split(',')}}
    put(mast,'--hb',hit&&!hit.matches('.hero5,.chap,.fin')&&hit.getBoundingClientRect().top<=0?getComputedStyle(hit).backgroundColor:'none');
    put(mast,'--on',on);put(mast,'--off',off);put(mast,'--markf',flip);
  }
  function chapter(i){
    live=i;
    chaps.forEach((c,k)=>c.classList.toggle('on',k===i));
    spines.forEach((a,k)=>k===i?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'));
    if(i>=0&&i<7)selected=i;
    tone();
  }
  // Text leaves before the next color lands, so it is never unreadable.
  function chapterFromScroll(){
    let now=-1;
    chaps.forEach((c,i)=>{const r=c.getBoundingClientRect(),q=-r.top/r.height;if(q>-.075&&q<.47)now=i});
    const last=chaps[6].getBoundingClientRect(), after=last.bottom<innerHeight*.35;
    if(now!==live||after){ if(after)now=99; if(now!==live)chapter(now) }
  }

  // ---- things that move with scroll on the opaque sheets
  const quote=$('.voice5 blockquote'), words=quote?$$('span',quote):[], stairs=$$('.stairs li'), reels=$$('.reel'), ptr=$('.ask5 .ptr'), real=$('.who5 .real');
  const front=$('.hero5 .in'), c01=x=>Math.max(0,Math.min(1,x)), io=t=>t*t*(3-2*t), out=t=>1-Math.pow(1-t,3);
  let queued=false, lastY=scrollY;
  function scene(){
    queued=false;
    const h=innerHeight,y=scrollY;
    chapterFromScroll();tone();
    pile.classList.toggle('show',chaps[0].getBoundingClientRect().top<h*.15&&chaps[6].getBoundingClientRect().bottom>h*.7);
    if(Math.abs(y-lastY)>6){mast.classList.toggle('away',y>lastY&&y>h*.6&&!(live>=0&&live<7)&&!menu.contains(document.activeElement));lastY=y}
    const g=c01(1-(y/h-.04)/.2);if(front){put(front,'--gone',g.toFixed(3));front.style.visibility=g?'':'hidden'}
    if(media.matches)return;
    if(quote){const r=quote.getBoundingClientRect(),p=c01((h*.86-r.top)/(r.height+h*.32));words.forEach((w,i)=>put(w,'--k',c01(p*words.length*1.08-i).toFixed(2)))}
    if(innerWidth>720)stairs.forEach((li,i)=>{const r=li.parentNode.getBoundingClientRect(),p=c01((h*1.02-r.top)/(h*.62)-i*.16);put(li,'--k',out(p).toFixed(3))});
    reels.forEach((el,i)=>{const n=reels[i+1];if(!n)return;const p=c01(1-n.getBoundingClientRect().top/h);put(el,'transform',p>0&&p<1?`scale(${1-.07*p}) rotate(${-1.6*p}deg)`:'');put(el,'filter',p>0?`brightness(${1-.55*p})`:'')});
    if(ptr){const p=c01((h-ptr.getBoundingClientRect().top)/(h*.9));put(ptr,'--k',io(p).toFixed(3))}
    if(real){const r=real.parentNode.getBoundingClientRect(),p=c01((h*.5-r.top)/(h*.56));put(real,'--k',io(p).toFixed(3))}
  }
  addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(scene)}},{passive:true});
  addEventListener('resize',scene);
  // Stacked films: tabbing to one that is covered brings it back to the front.
  reels.forEach((el,i)=>el.addEventListener('focusin',e=>{
    const n=reels[i+1];if(e.target.matches(':focus-visible')&&n&&n.getBoundingClientRect().top<innerHeight*.5)scrollTo({top:el.previousElementSibling.getBoundingClientRect().top+scrollY,behavior:'instant'});
  }));
  const eye=new IntersectionObserver(l=>l.forEach(e=>{const v=e.target;if(e.isIntersecting&&!media.matches){if(!v.src)v.src=v.dataset.src;v.play().catch(()=>{})}else v.pause()}),{rootMargin:'20% 0px'});
  $$('.reel video').forEach(v=>eye.observe(v));

  // ---- the sky itself
  const canvas=$('#night');
  const fallback=()=>{root.classList.add('nogl');chaps.forEach(c=>$$('.flat img',c).forEach(i=>{i.src=i.dataset.src}))};
  try{
    const names=titles;
    const go=()=>{sky=PerseidScene.start({canvas,mode:'home',names,onReady(){root.classList.add('lit')}});window.__sky=sky;openFromHash()};
    // The inside pages of the books are drawn with the site's typeface.
    document.fonts.load('800 60px Press').catch(()=>{});
    // After the rest of this script has run, because a link straight to a book needs all of it.
    queueMicrotask(()=>{try{go()}catch(e){fallback();openFromHash()}});
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});
  }catch(e){fallback()}
  addEventListener('pointerdown',e=>{if(sky&&!e.target.closest('a,button,dialog,input,summary'))sky.echo(e.clientX,e.clientY)});
  // Books in the sky are clickable; the canvas sits under the page, so listen on the window.
  addEventListener('click',e=>{
    if(!sky||e.defaultPrevented||e.target.closest('a,button,dialog,input,summary,header,.txt'))return;
    if(!e.target.closest('.hero5,.chap,main,body')||zones.some(z=>!z.matches('.hero5,.chap,.fin')&&z.contains(e.target)))return;
    const i=sky.pick(e.clientX,e.clientY);if(i<0)return;
    if(live===i)read(i);else jump(i);
  });
  addEventListener('pointermove',e=>{if(sky)document.body.style.cursor=!e.target.closest('a,button,dialog,.txt')&&!zones.some(z=>!z.matches('.hero5,.chap,.fin')&&z.contains(e.target))&&sky.pick(e.clientX,e.clientY)>=0?'pointer':''},{passive:true});

  function jump(i,smooth=true){
    const t=chaps[i].getBoundingClientRect().top+scrollY+2;
    scrollTo({top:t,behavior:smooth&&!media.matches&&Math.abs(t-scrollY)<innerHeight*3?'smooth':'instant'});
  }
  spines.forEach((a,i)=>a.onclick=e=>{e.preventDefault();jump(i)});
  $('a[href="#index"]').onclick=e=>{if(!e.ctrlKey&&!e.metaKey){e.preventDefault();jump(0)}};

  // ---- opening a book: the 3D cover swings open, then the page you can use slides up
  let opener=null, opening=0, runTimer;
  function read(i,quick){
    selected=i;opener=document.activeElement;
    if(location.hash!=='#read/'+keys[i])history.replaceState({},'','#read/'+keys[i]);
    if(sky){sky.open(i,true);root.classList.add('opening5')}
    clearTimeout(opening);opening=setTimeout(()=>openChapter(i),quick||media.matches||!sky?0:620);
  }
  function leave(){
    clearTimeout(runTimer);clearTimeout(opening);
    if(spread.open)spread.close();
    root.classList.remove('opening5');
    if(sky)keys.forEach((_,i)=>sky.open(i,false));
    history.replaceState({},'',location.pathname+location.search);
    if(opener&&opener.focus)opener.focus({preventScroll:true});
  }
  function step(n){
    if(sky)sky.open(selected,false);
    selected=wrap(selected+n);jump(selected,false);
    history.replaceState({},'','#read/'+keys[selected]);if(sky)sky.open(selected,true);openChapter(selected);
  }
  $$('[data-read]').forEach(b=>b.onclick=()=>read(+b.dataset.read));
  document.addEventListener('keydown',e=>{
    if(!spread.open||cinema.open||e.target.closest('input,textarea,select,[contenteditable]'))return;
    if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
  });
  function openFromHash(){
    const [mode,slug]=location.hash.slice(1).split('/'),i=keys.indexOf(slug);
    if(mode==='index'||mode==='services')jump(0,false);
    else if((mode==='shelf'||mode==='read')&&i>=0){jump(i,false);if(mode==='read')read(i,true)}
    scene();
  }
  addEventListener('hashchange',openFromHash);
  // Play the original encode first where the browser supports it, with a local WebM fallback.
  const STORY=['/work/scoring-app-website/','/work/lost-inquiries-contact-form/','/video/'], STILL=['club','travel','brief'];
  // The film list lives in the video book, so a film can play without a card of its own.
  const films=$$('.featurettes [data-film]').map((a,i)=>({src:a.href,name:a.getAttribute('aria-label').replace('Play ',''),story:STORY[i],still:`/assets/night/loop-${STILL[i]}.jpg`})), movie=$('video',cinema), issue=$('.play-issue');
  let clip=0, playId=0, lastFilm;
  function playFilm(n){
    clip=wrap(n,films.length);
    const {src:source,name,story,still}=films[clip];
    const formats=[source,source.replace(/\.mp4$/,'.webm')];
    if(!movie.canPlayType('video/mp4; codecs="avc1.42E01E"'))formats.reverse();
    const id=++playId;
    if(!cinema.open){
      lastFilm=document.activeElement;
      cinema.showModal();
    }
    $('#filmname').textContent=name;
    movie.setAttribute('aria-label',name);
    movie.poster=still;
    $('.story',cinema).href=story;
    $('.story',cinema).textContent=clip===2?'Video services ↗':'Project story ↗';
    $('#savefilm').href=source;
    issue.hidden=true;
    function start(k){
      if(id!==playId||!cinema.open)return;
      movie.onerror=null;
      movie.pause();
      movie.src=formats[k];
      movie.onerror=()=>{
        if(id!==playId)return;
        if(k===0)start(1);
        else issue.hidden=false;
      };
      movie.play().catch(()=>{ /* User-initiated playback remains available via native controls. */ });
    }
    start(0);
  }
  $$('[data-film]').forEach(el=>el.onclick=e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey)return;
    e.preventDefault();playFilm(+el.dataset.film);
  });
  $('.stop').onclick=()=>cinema.close();
  $('.next-clip').onclick=()=>playFilm(clip+1);
  $('.back-clip').onclick=()=>playFilm(clip-1);
  cinema.onclick=e=>{if(e.target===cinema)cinema.close()};
  cinema.addEventListener('close',()=>{
    if(cinema.open)return;
    ++playId;
    movie.onerror=null;movie.pause();movie.removeAttribute('src');movie.removeAttribute('poster');movie.load();
    lastFilm?.focus({preventScroll:true});
  });
  window.addEventListener('pagehide',()=>{ if(cinema.open)cinema.close();movie.pause() });
  const run=$('#run'), steps=$$('.route li'), counter=$('#run-status');
  function prepare(){
    clearTimeout(runTimer);
    steps.forEach(li=>li.classList.remove('done'));
    run.disabled=false;
    run.textContent='Run sample inquiry';
    counter.textContent='A simulation. No message leaves this page.';
  }
  function openChapter(i){
    if(!spread)return;
    prepare();
    chapters.forEach((chapter,n)=>{chapter.hidden=i!==n});
    spread.style.setProperty('--stock',chaps[i].style.getPropertyValue('--stock'));
    $('.edition').textContent='0'+(i+1)+' / 07';
    spread.style.setProperty('--back',chaps[i].style.getPropertyValue('--stock'));
    spread.setAttribute('aria-label',titles[i]+' book');
    if(!spread.open)spread.showModal();
    spread.scrollTo({top:0,behavior:'instant'});
  }
  $('.shut').onclick=leave;
  $('.prevpage').onclick=()=>step(-1);
  $('.nextpage').onclick=()=>step(1);
  spread.onclick=e=>{if(e.target===spread)leave()};
  spread.addEventListener('cancel',e=>{e.preventDefault(); leave()});
  $$('.choice').forEach(group=>{
    const panes=Array.from(group.nextElementSibling.children);
    const buttons=$$('button',group);
    buttons.forEach((button,i)=>button.onclick=()=>{
      buttons.forEach((item,k)=>item.setAttribute('aria-pressed',String(i===k)));
      panes.forEach((pane,k)=>{pane.hidden=i!==k});
      $('#design-note').hidden=true;
    });
  });
  $$('.mock').forEach((el,i)=>el.onclick=()=>{
    const note=$('#design-note');
    note.textContent=i?'This takes a visitor straight to a request for dates and travelers. They already know what they’ll get back.':'“Learn more” leaves visitors guessing. Try the After version to see which details are worth putting up front.';
    note.hidden=false;
  });
  run.onclick=()=>{
    prepare();
    run.disabled=true;
    run.textContent='Processing…';
    counter.textContent='New inquiry received.';
    let n=0;
    function tick(){
      steps[n].classList.add('done');
      counter.textContent=['Job saved to the request list.','Confirmation prepared.','All three steps complete. Your turn to quote.'][n];
      if(++n<steps.length)runTimer=setTimeout(tick,media.matches?0:710);
      else{run.textContent='Run it again';run.disabled=false}
    }
    runTimer=setTimeout(tick,media.matches?0:490);
  };
  const tasks=$$('.tasks input');
  function tally(){
    const completed=tasks.filter(task=>task.checked).length;
    $('#tasks-done').textContent=completed===tasks.length?'✓ All done. Ready to file.':completed+' of '+tasks.length+' done';
  }
  tasks.forEach(box=>box.onchange=tally);
  $('#clear').onclick=()=>{ tasks.forEach(box=>box.checked=false); tally() };
  const draft=$('.draft p'), approve=$('#approve'), alternate=$('#rewrite'), postStatus=$('#post-status');
  const options=[draft.textContent,'No partner for doubles? Put your name on the board by 6:45 Friday. We’ll pair you up before the first break.'];
  let version=0,approved=false;
  function approval(update){
    approved=update;
    approve.textContent=approved?'Undo approval':'Approve draft';
    approve.disabled=!draft.textContent.trim();
    postStatus.textContent=approved?'✓ Approved for Friday in this demo. Nothing was published.':'Edit the caption above. This is a practice post.';
  }
  draft.oninput=()=>approval(false);
  alternate.onclick=()=>{version=1-version;draft.textContent=options[version];approval(false)};
  approve.onclick=()=>approval(!approved);
  scene();
})();
