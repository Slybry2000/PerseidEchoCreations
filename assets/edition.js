(() => {
  'use strict';
  const $ = (s,root=document)=>root.querySelector(s);
  const $$ = (s,root=document)=>Array.from(root.querySelectorAll(s));
  const toggle=$('.toggle'), menu=$('#mainmenu');
  function expand(open){
    if(open===menu.classList.contains('open'))return;
    toggle.textContent=open?'Close':'Menu';
    toggle.setAttribute('aria-expanded',String(open));
    menu.classList.toggle('open',open);
  }
  toggle.onclick=()=>expand(!menu.classList.contains('open'));
  document.addEventListener('click',e=>{ if(!toggle.contains(e.target)) expand(false) });
  document.addEventListener('focusin',e=>{ if(!e.target.closest('.mast')) expand(false) });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && menu.classList.contains('open')) { expand(false); toggle.focus() }
  });
  const replay=$('.replay');
  if(replay) replay.onclick=()=>$('.poster iframe').contentWindow.postMessage('play','*');
  const room=$('.library');
  if(!room) return;
  const books=$$('.volume'), dots=$$('.dots button'), rack=$('.books'), view=$('.view');
  const titles=books.map(b=>b.dataset.name), keys=books.map(b=>b.dataset.slug);
  const spread=$('#reader'), chapters=$$('.chapter'), cinema=$('#cinema');
  const media=matchMedia('(prefers-reduced-motion:reduce)');
  let selected=3, touch, ignoreUntil=0, catalog=false, ready=0;
  const art=books.map(b=>$('.drawing',b));
  const shown=new Set([selected]);
  const wrap=(n,max=7)=>(n+max)%max;
  const route=(type,i=selected)=>'#'+type+'/'+keys[wrap(i)];
  // Seek the existing timelines together, keeping the original SVG and textures in memory.
  function playCover(i) {
    if(media.matches)return;
    for(const animation of art[i].getAnimations({subtree:true}))animation.currentTime=0;
  }
  function setBook(i) {
    // Reset a previously seen cover while it is still hidden. New covers are parked at frame zero.
    if(i!==selected && !catalog){
      if(shown.has(i))playCover(i);
      shown.add(i);
    }
    selected=i;
    books.forEach((b,j)=>{
      const chosen=i===j;
      b.classList.toggle('current',chosen);
      b.setAttribute('aria-pressed',String(chosen));
      b.setAttribute('aria-label',(chosen && !catalog?'Open ':'Show ')+titles[j]);
      dots[j].setAttribute('aria-pressed',String(chosen));
    });
    $('#now').textContent='Book '+(i+1)+' of 7. '+titles[i]+'. '+$('.promise',books[i]).textContent;

  }
  function switchMode(open){
    const changed=open!==catalog;
    // A deep link or a switch from the grid should start at the correct pose.
    if(changed||!ready){
      room.classList.remove('bound-books');
      cancelAnimationFrame(ready);
      ready=requestAnimationFrame(()=>{
        ready=requestAnimationFrame(()=>room.classList.add('bound-books'));
      });
    }
    catalog=open;
    room.classList.toggle('catalog',open);
    if(changed)$('span',view).textContent=open?'Back to shelf':'All covers';
    $('.again').hidden=media.matches;
    if(changed && open)books.forEach((_,i)=>{playCover(i);shown.add(i)});
  }
  media.addEventListener('change',()=>{switchMode(catalog);setBook(selected)});
  function go(to,replace=false){
    if(location.hash!==to)history[replace?'replaceState':'pushState']({},'',to);
    sync();
  }
  function closeReader(){
    if(!spread?.open)return;
    clearTimeout(runTimer);
    spread.close();
    (books[selected].offsetParent?books[selected]:$('.read')).focus({preventScroll:true});
  }
  function sync(){
    const [mode,slug]=location.hash.slice(1).split('/');
    const i=keys.indexOf(slug);
    if(cinema.open)cinema.close();
    room.classList.toggle('reading',mode==='read'&&i>=0);
    if(mode!=='read'||i===-1)closeReader();
    const bookRoute=['index','shelf','read','services','main','top',''].includes(mode);
    if(!ready || bookRoute){
      if(bookRoute && mode!=='main'){
        const box=rack.getBoundingClientRect();
        if(mode===''||mode==='top'){ if(window.scrollY)window.scrollTo({top:0,behavior:'instant'}) }
        else if(box.top<0||box.top>innerHeight*.72||(mode==='index'&&innerWidth<=720))
          window.scrollTo({top:Math.max(0,window.scrollY+box.top-(innerWidth<=720?24:96)),behavior:'instant'});
      }
      switchMode(mode==='index');
      setBook(i>=0?i:mode==='index'?selected:3);
      if(mode==='read' && i>=0)openChapter(i);
    }
  }
  function step(n){
    go(route(spread?.open?'read':'shelf',selected+n),!!spread?.open);
  }
  function leave(){
    go(route('shelf'),true);
  }
  books.forEach((b,i)=>{
    b.onclick=()=>{
      if(performance.now()<ignoreUntil)return;
      go(route(!catalog&&selected===i?'read':'shelf',i));
    };
    dots[i].onclick=()=>go(route('shelf',i));
  });
  $('.next').onclick=()=>step(1);
  $('.prev').onclick=()=>step(-1);
  $('.read').onclick=()=>go(route('read'));
  $('.again').onclick=()=>playCover(selected);
  view.onclick=()=>go(catalog?route('shelf'):'#index');
  $('a[href="#index"]').onclick=e=>{
    if(!e.ctrlKey&&!e.metaKey){e.preventDefault();go('#index')}
  };
  window.addEventListener('hashchange',sync);
  window.addEventListener('pageshow',e=>{if(e.persisted)sync()});
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||e.defaultPrevented||menu.classList.contains('open'))return;
    if(cinema.open||e.target.closest('input,textarea,select,video'))return;
    if(e.key==='Escape'&&catalog){go(route('shelf'));return}
    if(!spread?.open && (catalog||room.getBoundingClientRect().bottom<innerHeight*.42))return;
    if(['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();step(e.key==='ArrowRight'?1:-1);
      if(e.target.closest('.volume'))books[selected].focus({preventScroll:true});
    }
  });
  rack.addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null},{passive:true});
  // Cancel only horizontal gestures. Otherwise a fling can consume the next tap.
  rack.addEventListener('touchmove',e=>{
    if(catalog||!touch||!e.cancelable||e.touches.length!==1)return;
    const dx=Math.abs(e.touches[0].clientX-touch.clientX);
    const dy=Math.abs(e.touches[0].clientY-touch.clientY);
    if(dx>7 && dx>dy*1.65)e.preventDefault();
  },{passive:false});
  rack.addEventListener('touchcancel',()=>{touch=null});
  rack.addEventListener('touchend',e=>{
    if(catalog||!touch)return;
    const dx=e.changedTouches[0].clientX-touch.clientX;
    const dy=e.changedTouches[0].clientY-touch.clientY;
    if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.65){
      if(e.cancelable)e.preventDefault();
      ignoreUntil=e.defaultPrevented?0:performance.now()+250;
      step(-Math.sign(dx));
    }
    touch=null;
  },{passive:false});

  // Play the original encode first where the browser supports it, with a local WebM fallback.
  const films=$$('.film'), movie=$('video',cinema), issue=$('.play-issue');
  let clip=0, playId=0, lastFilm;
  function playFilm(n){
    clip=wrap(n,films.length);
    const card=films[clip], source=$('a',card).href, story=$('h3 a',card);
    const name=story.textContent;
    const formats=[source,source.replace(/\.mp4$/,'.webm')];
    if(!movie.canPlayType('video/mp4; codecs="avc1.42E01E"'))formats.reverse();
    const id=++playId;
    if(!cinema.open){
      lastFilm=document.activeElement;
      cinema.showModal();
    }
    $('#filmname').textContent=name;
    movie.setAttribute('aria-label',name);
    movie.poster=$('img',card).src;
    $('.story',cinema).href=story.href;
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
  let runTimer;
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
    spread.style.setProperty('--stock',books[i].style.getPropertyValue('--stock'));
    $('.edition').textContent='0'+(i+1)+' / 07';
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
  sync();
})();
