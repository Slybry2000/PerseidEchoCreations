(() => {
  'use strict';
  // Slim header after the first screen on larger windows.
  const mast=document.querySelector('.mast');
  // Phone bar with the next step. Hidden while another "Book" button is already on screen.
  const bar=document.querySelector('.nextbar');
  const seen=new Set();
  let past=false;
  const paint=()=>{ if(bar) bar.classList.toggle('show',past&&!seen.size) };
  if(mast) {
    const onScroll=()=>{
      const limit=innerHeight*.75;
      mast.classList.toggle('stuck',scrollY>limit);
      past=scrollY>220;
      paint();
    };
    addEventListener('scroll',onScroll,{passive:true});
    onScroll();
  }
  if(bar && 'IntersectionObserver' in window) {
    const eye=new IntersectionObserver(list=>{
      list.forEach(e=>e.isIntersecting?seen.add(e.target):seen.delete(e.target));
      paint();
    });
    document.querySelectorAll('main .go[data-book],footer').forEach(el=>eye.observe(el));
  }
})();
