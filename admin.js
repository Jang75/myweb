import {categories,youtubeId,validateData,loadData,node,thumbnail} from './shared.js';
const $=s=>document.querySelector(s), DRAFT='gamejang-video-draft-v1', CONFIG='gamejang-github-config-v1';
let data={version:1,videos:[]}, dirty=false, ready=false, busy=false, connection=null;
const clone=x=>JSON.parse(JSON.stringify(x));
function status(message,type=''){const e=$('#status');e.textContent=message;e.className=`admin-status ${type}`;}
function setDirty(value){dirty=value;$('#dirty-state').textContent=dirty?'아직 사이트에 반영되지 않은 편집 내용':'저장된 목록';$('#publish').disabled=!ready||!dirty||busy;}
function remember(){setDirty(true);try{localStorage.setItem(DRAFT,JSON.stringify({data,base:publishedBase}));status('편집 내용을 이 브라우저에 임시 저장했습니다. 방문자에게 공개하려면 사이트에 반영을 눌러주세요.');}catch{status('브라우저 임시 저장이 불가능합니다. 페이지를 닫기 전에 목록을 다운로드해 주세요.','error');}render();}
function render(){
  const query=$('#admin-search').value.trim().replace(/\s/g,'').toLowerCase();
  $('#admin-count').textContent=`전체 ${data.videos.length}개 · 공개 ${data.videos.filter(v=>v.visible).length}개`;
  $('#admin-list').replaceChildren(...data.videos.filter(v=>v.title.replace(/\s/g,'').toLowerCase().includes(query)).map(v=>{
    const row=node('article','admin-row');if(youtubeId(v.url))row.append(thumbnail(v));
    const info=node('div','admin-row-info');info.append(node('h3','',v.title),node('p',!youtubeId(v.url)?'warning':'',`${!youtubeId(v.url)?'주소 수정 필요 · ':''}${v.visible?'공개':'숨김'} · ${categories[v.category]}${v.featured?' · 대표 영상':''}`));
    const actions=node('div','row-actions');
    const edit=node('button','','수정');edit.onclick=()=>editVideo(v);actions.append(edit);
    for(const [label,delta] of [['위',-1],['아래',1]]){const b=node('button','',label);b.setAttribute('aria-label',`${v.title} ${label}로 이동`);const index=data.videos.indexOf(v);b.disabled=index+delta<0||index+delta>=data.videos.length;b.onclick=()=>{const i=data.videos.indexOf(v);[data.videos[i],data.videos[i+delta]]=[data.videos[i+delta],data.videos[i]];remember();};actions.append(b);}
    const del=node('button','','삭제');del.setAttribute('aria-label',`${v.title} 삭제`);del.onclick=()=>{if(confirm(`‘${v.title}’ 영상을 목록에서 삭제할까요?`)){data.videos=data.videos.filter(x=>x.id!==v.id);if($('#edit-id').value===v.id)resetForm();remember();}};actions.append(del);row.append(info,actions);return row;
  }));
  if(!$('#admin-list').children.length)$('#admin-list').append(node('p','admin-help','표시할 영상이 없습니다.'));
}
function resetForm(){$('#video-form').reset();$('#edit-id').value='';$('#form-heading').textContent='새 영상 추가';$('#submit-video').textContent='목록에 추가';$('#cancel-edit').hidden=true;updateThumbnail();}
function editVideo(v){$('#edit-id').value=v.id;for(const k of ['title','url','category','description'])$('#'+k).value=v[k];for(const k of ['visible','featured'])$('#'+k).checked=v[k];$('#form-heading').textContent='영상 수정';$('#submit-video').textContent='수정 내용 저장';$('#cancel-edit').hidden=false;updateThumbnail();$('#title').scrollIntoView({behavior:'smooth',block:'center'});$('#title').focus({preventScroll:true});}
function updateThumbnail(){const id=youtubeId($('#url').value),img=$('#editor-preview');img.hidden=!id;if(id)img.src=`https://i.ytimg.com/vi/${id}/hqdefault.jpg`;}
$('#url').addEventListener('input',updateThumbnail);$('#editor-preview').onerror=()=>{$('#editor-preview').hidden=true;};
$('#video-form').onsubmit=e=>{
  e.preventDefault();if(!ready||busy)return;
  const id=$('#edit-id').value||crypto.randomUUID(),url=$('#url').value.trim(),valid=youtubeId(url),visible=$('#visible').checked,featured=$('#featured').checked;
  if(!valid&&visible){status('유튜브 주소를 확인해 주세요. 올바른 주소를 넣거나 사이트 공개를 해제해 주세요.','error');$('#url').focus();return;}
  if(featured&&!visible){status('대표 영상으로 선택하려면 사이트 공개를 켜주세요.','error');return;}
  const title=$('#title').value.trim();if(!title){status('게임 이름을 입력해 주세요.','error');return;}
  const item={id,title,url:valid?`https://www.youtube.com/watch?v=${valid}`:url,category:$('#category').value,description:$('#description').value.trim(),visible,featured};
  if(data.videos.some(v=>v.id!==id&&valid&&youtubeId(v.url)===valid)&&!confirm('이미 등록된 주소입니다. 같은 영상을 한 번 더 등록할까요?'))return;
  const next=clone(data);if(featured)next.videos.forEach(v=>v.featured=false);const i=next.videos.findIndex(v=>v.id===id);if(i>=0)next.videos[i]=item;else next.videos.unshift(item);
  try{validateData(next);data=next;resetForm();remember();}catch(e){status(e.message,'error');}
};
$('#cancel-edit').onclick=resetForm;$('#admin-search').oninput=render;
function download(){const blob=new Blob([JSON.stringify(data,null,2)+'\n'],{type:'application/json'}),url=URL.createObjectURL(blob),a=node('a');a.href=url;a.download='videos.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
$('#export').onclick=download;
$('#import').onchange=async e=>{try{if(!ready||busy)return;const file=e.target.files[0];if(!file)return;if(file.size>2000000)throw new Error('2MB 이하의 영상 목록만 불러올 수 있습니다.');const imported=validateData(JSON.parse(await file.text()));if(!confirm('현재 편집 목록을 이 백업으로 바꿀까요?'))return;data=imported;resetForm();remember();}catch(err){status(err.message,'error');}finally{e.target.value='';}};
$('#discard').onclick=()=>{if(busy)return;if(confirm('임시 편집 내용을 버리고 공개된 목록을 다시 불러올까요?')){try{localStorage.removeItem(DRAFT);}catch{}dirty=false;location.reload();}};
$('#preview-site').onclick=()=>{const list=data.videos.filter(v=>v.visible);const f=list.find(v=>v.featured);if(f)list.splice(list.indexOf(f),1),list.unshift(f);$('#draft-preview').replaceChildren(...list.map(v=>{const a=node('a','video-card');a.href=`https://www.youtube.com/watch?v=${youtubeId(v.url)}`;a.target='_blank';a.rel='noopener noreferrer';a.append(thumbnail(v),node('h3','',v.title),node('p','admin-help',`${categories[v.category]}${v.featured?' · 대표 영상':''}`));return a;}));$('#preview-dialog').showModal();};
$('#close-preview').onclick=()=>$('#preview-dialog').close();
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
function settings(){const repo=$('#repo').value.trim(),branch=$('#branch').value.trim(),path=$('#data-path').value.trim();if(!/^[\w.-]+\/[\w.-]+$/.test(repo)||!branch||!path||path.startsWith('/')||path.split('/').includes('..')||!path.endsWith('.json'))throw new Error('저장소, 브랜치, JSON 파일 경로를 확인해 주세요.');return{repo,branch,path};}
async function api(config,token,method='GET',body){const endpoint=`https://api.github.com/repos/${config.repo}/contents/${config.path.split('/').map(encodeURIComponent).join('/')}`;const r=await fetch(endpoint+(method==='GET'?`?ref=${encodeURIComponent(config.branch)}`:''),{method,headers:{Accept:'application/vnd.github+json',Authorization:`Bearer ${token}`,'X-GitHub-Api-Version':'2022-11-28',...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});if(!r.ok){const err=new Error(({401:'토큰이 올바르지 않거나 만료되었습니다.',403:'저장 권한이 없습니다. 토큰의 저장소 선택 및 Contents 쓰기 권한, 브랜치 보호 설정을 확인해 주세요.',404:'파일을 찾지 못했습니다. 먼저 새 사이트 파일을 GitHub에 올리고, 저장소·브랜치·경로·토큰 접근 권한을 확인해 주세요.',409:'다른 곳에서 목록을 변경했습니다. 목록을 다운로드해 보관한 뒤 다시 연결해 주세요.',422:'GitHub가 저장을 거절했습니다. 브랜치 및 저장소 규칙을 확인해 주세요.'})[r.status]||`GitHub 연결 오류 (${r.status}). 잠시 후 다시 시도해 주세요.`);err.status=r.status;throw err;}return r.json();}
function decode(content){const bytes=Uint8Array.from(atob(content.replace(/\s/g,'')),c=>c.charCodeAt(0));return new TextDecoder().decode(bytes);}
function encode(content){return btoa(Array.from(new TextEncoder().encode(content),b=>String.fromCharCode(b)).join(''));}
function lock(on){busy=on;document.querySelectorAll('button,input,select,textarea').forEach(e=>{e.disabled=on;});if(!on){render();$('#publish').disabled=!ready||!dirty;}}
$('#connect').onclick=async()=>{try{if(!ready)return;const config=settings(),token=$('#token').value.trim();if(!token)throw new Error('GitHub 토큰을 입력해 주세요.');if(dirty&&!confirm('사이트의 최신 목록을 확인합니다. 현재 임시 편집 내용은 유지됩니다. 계속할까요?'))return;lock(true);const file=await api(config,token);const remote=validateData(JSON.parse(decode(file.content)));if(dirty&&JSON.stringify(remote)!==publishedBase){throw new Error('공개 목록이 편집 시작 이후 변경됐습니다. 목록을 다운로드한 뒤 임시 편집 버리기를 눌러 최신 목록에서 다시 편집해 주세요.');}connection={config,token,sha:file.sha};if(!dirty){data=remote;publishedBase=JSON.stringify(remote);render();}try{localStorage.setItem(CONFIG,JSON.stringify(config));}catch{}$('#token').value='';status('GitHub에 연결했습니다. 편집한 뒤 사이트에 반영을 누르세요.','success');$('#github-settings').open=false;}catch(e){status(e.message,'error');}finally{lock(false);}};
$('#disconnect').onclick=()=>{connection=null;$('#token').value='';status('GitHub 연결을 해제했습니다. 토큰을 이 페이지에서 지웠습니다.');};
$('#publish').onclick=async()=>{if(!connection){$('#github-settings').open=true;status('GitHub 연결 설정에서 토큰을 입력하고 연결해 주세요. 연결 후 사이트에 반영을 다시 누르면 저장됩니다.');$('#token').focus();return;}
  try{validateData(data);const snapshot=clone(data);if(!confirm(`전체 ${snapshot.videos.length}개 중 ${snapshot.videos.filter(v=>v.visible).length}개 영상을 공개합니다. GitHub에 저장할까요?`))return;lock(true);status('GitHub에 저장하는 중입니다…');const{config,token,sha}=connection;
    const latest=await api(config,token);if(latest.sha!==sha)throw new Error('다른 곳에서 영상 목록을 변경했습니다. 덮어쓰지 않았습니다. 목록을 다운로드한 뒤 임시 편집을 버리고 다시 연결해 주세요.');
    const result=await api(config,token,'PUT',{message:'Update game video catalog',content:encode(JSON.stringify(snapshot,null,2)+'\n'),sha,branch:config.branch});connection.sha=result.content.sha;publishedBase=JSON.stringify(snapshot);try{localStorage.removeItem(DRAFT);}catch{}setDirty(false);status('GitHub 저장 완료. 배포가 끝나면 사이트에 반영됩니다. 잠시 후 사이트 보기를 열고 새로고침해 주세요.','success');
  }catch(e){status(e.message||'저장 결과를 확인하지 못했습니다. GitHub 파일을 확인한 뒤 다시 연결해 주세요.','error');}finally{lock(false);}
};
let publishedBase='';
try{data=await loadData();publishedBase=JSON.stringify(data);try{const config=JSON.parse(localStorage.getItem(CONFIG)||'null');if(config)for(const [k,s]of [['repo','repo'],['branch','branch'],['path','data-path']])$('#'+s).value=config[k]||'';const draft=localStorage.getItem(DRAFT);if(draft&&confirm('이 브라우저에 남은 임시 편집 내용을 복원할까요?')){const saved=JSON.parse(draft);data=validateData(saved.data||saved);publishedBase=saved.base||publishedBase;dirty=true;}}catch{status('저장된 임시 편집을 읽지 못했습니다. 공개된 목록을 표시합니다.','error');}ready=true;setDirty(dirty);render();status(dirty?'임시 편집을 복원했습니다. 공개하려면 사이트에 반영을 눌러주세요.':'영상 목록을 불러왔습니다. 편집한 내용은 사이트에 반영을 눌러야 공개됩니다.');}catch(e){status(e.message+' 파일을 수정한 뒤 새로고침해 주세요.','error');$('#video-form').querySelectorAll('input,textarea,select,button').forEach(e=>e.disabled=true);}
