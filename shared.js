export const categories = {popular:'인기 게임', recommended:'추천 게임'};
export function youtubeId(value) {
  if (typeof value !== 'string') return null;
  const input=value.trim();
  if (/^[\w-]{11}$/.test(input)) return input;
  try {
    const u=new URL(input);
    if (u.protocol!=='https:' && u.protocol!=='http:') return null;
    let id;
    if (['youtu.be','www.youtu.be'].includes(u.hostname)) id=u.pathname.split('/')[1];
    else if (['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com','www.youtube-nocookie.com','youtube-nocookie.com'].includes(u.hostname)) {
      if(u.pathname==='/watch') id=u.searchParams.get('v');
      else if(/^\/(shorts|embed|live)\//.test(u.pathname)) id=u.pathname.split('/')[2];
    }
    return /^[\w-]{11}$/.test(id||'') ? id : null;
  } catch { return null; }
}
export function validateData(data) {
  if (!data || data.version!==1 || !Array.isArray(data.videos) || data.videos.length>2000) throw new Error('올바른 영상 목록 파일이 아닙니다.');
  const ids=new Set();
  for (const v of data.videos) {
    if(!v||typeof v.id!=='string'||!v.id||ids.has(v.id)||typeof v.title!=='string'||!v.title.trim()||v.title.length>150||typeof v.url!=='string'||typeof v.description!=='string'||v.description.length>2000||!Object.hasOwn(categories,v.category)||typeof v.visible!=='boolean'||typeof v.featured!=='boolean') throw new Error('영상 목록의 필수 항목을 확인해 주세요.');
    if(v.visible && !youtubeId(v.url)) throw new Error(`${v.title}: 유튜브 주소가 올바르지 않습니다.`);
    ids.add(v.id);
  }
  if(data.videos.filter(v=>v.featured&&v.visible).length>1) throw new Error('대표 영상은 하나만 선택해 주세요.');
  return data;
}
export async function loadData() {
  const r=await fetch('data/videos.json',{cache:'no-store'});
  if(!r.ok) throw new Error('영상 목록을 불러오지 못했습니다. 잠시 후 새로고침해 주세요.');
  return validateData(await r.json());
}
export function node(tag,cls,text) { const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e; }
export function thumbnail(v) { const img=node('img');img.src=`https://i.ytimg.com/vi/${youtubeId(v.url)}/hqdefault.jpg`;img.alt=`${v.title} 게임영상`;img.loading='lazy';img.addEventListener('error',()=>{img.hidden=true;});return img; }
