(() => {
  const d = window.INVITATION;
  const cfg = window.RSVP_CONFIG;
  const address = `${d.venue} ${d.address}`;
  document.querySelector('#rsvpDeadline').textContent = d.rsvpDeadline;
  document.querySelector('#privacyText').textContent = `수집 목적: ${d.privacyPurpose} 수집 항목: ${d.privacyItems}. 보관 기간: ${d.privacyPeriod}.`;
  const photoCards = [...document.querySelectorAll('.polaroid')];
  const assetUrl = path => new URL(path, document.baseURI).href;
  photoCards.forEach((el,i) => { el.dataset.note = d.photoNotes[i]; el.querySelector('img').src = assetUrl(d.photos[i]); });
  document.querySelector('.map-image').src = assetUrl(d.mapImage);

  const reveals = [...document.querySelectorAll('.reveal')];
  const observer = new IntersectionObserver(entries => entries.forEach(entry => { if(entry.isIntersecting){entry.target.classList.add('in-view'); observer.unobserve(entry.target);} }), {threshold:.12});
  reveals.forEach(el => observer.observe(el));
  setTimeout(() => document.querySelector('.hero')?.classList.add('in-view'), 80);

  const envelope = document.querySelector('#envelope');
  envelope.addEventListener('click', () => {
    const opened = envelope.classList.toggle('open'); envelope.setAttribute('aria-expanded', String(opened));
    document.querySelector('#envelopeHint').textContent = opened ? '편지가 열렸습니다' : '봉투를 눌러 편지를 열어보세요';
  });
  document.querySelectorAll('.polaroid').forEach(card => card.addEventListener('click', () => {
    const wasActive = card.classList.contains('active');
    document.querySelectorAll('.polaroid').forEach(p => p.classList.remove('active'));
    const note = document.querySelector('#photoNote');
    if(wasActive){note.classList.remove('visible'); return;}
    card.classList.add('active'); note.textContent = card.dataset.note; note.classList.add('visible');
    const expanded = document.querySelector('#expandedPhoto'); expanded.src = card.querySelector('img').src; expanded.alt = card.querySelector('img').alt;
    document.querySelector('#expandedPhotoNote').textContent = card.dataset.note; document.querySelector('#photoDialog').showModal();
  }));
  const photoDialog = document.querySelector('#photoDialog');
  document.querySelector('#closePhoto').addEventListener('click',()=>photoDialog.close());
  photoDialog.addEventListener('click',e=>{if(e.target===photoDialog)photoDialog.close();});
  photoDialog.addEventListener('close',()=>document.querySelectorAll('.polaroid').forEach(p=>p.classList.remove('active')));
  document.querySelector('#copyAddress').addEventListener('click', async e => { try{await navigator.clipboard.writeText(address);e.currentTarget.textContent='복사 완료';setTimeout(()=>e.currentTarget.textContent='주소 복사',1800);}catch{e.currentTarget.textContent=d.address;} });
  document.querySelector('#shareButton').addEventListener('click', async () => { const share={title:document.title,text:`${d.names.join(' · ')}의 결혼식에 초대합니다. ${d.date} ${d.time} · ${address}`,url:location.href}; try{ if(navigator.share) await navigator.share(share); else {await navigator.clipboard.writeText(location.href); alert('초대장 주소를 복사했습니다.');}}catch{} });

  const rsvpDialog = document.querySelector('#rsvpDialog');
  const form = document.querySelector('#rsvpForm');
  const err = document.querySelector('#formError');
  document.querySelector('#openRsvp').addEventListener('click',()=>rsvpDialog.showModal());
  document.querySelector('#closeRsvp').addEventListener('click',()=>rsvpDialog.close());
  document.querySelector('#finishRsvp').addEventListener('click',()=>rsvpDialog.close());
  rsvpDialog.addEventListener('click',e=>{if(e.target===rsvpDialog)rsvpDialog.close();});
  let submitting=false;
  const configured = () => cfg.url && cfg.anonKey;
  async function publicSubmit(values){
    if(!configured()) throw new Error('응답 저장소가 아직 연결되지 않았습니다. 주최자에게 문의하거나 잠시 후 다시 시도해 주세요. 입력한 내용은 유지됩니다.');
    const response=await fetch(`${cfg.url.replace(/\/$/,'')}/rest/v1/rsvps`,{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.anonKey,'Prefer':'return=minimal'},body:JSON.stringify(values)});
    if(!response.ok) throw new Error('응답을 저장하지 못했습니다. 입력 내용은 그대로 남아 있습니다. 연결을 확인한 뒤 다시 시도해 주세요.');
  }
  form.addEventListener('submit',async e=>{
    e.preventDefault(); if(submitting)return;
    if(!form.reportValidity())return;
    if(!form.elements.consent.checked){err.textContent='개인정보 수집 및 이용 동의를 확인해 주세요.';return;}
    submitting=true; const button=form.querySelector('[type=submit]'); button.disabled=true;document.querySelector('#submitLabel').textContent='전송 중…';err.textContent='';
    const fd=new FormData(form);
    try{
      await publicSubmit({name:String(fd.get('name')).trim(),attending:fd.get('attending')==='yes',guest_count:Number(fd.get('guests')),message:String(fd.get('message')||'').trim(),consent:true});
      form.hidden=true;document.querySelector('#successCard').hidden=false;form.reset();
    }catch(ex){err.textContent=ex.message||'전송에 실패했습니다. 다시 시도해 주세요.';}
    finally{submitting=false;button.disabled=false;document.querySelector('#submitLabel').textContent='응답 보내기';}
  });

  const adminDialog=document.querySelector('#adminDialog');
  const adminForm=document.querySelector('#adminLoginForm');
  const adminErr=document.querySelector('#adminError');
  const recoverySection=document.querySelector('#adminRecovery');
  const recoveryForm=document.querySelector('#adminRecoveryForm');
  const recoveryErr=document.querySelector('#adminRecoveryError');
  const tokenKey='invitation_admin_session';
  const session=()=>{try{return JSON.parse(sessionStorage.getItem(tokenKey)||'null')}catch{return null}};
  async function adminFetch(path,options={}){
    const s=session();if(!s?.access_token)throw new Error('먼저 주최자 계정으로 로그인해 주세요.');
    const resp=await fetch(`${cfg.url.replace(/\/$/,'')}${path}`,{...options,headers:{'apikey':cfg.anonKey,'Authorization':`Bearer ${s.access_token}`,'Content-Type':'application/json',...(options.headers||{})}});
    if(!resp.ok)throw new Error('요청에 실패했습니다. 계정 권한 또는 데이터베이스 설정을 확인해 주세요.');
    if(resp.status===204)return null;return resp.json();
  }
  async function loadResponses(){
    const list=document.querySelector('#responseList'); list.innerHTML='<p class="admin-note">응답을 불러오는 중…</p>';
    try{const rows=await adminFetch('/rest/v1/rsvps?select=id,name,attending,guest_count,message,created_at&order=created_at.desc');
      list.innerHTML=''; if(!rows.length){list.innerHTML='<p class="admin-note">아직 접수된 응답이 없습니다.</p>';return;}
      rows.forEach(row=>{const item=document.createElement('article');item.className='response-item';const name=document.createElement('b');name.textContent=row.name;const status=document.createElement('span');status.textContent=` · ${row.attending?'참석':'불참'} · 동반 ${row.guest_count}명`;const msg=document.createElement('p');msg.textContent=row.message||'메시지 없음';const date=document.createElement('p');date.textContent=new Date(row.created_at).toLocaleString('ko-KR');const del=document.createElement('button');del.textContent='삭제';del.addEventListener('click',async()=>{if(!confirm('이 응답을 삭제할까요?'))return;try{await adminFetch(`/rest/v1/rsvps?id=eq.${encodeURIComponent(row.id)}`,{method:'DELETE'});await loadResponses();}catch(e){document.querySelector('#adminPanelError').textContent=e.message;}});item.append(name,status,del,msg,date);list.append(item);});
    }catch(ex){list.innerHTML='';document.querySelector('#adminPanelError').textContent=ex.message;}
  }
  async function showAdmin(){document.querySelector('#adminLogin').hidden=!!session();recoverySection.hidden=true;document.querySelector('#adminPanel').hidden=!session();if(session())await loadResponses();}
  document.querySelector('#closeAdmin').addEventListener('click',()=>adminDialog.close());
  adminDialog.addEventListener('click',e=>{if(e.target===adminDialog)adminDialog.close();});
  adminForm.addEventListener('submit',async e=>{e.preventDefault();adminErr.textContent='';if(!configured()){adminErr.textContent='Supabase 연결 설정이 완료되지 않았습니다.';return;}const fd=new FormData(adminForm);try{const resp=await fetch(`${cfg.url.replace(/\/$/,'')}/auth/v1/token?grant_type=password`,{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.anonKey},body:JSON.stringify({email:fd.get('email'),password:fd.get('password')})});if(!resp.ok)throw new Error('로그인에 실패했습니다. 이메일과 비밀번호를 확인해 주세요.');sessionStorage.setItem(tokenKey,JSON.stringify(await resp.json()));await showAdmin();}catch(ex){adminErr.textContent=ex.message;}});
  document.querySelector('#requestPasswordSetup').addEventListener('click',async()=>{adminErr.textContent='';const email=adminForm.elements.email.value.trim();if(!email){adminErr.textContent='먼저 호스트 이메일을 입력해 주세요.';adminForm.elements.email.focus();return;}if(!configured()){adminErr.textContent='Supabase 연결 설정이 완료되지 않았습니다.';return;}try{const redirectTo=`${location.origin}${location.pathname}`;const resp=await fetch(`${cfg.url.replace(/\/$/,'')}/auth/v1/recover?redirect_to=${encodeURIComponent(redirectTo)}`,{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.anonKey},body:JSON.stringify({email})});if(!resp.ok)throw new Error('메일을 보내지 못했습니다. 잠시 후 다시 시도해 주세요.');adminErr.textContent='비밀번호 설정 메일을 보냈어요. 받은 편지함을 확인해 주세요.';}catch(ex){adminErr.textContent=ex.message;}});
  recoveryForm.addEventListener('submit',async e=>{e.preventDefault();recoveryErr.textContent='';const fd=new FormData(recoveryForm);if(fd.get('password')!==fd.get('passwordConfirm')){recoveryErr.textContent='두 비밀번호가 서로 달라요.';return;}const s=session();if(!s?.access_token){recoveryErr.textContent='설정 링크가 만료됐어요. 새 메일을 요청해 주세요.';return;}try{const resp=await fetch(`${cfg.url.replace(/\/$/,'')}/auth/v1/user`,{method:'PUT',headers:{'Content-Type':'application/json','apikey':cfg.anonKey,'Authorization':`Bearer ${s.access_token}`},body:JSON.stringify({password:fd.get('password')})});if(!resp.ok)throw new Error('비밀번호를 저장하지 못했습니다. 새 설정 메일을 요청해 주세요.');history.replaceState(null,'',location.pathname+location.search);recoveryForm.reset();await showAdmin();}catch(ex){recoveryErr.textContent=ex.message;}});
  document.querySelector('#adminLogout').addEventListener('click',()=>{sessionStorage.removeItem(tokenKey);showAdmin();});
  document.querySelector('#exportCsv').addEventListener('click',async()=>{try{const rows=await adminFetch('/rest/v1/rsvps?select=id,name,attending,guest_count,message,created_at&order=created_at.desc');const q=v=>'"'+String(v??'').replaceAll('"','""')+'"';const csv=['id,name,attending,guest_count,message,created_at',...rows.map(r=>[r.id,r.name,r.attending?'참석':'불참',r.guest_count,r.message,r.created_at].map(q).join(','))].join('\r\n');const blob=new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='wedding-rsvp.csv';a.click();URL.revokeObjectURL(a.href);}catch(ex){document.querySelector('#adminPanelError').textContent=ex.message;}});
  const hostLink=document.createElement('a');hostLink.href='#host';hostLink.className='host-link';hostLink.textContent='HOST';hostLink.addEventListener('click',e=>{e.preventDefault();adminDialog.showModal();showAdmin();});document.querySelector('.ending').append(hostLink);
  const authHash=new URLSearchParams(location.hash.replace(/^#/,''));
  const recoveryToken=authHash.get('access_token');
  if(authHash.get('type')==='recovery'&&recoveryToken){
    sessionStorage.setItem(tokenKey,JSON.stringify({access_token:recoveryToken,refresh_token:authHash.get('refresh_token'),token_type:authHash.get('token_type')}));
    history.replaceState(null,'',location.pathname+location.search);
    document.querySelector('#adminLogin').hidden=true;
    document.querySelector('#adminPanel').hidden=true;
    recoverySection.hidden=false;
    adminDialog.showModal();
  }
})();
  const accountToast=document.querySelector('#accountToast');
  let accountToastTimer;
  document.querySelectorAll('.account-copy').forEach(button=>button.addEventListener('click',async()=>{
    const value=button.dataset.account;
    try{await navigator.clipboard.writeText(value)}catch{
      const field=document.createElement('textarea');field.value=value;field.style.position='fixed';field.style.opacity='0';document.body.append(field);field.select();document.execCommand('copy');field.remove();
    }
    accountToast.textContent='복사되었어요';accountToast.classList.add('visible');
    clearTimeout(accountToastTimer);accountToastTimer=setTimeout(()=>accountToast.classList.remove('visible'),1800);
  }));
