import {categories,youtubeId,loadData,node,thumbnail} from './shared.js';
const $=s=>document.querySelector(s);
let videos=[],filter='all';
function play(v) {
  $('#player-title').textContent=v.title;
  const frame=node('iframe');frame.src=`https://www.youtube-nocookie.com/embed/${youtubeId(v.url)}?autoplay=1&rel=0`;frame.title=v.title;frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';
  $('#player-frame').replaceChildren(frame);$('#youtube-link').href=`https://www.youtube.com/watch?v=${youtubeId(v.url)}`;
  $('#player-dialog').showModal();
}
$('#close-player').onclick=()=>$('#player-dialog').close();
$('#player-dialog').addEventListener('close',()=>$('#player-frame').replaceChildren());
$('#player-dialog').addEventListener('click',e=>{if(e.target===$('#player-dialog'))$('#player-dialog').close();});
function render() {
  const query=$('#search').value.trim().toLocaleLowerCase().replace(/\s/g,'');
  const visible=videos.filter(v=>(filter==='all'||v.category===filter)&&v.title.toLocaleLowerCase().replace(/\s/g,'').includes(query));
  $('#results').textContent=`${categories[filter]||'전체 게임'} · ${visible.length}개 영상`;
  const cards=visible.map(v=>{
    const card=node('article','video-card');const button=node('button','card-media');button.setAttribute('aria-label',`${v.title} 영상 재생`);button.append(thumbnail(v),node('span','play-bubble','▶'));button.onclick=()=>play(v);
    const info=node('div','card-info');const badge=node('span','badge',categories[v.category]);const title=node('h3');const titleButton=node('button','title-button',v.title);titleButton.onclick=()=>play(v);title.append(titleButton);info.append(badge,title,node('p','card-description',v.description||'무똑딱이 게임 · 플레이 영상'));card.append(button,info);return card;
  });
  $('#video-grid').replaceChildren(...cards);$('#empty').hidden=visible.length>0;
}
document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;document.querySelectorAll('[data-filter]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b));});render();});
$('#search').addEventListener('input',render);
$('#reset').onclick=()=>{$('#search').value='';document.querySelector('[data-filter="all"]').click();};
try {
  videos=(await loadData()).videos.filter(v=>v.visible&&youtubeId(v.url));$('#total-count').textContent=String(videos.length);
  const featured=videos.find(v=>v.featured)||videos[0];
  if(featured) {
    const button=node('button','feature-media');button.setAttribute('aria-label',`${featured.title} 대표 영상 재생`);const img=thumbnail(featured);img.loading='eager';button.append(img,node('span','feature-label','FEATURED GAME'),node('span','feature-play','▶'));button.onclick=()=>play(featured);
    const meta=node('div','feature-meta');const text=node('div');text.append(node('span','eyebrow','지금 만나볼 게임'),node('h2','',featured.title));meta.append(text,node('span','feature-watch','영상 보기 ▶'));$('#feature').replaceChildren(button,meta);
  } else $('#feature').replaceChildren(node('p','feature-placeholder','새로운 게임영상을 준비하고 있습니다.'));
  render();
} catch(e) {$('#feature').replaceChildren(node('p','feature-placeholder','게임영상 안내'));$('#results').textContent=e.message;const retry=node('button','button secondary','다시 불러오기');retry.onclick=()=>location.reload();$('#video-grid').replaceChildren(retry);}
