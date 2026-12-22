// Service pages: the page's own book, in 3D, on its own color.
(() => {
  'use strict';
  const box=document.querySelector('.svc5'),canvas=document.querySelector('#night');
  if(!box||!canvas)return;
  const flat=()=>{document.documentElement.classList.add('nogl');box.querySelectorAll('.flat img').forEach(i=>{i.src=i.dataset.src})};
  try{
    const sky=PerseidScene.start({canvas,mode:'single',slug:box.dataset.slug,onReady(){document.documentElement.classList.add('lit')}});
    window.__sky=sky;
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();flat()});
    box.addEventListener('pointerdown',e=>{if(!e.target.closest('a,button')){const r=canvas.getBoundingClientRect();sky.echo(e.clientX-r.left,e.clientY-r.top)}});
  }catch(e){flat()}
})();
