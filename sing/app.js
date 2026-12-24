'use strict';
{
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const store={get(k,d){try{return JSON.parse(localStorage.getItem('sing.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('sing.'+k,JSON.stringify(v))}catch{}}};
const ico={sing:'<path d="M14 4a4 4 0 0 1 6 6l-3 1-4-4zM13.500 7.500L4 18l2 2 10.500-9.500"/>',train:'<path d="M3 12h3l2-6 4 13 3-9 2 4h4"/>',voice:'<path d="M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5.500 11a6.500 6.500 0 0 0 13 0M12 18v3"/>',rcm:'<path d="M9 18V6l10-2v12M9 18a2.500 2.500 0 1 1-2.500-2.500A2.500 2.500 0 0 1 9 18zM19 16a2.500 2.500 0 1 1-2.500-2.500A2.500 2.500 0 0 1 19 16z"/>',how:'<path d="M9 18h6M10 21h4M8.500 15A6 6 0 1 1 15.500 15z"/>',
 play:'<path d="M7 5l12 7-12 7z"/>',pause:'<path d="M8 5v14M16 5v14"/>',del:'<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>'};
const svg=n=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ico[n]}</svg>`;
let tt;
function toast(t,undo){const e=$('toast');e.textContent=t;if(undo){const b=document.createElement('button');b.textContent='되돌리기';b.onclick=()=>{undo();e.hidden=true};e.append(b)}
 const d=[...document.querySelectorAll('dialog[open]')].pop();(d||document.body).append(e);e.hidden=false;clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,undo?5000:3200)}
const open=id=>{const d=$(id);if(!d.open)d.showModal()};
document.querySelectorAll('dialog').forEach(d=>{d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-x]'))d.close()})});

/* ---------- 음 이름 (한국식: 2옥타브 솔 = G4) ---------- */
const NM=['도','도#','레','레#','미','파','파#','솔','솔#','라','라#','시'];
const nm=m=>{m=Math.round(m);return `${Math.floor(m/12)-3}옥타브 ${NM[((m%12)+12)%12]}`};

/* ---------- 설정 ---------- */
let mode=store.get('mode','ear'),sex=store.get('sex','m'),range=store.get('range',null);
function setMode(m){mode=m;store.set('mode',m);$('mEar').setAttribute('aria-pressed',m==='ear');$('mSpk').setAttribute('aria-pressed',m==='spk');if(A.mon)setEcho()}

/* ---------- 마이크·소리 ---------- */
const A={};let echo=store.get('echo',0);
const FX=[{n:'맨목소리',d:1,r:0,e:0},{n:'노래방 에코',d:1,r:.35,rl:1.6,e:.45,dt:.16,fb:.35},{n:'공연장',d:.9,r:.6,rl:2.8,e:.15,dt:.28,fb:.25},{n:'울림 가득',d:.85,r:.5,rl:2.2,e:.7,dt:.2,fb:.45}];
let vox=store.get('vox',.8),bk=store.get('bk',100);
function ir(c,sec){const n=Math.floor(c.sampleRate*sec),b=c.createBuffer(2,n,c.sampleRate);for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3.2)*(i<c.sampleRate*.012?i/(c.sampleRate*.012):1)}return b}
function ac(){if(!A.c){A.c=new(window.AudioContext||window.webkitAudioContext)()}if(A.c.state!=='running')A.c.resume();return A.c}
async function mic(){
 const c=ac();
 if(A.s&&A.s.getAudioTracks()[0].readyState==='live')return true;
 if(!navigator.mediaDevices?.getUserMedia){toast('인터넷 주소(https)로 열어야 마이크를 쓸 수 있어요.');return false}
 try{A.s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}})}
 catch(e){toast(e.name==='NotFoundError'?'마이크를 찾지 못했어요.':'마이크를 허용해 주세요. 주소창 왼쪽 단추에서 바꿀 수 있어요.');return false}
 const src=c.createMediaStreamSource(A.s);A.an=c.createAnalyser();A.an.fftSize=2048;src.connect(A.an);
 /* 노래방처럼: 저음 정리 → 또렷하게 → 크기 고르게 → 맨목소리 + 잔향 + 메아리 */
 const hp=c.createBiquadFilter(),pk=c.createBiquadFilter(),air=c.createBiquadFilter(),cp=c.createDynamicsCompressor();
 hp.type='highpass';hp.frequency.value=95;pk.type='peaking';pk.frequency.value=3000;pk.Q.value=.9;pk.gain.value=3;air.type='highshelf';air.frequency.value=9000;air.gain.value=2;
 cp.threshold.value=-26;cp.ratio.value=3.5;cp.attack.value=.005;cp.release.value=.2;cp.knee.value=8;
 src.connect(hp);hp.connect(pk);pk.connect(air);air.connect(cp);
 A.dry=c.createGain();A.rev=c.createGain();A.ech=c.createGain();A.cv=c.createConvolver();A.dl=c.createDelay(1);A.fb=c.createGain();
 const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=3400;
 cp.connect(A.dry);cp.connect(A.cv);A.cv.connect(A.rev);cp.connect(A.dl);A.dl.connect(lp);lp.connect(A.fb);A.fb.connect(A.dl);lp.connect(A.ech);
 A.bus=c.createGain();A.bus.gain.value=1.25;[A.dry,A.rev,A.ech].forEach(g=>g.connect(A.bus));
 A.out=c.createMediaStreamDestination();A.bus.connect(A.out);A.mon=c.createGain();A.bus.connect(A.mon);A.mon.connect(c.destination);A.rl=0;setEcho();
 return true}
function micOff(){if(A.s&&!R.on&&!T.run&&!V.run&&!A.tryOn){A.s.getTracks().forEach(t=>t.stop());A.s=null;A.mon?.disconnect()}}
function setEcho(){echo=Math.min(echo,FX.length-1);const p=FX[echo];$('echo').lastElementChild.textContent=p.n;$('echo').classList.toggle('on',echo>0);
 if(A.dry){const t=A.c.currentTime;A.dry.gain.setTargetAtTime(p.d,t,.03);A.rev.gain.setTargetAtTime(p.r,t,.03);A.ech.gain.setTargetAtTime(p.e,t,.03);if(p.dt){A.dl.delayTime.value=p.dt;A.fb.gain.value=p.fb}if(p.rl&&A.rl!==p.rl){A.cv.buffer=ir(A.c,p.rl);A.rl=p.rl}A.mon.gain.setTargetAtTime(mode==='ear'?vox:0,t,.03)}
 if(yt&&ready&&yt.setVolume&&!(P&&P.duet))yt.setVolume(bk)}

/* 음높이 찾기 (NSDF 방식) → 미디 번호 또는 null */
const buf=new Float32Array(2048),ns=new Float32Array(900);let level=0;
function detect(x,sr){
 const N=x.length;let r=0;for(let i=0;i<N;i++)r+=x[i]*x[i];level=Math.sqrt(r/N);if(level<.006)return null;
 const lo=Math.floor(sr/1100),hi=Math.min(898,Math.floor(sr/65));let best=0;
 for(let l=1;l<=hi;l++){let a=0,m=0;for(let i=0;i<N-l;i+=2){const p=x[i],q=x[i+l];a+=p*q;m+=p*p+q*q}ns[l]=m?2*a/m:0}
 let l=1;while(l<hi&&ns[l]>0)l++;
 const pk=[];for(l=Math.max(l,lo);l<hi;l++)if(ns[l]>ns[l-1]&&ns[l]>=ns[l+1]&&ns[l]>.5){pk.push(l);if(ns[l]>best)best=ns[l]}
 if(best<.82)return null;
 const k=pk.find(p=>ns[p]>=best*.92),a=ns[k-1],b=ns[k],c=ns[k+1],d=a-2*b+c,t=k+(d?(a-c)/(2*d):0);
 return 69+12*Math.log2(sr/t/440)}
function pitch(){if(!A.an||!A.s)return null;A.an.getFloatTimeDomainData(buf);return detect(buf,A.c.sampleRate)}
function tone(m,at,d,g=.22){const c=ac(),e=c.createGain(),f=440*2**((m-69)/12);e.gain.setValueAtTime(0,at);e.gain.linearRampToValueAtTime(g,at+.02);e.gain.exponentialRampToValueAtTime(g*.45,at+d*.8);e.gain.linearRampToValueAtTime(0,at+d);
 e.connect(c.destination);[[1,'triangle',1],[2,'sine',.25]].forEach(([k,t,v])=>{const o=c.createOscillator(),h=c.createGain();o.type=t;o.frequency.value=f*k;h.gain.value=v;o.connect(h);h.connect(e);o.start(at);o.stop(at+d+.02);T.osc.push(o)})}
function fanfare(n){const c=ac(),t=c.currentTime+.05;(n>=90?[60,64,67,72,67,72,76]:n>=75?[60,64,67,72]:[60,64,67]).forEach((m,i)=>tone(m+12,t+i*.13,.35,.14))}

/* ---------- 그림판 ---------- */
const css=k=>getComputedStyle(document.documentElement).getPropertyValue(k).trim();
const C={ok:css('--ok'),bad:css('--bad'),acc:css('--acc'),sub:css('--sub'),line:'#4a2030',ink:css('--ink')};
function ctx(id){const e=$(id),w=e.clientWidth,h=e.clientHeight,d=devicePixelRatio||1;if(e.width!==Math.round(w*d)||e.height!==Math.round(h*d)){e.width=Math.round(w*d);e.height=Math.round(h*d)}const g=e.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);return[g,w,h]}
function grid(g,w,h,a,b,top=44){const y=m=>h-10-(m-a)/(b-a)*(h-top-10);g.font='12px system-ui';for(let m=Math.ceil(a);m<=b;m++){const k=((m%12)+12)%12;if([1,3,6,8,10].includes(k))continue;g.strokeStyle=k===0?'#8a4a5e':C.line;g.lineWidth=1;g.beginPath();g.moveTo(0,y(m));g.lineTo(w,y(m));g.stroke();if(k===0||k===7){g.fillStyle=C.sub;g.textAlign='left';g.fillText(nm(m),6,y(m)-3)}}return y}
function trail(g,pts,x,y,col){g.lineWidth=4;g.lineCap='round';g.lineJoin='round';for(let i=1;i<pts.length;i++){const p=pts[i-1],q=pts[i];if(p.m==null||q.m==null||q.t-p.t>.12||Math.abs(q.m-p.m)>2.5)continue;g.strokeStyle=col(q);g.beginPath();g.moveTo(x(p.t),y(p.m));g.lineTo(x(q.t),y(q.m));g.stroke()}}
let mid=null;
function live(id,pts,now){const[g,w,h]=ctx(id);const r=pts.filter(p=>p.m!=null&&p.t>now-6);const want=r.length?r.reduce((s,p)=>s+p.m,0)/r.length:(range?(range.lo+range.hi)/2:sex==='m'?55:64);mid=mid==null?want:mid+(want-mid)*.05;
 const y=grid(g,w,h,mid-9,mid+9),x=t=>w-24-(now-t)*(w-24)/6;trail(g,r,x,y,p=>Math.abs(p.m-Math.round(p.m))<.28?C.ok:C.bad);const l=pts[pts.length-1];if(l&&l.m!=null){g.fillStyle=C.acc;g.beginPath();g.arc(x(l.t),y(l.m),7,0,7);g.fill()}}

/* ---------- 유튜브 ---------- */
let yt=null,ready=false,cur=null,loop=0,LA=0,LB=0,rate=1,state=-1,pend=null;
const songs=()=>store.get('songs',[]);
const vid=s=>{const m=String(s||'').match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/);return m?m[1]:/^[\w-]{11}$/.test(String(s).trim())?s.trim():null};
const tOf=()=>ready&&cur?yt.getCurrentTime()||0:0;
const EM={2:'주소가 잘못된 것 같아요.',5:'이 기기에서 재생할 수 없는 영상이에요.',100:'지워졌거나 비공개인 영상이에요.',101:'주인이 다른 사이트 재생을 막은 영상이에요. 다른 노래방 영상을 골라 주세요.',150:'주인이 다른 사이트 재생을 막은 영상이에요. 다른 노래방 영상을 골라 주세요.',153:'파일로 열면 유튜브가 막혀요. 사이트 주소로 열어 주세요.'};
function loadYT(id){pend=id;if(yt){if(ready)yt.cueVideoById(id);return}
 yt={};const mk=()=>{yt=new YT.Player('yt',{videoId:pend,playerVars:{playsinline:1,rel:0},events:{
  onReady(){ready=true;if(pend!==id)yt.cueVideoById(pend);name()},
  onStateChange(e){state=e.data;if(e.data===1){name();if(rate!==1)yt.setPlaybackRate(rate)}paintPlay();if(e.data===0&&R.on&&R.v)stopRec()},
  onError(e){const blk=[101,150,152].includes(e.data);if(blk&&cur){const b=store.get('blocked',[]);b.unshift(cur.id);store.set('blocked',b.slice(0,200));store.set('songs',songs().filter(x=>x.id!==cur.id));if(window.__next&&__next())return}$('title').textContent=blk?'이 영상은 막혀 있어요':EM[e.data]||'영상을 열지 못했어요.';if(blk&&cur){store.set('songs',songs().filter(x=>x.id!==cur.id));const b=store.get('blocked',[]);b.unshift(cur.id);store.set('blocked',b.slice(0,200))}
  if(blk){const q=(cur&&!/불러오는|막혀/.test(cur.t)?cur.t.replace(/[\[(【].*?[\])】]|TJ|노래방|Karaoke/gi,' ').trim():'')||store.get('lastQ','');$('blkQ').textContent=q?`'${q}'`:'이 노래';$('blk1').href=yq(q+' 금영노래방');$('blk2').href=yq(q+' 가사 MR');$('tvBlk').hidden=false;went=true}else toast($('title').textContent)}}})};
 if(window.YT?.Player)mk();else{window.onYouTubeIframeAPIReady=mk;const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';s.onerror=()=>{yt=null;s.remove();toast('유튜브에 연결하지 못했어요. 인터넷을 확인해 주세요.')};document.head.append(s)}}
function name(){const d=yt.getVideoData?.();if(d?.title&&cur&&d.video_id===cur.id){cur.t=d.title;$('title').textContent=d.title;const s=songs(),i=s.findIndex(x=>x.id===cur.id);if(i>=0&&s[i].t!==d.title){s[i].t=d.title;store.set('songs',s)}}}
function pickSong(id,t){if(R.on){toast('녹음을 먼저 마쳐 주세요.');return}
 cur={id,t:t||'노래를 불러오는 중'};const s=songs().filter(x=>x.id!==id);s.unshift({id,t:t||'이름 불러오는 중'});store.set('songs',s.slice(0,30));
 $('tvEmpty').hidden=true;$('tvBlk').hidden=true;$('title').textContent=cur.t;setLoop(0);loadYT(id);if($('dPick').open)$('dPick').close();tab('sing')}
function addUrl(s){const id=vid(s);if(!id){toast('유튜브 영상 주소가 아니에요.');return}$('url').value='';pickSong(id)}
function setLoop(n){loop=n;const b=$('loop');b.classList.toggle('on',n>0);b.lastElementChild.textContent=['구간 시작','구간 끝','반복 풀기'][n]}
const paintPlay=()=>{const p=state===1;$('play').innerHTML=svg(p?'pause':'play')+`<span>${p?'멈춤':'재생'}</span>`};
function need(){if(cur&&ready)return true;if(cur)toast('영상을 불러오는 중이에요.');else openPick();return false}
setInterval(()=>{if(loop===2&&ready&&!R.on&&state===1){const t=tOf();if(t>=LB||t<LA-1)yt.seekTo(LA,true)}},150);
$('play').onclick=()=>need()&&(state===1?yt.pauseVideo():yt.playVideo());
$('back').onclick=()=>{if(R.on)return toast('녹음 중에는 뒤로 갈 수 없어요.');need()&&yt.seekTo(Math.max(0,tOf()-5),true)};
$('loop').onclick=()=>{if(R.on)return toast('녹음 중에는 쓸 수 없어요.');if(!need())return;if(loop===0){LA=tOf();setLoop(1)}else if(loop===1){LB=tOf();if(LB-LA<1)return toast('조금 더 부른 뒤 눌러 주세요.');setLoop(2);yt.seekTo(LA,true);yt.playVideo()}else setLoop(0)};
$('rate').onclick=()=>{if(R.on)return toast('녹음 중에는 바꿀 수 없어요.');rate=rate===1?.75:rate===.75?.5:1;$('rate').lastElementChild.textContent=rate===1?'보통 빠르기':rate===.75?'조금 느리게':'아주 느리게';$('rate').classList.toggle('on',rate!==1);if(ready&&cur)yt.setPlaybackRate(rate)};
function drawSnd(){$('fxs').innerHTML=FX.map((p,i)=>`<button data-i="${i}" aria-pressed="${i===echo}">${p.n}</button>`).join('');$('vox').value=Math.round(vox*100);$('bk').value=bk;$('voxV').textContent=$('vox').value+'%';$('bkV').textContent=bk+'%';$('sndEar').hidden=mode==='ear'}
$('echo').onclick=()=>{drawSnd();open('dSnd')};
$('fxs').onclick=e=>{const b=e.target.closest('button');if(!b)return;echo=+b.dataset.i;store.set('echo',echo);setEcho();drawSnd()};
$('vox').oninput=()=>{vox=$('vox').value/100;store.set('vox',vox);setEcho();drawSnd()};
$('bk').oninput=()=>{bk=+$('bk').value;store.set('bk',bk);setEcho();drawSnd()};
$('sndTry').onclick=async()=>{if(A.tryOn){A.tryOn=0;$('sndTry').textContent='마이크로 들어 보기';micOff();return}if(mode!=='ear')return toast('이어폰으로 바꾼 뒤 들어 보세요.');if(await mic()){A.tryOn=1;$('sndTry').textContent='그만 듣기';setEcho()}};
$('dSnd').addEventListener('close',()=>{if(A.tryOn){A.tryOn=0;$('sndTry').textContent='마이크로 들어 보기';micOff()}});

/* ---------- 노래 고르기 ---------- */
const yq=q=>'https://www.youtube.com/results?search_query='+encodeURIComponent(q);
let went=false;
function setQ(){const v=$('q').value.trim()||'인기곡';store.set('lastQ',v);$('qGo').href=yq(v+' 금영노래방');$('qGo2').href=yq(v+' 가사 MR')}
$('q').oninput=setQ;$('q').onkeydown=e=>{if(e.key==='Enter'){setQ();$('qGo').click()}};
document.addEventListener('click',e=>{if(e.target.closest('a[href*="youtube.com/results"]'))went=true});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(T.run)T.run=0;if(V.run)V.run=0}else if(went){went=false;openPick()}});
$('url').onchange=e=>e.target.value.trim()&&addUrl(e.target.value);
$('paste').onclick=async()=>{if($('url').value.trim())return addUrl($('url').value);try{addUrl(await navigator.clipboard.readText())}catch{$('url').focus();toast('주소 칸을 길게 눌러 붙여 넣어 주세요.')}};
function openPick(){setQ();if(!$('q').value)$('found').innerHTML='';const s=songs();$('saved').innerHTML=s.length?'<b>불렀던 노래</b>'+s.map(x=>`<div class="li"><button data-id="${esc(x.id)}"><span>${esc(x.t)}</span></button><button class="ic" data-del="${esc(x.id)}" aria-label="목록에서 지우기">${svg('del')}</button></div>`).join(''):'';open('dPick')}
$('saved').onclick=e=>{const b=e.target.closest('button');if(!b)return;const s=songs();if(b.dataset.del){store.set('songs',s.filter(x=>x.id!==b.dataset.del));openPick();toast('목록에서 지웠어요.',()=>{store.set('songs',s);openPick()})}else pickSong(b.dataset.id,s.find(x=>x.id===b.dataset.id)?.t)};
$('pick').onclick=$('pick0').onclick=openPick;

/* ---------- 녹음 ---------- */
const R={on:false};
const db=new Promise(res=>{try{const r=indexedDB.open('sing',1);r.onupgradeneeded=()=>r.result.createObjectStore('rec',{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=()=>res(null)}catch{res(null)}});
const mem=new Map();
const dbDo=async(m,f)=>{const d=await db;if(!d)throw 0;return new Promise((y,n)=>{const t=d.transaction('rec',m),q=f(t.objectStore('rec'));t.oncomplete=()=>y(q.result);t.onerror=t.onabort=()=>n(t.error)})};
const recAll=async()=>{let l=[];try{l=await dbDo('readonly',s=>s.getAll())}catch{}for(const v of mem.values())if(!l.some(x=>x.id===v.id))l.push(v);return l.sort((a,b)=>b.id-a.id)};
const recPut=async r=>{try{await dbDo('readwrite',s=>s.put(r));return true}catch{mem.set(r.id,r);return false}};
async function startRec(){
 if(!window.MediaRecorder)return toast('이 브라우저는 녹음을 지원하지 않아요.');
 stopPlay();$('rec').disabled=true;const ok=await mic();$('rec').disabled=false;if(!ok)return;
 setLoop(0);const ty=['audio/webm;codecs=opus','audio/mp4','audio/ogg'].find(t=>MediaRecorder.isTypeSupported(t));
 const mr=new MediaRecorder(A.out.stream,{...(ty&&{mimeType:ty}),audioBitsPerSecond:128000}),ch=[];
 mr.ondataavailable=e=>e.data.size&&ch.push(e.data);mr.onstop=()=>doneRec(new Blob(ch,{type:mr.mimeType}));
 Object.assign(R,{on:true,mr,pts:[],sync:[],v:!!(cur&&ready),t0:performance.now(),mode,ls:0});mr.start(1000);
 if(R.v){yt.setVolume(bk);yt.playVideo()}
 $('rec').classList.add('on');mid=null;tick()}
function tick(){if(!R.on)return;const t=(performance.now()-R.t0)/1000,m=pitch();R.pts.push({t,m});
 if(R.v&&state===1&&t-R.ls>.5){const v=tOf(),l=R.sync[R.sync.length-1];if(!l||v!==l[1]){R.sync.push([t,v]);R.ls=t}}
 live('live',R.pts.slice(-420),t);
 $('rec').lastElementChild.textContent=`끝내기 ${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;
 if(m!=null){$('note').textContent=nm(m);const c=m-Math.round(m);$('noteSub').textContent=R.mode==='spk'?'반주가 섞일 수 있어요':Math.abs(c)<.28?'또렷해요':c<0?'살짝 낮아요':'살짝 높아요'}
 else if(t>3&&!R.pts.slice(-200).some(p=>p.m!=null)){$('note').textContent='듣고 있어요';$('noteSub').textContent=level<.006?'소리가 작아요. 조금 더 가까이':''}
 requestAnimationFrame(tick)}
function stopRec(){if(!R.on)return;R.on=false;R.dur=(performance.now()-R.t0)/1000;R.mr.stop();if(R.v)yt.pauseVideo();$('rec').classList.remove('on');$('rec').lastElementChild.textContent='녹음하며 부르기'}
async function doneRec(blob){micOff();if(R.dur<2)return toast('너무 짧아서 저장하지 않았어요.');
 const r={id:Date.now(),blob,dur:R.dur,vid:R.v?cur.id:null,title:R.v?cur.t:'반주 없이 부른 노래',sync:R.sync,rate,mode:R.mode,adj:0,an:R.mode==='ear'||!R.v?analyze(R.pts):null};
 if(!await recPut(r))toast('저장 공간이 없어 닫으면 사라져요. 파일로 저장해 주세요.');mark('song');showRes(r,true)}
$('rec').onclick=()=>R.on?stopRec():startRec();

function notes(pts,min=.3){const o=[];let s=[];const end=()=>{if(s.length>3&&s[s.length-1].t-s[0].t>=min){const v=s.map(p=>p.m).sort((a,b)=>a-b);o.push({m:v[v.length>>1],t:s[0].t,d:s[s.length-1].t-s[0].t,st:s.filter(p=>Math.abs(p.m-v[v.length>>1])<.5).length/s.length})}s=[]};
 for(const p of pts){if(p.m==null){if(s.length&&p.t-s[s.length-1].t>.08)end();continue}if(s.length){const k=s.slice(-12),a=k.reduce((x,q)=>x+q.m,0)/k.length;if(Math.abs(p.m-a)>.85||p.t-s[s.length-1].t>.1)end()}s.push(p)}end();return o}
const clamp=(v,a=0,b=100)=>Math.max(a,Math.min(b,v));
function analyze(pts){const n=notes(pts);if(n.length<3)return null;const T0=n.reduce((s,x)=>s+x.d,0),w=f=>n.reduce((s,x)=>s+f(x)*x.d,0)/T0,dev=x=>Math.abs(x.m-Math.round(x.m));
 const clear=clamp(112-w(dev)*250),steady=clamp(w(x=>x.st)*140-40),long=Math.max(...n.map(x=>x.d)),breath=clamp(long/4*100);
 const so=[...n].sort((a,b)=>a.m-b.m),hi=so[Math.floor(so.length*.97)].m,lo=so[Math.floor(so.length*.03)].m;
 const top=n.filter(x=>x.m>hi-3),low=n.filter(x=>x.m<=hi-3),q=l=>l.length?l.reduce((s,x)=>s+dev(x)*2+(1-x.st),0)/l.length:0;
 return{score:Math.round(clamp(40+clear*.28+steady*.22+breath*.1,0,100)),clear:Math.round(clear),steady:Math.round(steady),long,hi,lo,strain:low.length>2&&q(top)>q(low)+.18}}
function advise(r){const a=r.an;if(r.mode==='spk'&&r.vid)return'스피커로 불러서 반주가 함께 녹음됐어요. 이어폰을 끼고 부르면 점수와 조언이 나와요.';if(!a)return'목소리가 거의 잡히지 않았어요. 휴대폰을 조금 더 가까이 두고 불러 보세요.';
 const s=[`가장 높은 음 ${nm(a.hi)}, 가장 낮은 음 ${nm(a.lo)}.`];
 if(range&&a.hi>range.hi-1||a.strain)s.push(`높은 곳에서 힘들었어요. <a href="${yq(r.title.replace(/[\[(【].*?[\])】]/g,' ').slice(0,60)+' -3키 금영노래방')}" target="_blank" rel="noopener" style="color:var(--acc)">낮은 키 반주 찾기</a>`);
 else if(range&&a.hi<range.hi-5)s.push('높은 음에 여유가 있어요. 조금 더 높은 노래도 해 볼 만해요.');
 if(a.clear<60)s.push("음이 음 사이에 걸쳐요. '한 음 길게'를 먼저 해 보세요.");else if(a.steady<60)s.push("긴 음이 흔들려요. '숨 길게'가 도움이 돼요.");else if(a.long<1.5)s.push('구절 끝을 조금 더 길게 끌어 보세요.');else if(s.length<2)s.push('음이 또렷하고 안정적이에요.');return s.join(' ')}

/* ---------- 결과·다시 듣기 ---------- */
let P=null,S=null;
const fmt=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
function showRes(r,fresh){stopPlay();S={r,buf:null};$('dBox').close();$('rTitle').textContent=fresh?'다 불렀어요':r.title;const a=r.an;$('rScore').hidden=!a;
 if(a){const e=$('score');e.textContent=a.score;e.classList.toggle('pop',!!fresh);const l=a.score>=90?['가수 하셔도 되겠어요','오늘 목 상태 최고']:a.score>=75?['귀에 쏙 들어와요','한 번만 더 하면 90점']:a.score>=60?['느낌이 좋아요','연습한 만큼 늘어요']:['목이 덜 풀렸나 봐요','다음 곡은 더 좋을 거예요'];$('cheer').textContent=l[r.id%2];if(fresh)fanfare(a.score)}
 $('bars').innerHTML=a?[['음이 또렷함',a.clear,a.clear],['흔들림 없음',a.steady,a.steady],['가장 긴 음',clamp(a.long/4*100),a.long.toFixed(1)+'초']].map(([n,w,v])=>`<div class="bar"><span>${n}</span><i style="--w:${w}%"></i><b>${v}</b></div>`).join(''):'';
 $('advice').innerHTML=advise(r);$('rDuet').hidden=!r.vid||r.mode==='spk';$('sync').hidden=true;$('seek').max=r.dur;$('seek').value=0;syncTxt();
 if(S.u)URL.revokeObjectURL(S.u);S.u=URL.createObjectURL(r.blob);const d=new Date(r.id),z=n=>String(n).padStart(2,'0');$('rDown').href=S.u;$('rDown').download=`song_${d.getFullYear()}${z(d.getMonth()+1)}${z(d.getDate())}_${z(d.getHours())}${z(d.getMinutes())}.${/mp4/.test(r.blob.type)?'m4a':/ogg/.test(r.blob.type)?'ogg':'webm'}`;open('dRes')}
const syncTxt=()=>$('sV').textContent=S.r.adj?`${Math.abs(S.r.adj).toFixed(2)}초 ${S.r.adj>0?'당김':'늦춤'}`:'박자 맞춤';
async function getBuf(){if(!S.buf)S.buf=await ac().decodeAudioData(await S.r.blob.arrayBuffer());return S.buf}
function src(off){if(P?.n){P.n.onended=null;try{P.n.stop()}catch{}}const c=ac(),n=c.createBufferSource(),g=c.createGain();n.buffer=S.buf;g.gain.value=P.duet?1.8:1.4;n.connect(g);g.connect(c.destination);off=clamp(off,0,S.buf.duration-.01);n.start(0,off);n.onended=()=>stopPlay();P.n=n;P.at=c.currentTime-off}
async function playRec(duet){try{await getBuf()}catch{return toast('녹음을 열지 못했어요. 파일로 저장해 들어 보세요.')}
 const off=+$('seek').value>=S.buf.duration-.3?0:+$('seek').value;P={duet};$('rPlay').textContent=duet?'녹음 듣기':'멈춤';$('rDuet').textContent=duet?'멈춤':'반주랑 듣기';
 if(duet){if(cur?.id!==S.r.vid){const id=S.r.vid;cur={id,t:S.r.title};$('tvEmpty').hidden=true;$('title').textContent=cur.t;loadYT(id)}$('sync').hidden=false;
  const q=P,go=()=>{if(P!==q)return;if(!ready)return setTimeout(go,200);const s=S.r.sync,p=s.reduce((b,x)=>Math.abs(x[0]-off)<Math.abs(b[0]-off)?x:b,s[0]||[0,0]);yt.setPlaybackRate(S.r.rate);yt.setVolume(45);yt.seekTo(Math.max(0,p[1]+(off-p[0])*S.r.rate),true);yt.playVideo();P.wait=true};go()}
 else{if(ready&&state===1)yt.pauseVideo();src(off)}
 prog()}
function prog(){if(!P)return;if(P.duet&&S.r.sync.length&&ready&&state===1){const v=tOf(),s=S.r.sync,p=s.reduce((b,x)=>Math.abs(x[1]-v)<Math.abs(b[1]-v)?x:b,s[0]),want=p[0]+(v-p[1])/S.r.rate+S.r.adj;
  if(P.wait){if(v!==P.lv&&P.lv!=null){P.wait=false;src(want)}P.lv=v}else if(v!==P.lv){P.lv=v;if(Math.abs(ac().currentTime-P.at-want)>.18&&performance.now()-(P.fix||0)>1500){P.fix=performance.now();src(want)}}}
 if(P?.at!=null)$('seek').value=ac().currentTime-P.at;requestAnimationFrame(prog)}
function stopPlay(){if(!P)return;const d=P.duet;if(P.n){P.n.onended=null;try{P.n.stop()}catch{}}P=null;if(d&&ready){yt.pauseVideo();yt.setVolume(bk);yt.setPlaybackRate(rate)}$('rPlay').textContent='녹음 듣기';$('rDuet').textContent='반주랑 듣기'}
$('rPlay').onclick=()=>{const w=P&&!P.duet;stopPlay();if(!w)playRec(false)};
$('rDuet').onclick=()=>{const w=P&&P.duet;stopPlay();if(!w)playRec(true)};
$('seek').oninput=()=>{if(P){const d=P.duet,v=$('seek').value;stopPlay();$('seek').value=v;playRec(d)}};
const adj=d=>{S.r.adj=Math.round((S.r.adj+d)*100)/100;syncTxt();recPut(S.r);if(P?.n)P.fix=0,src(ac().currentTime-P.at+d)};
$('sM').onclick=()=>adj(.05);$('sP').onclick=()=>adj(-.05);
$('dRes').addEventListener('close',stopPlay);
$('rAgain').onclick=()=>{const v=S.r.vid;$('dRes').close();tab('sing');if(v&&cur?.id!==v)pickSong(v,S.r.title);else if(ready&&cur){const s=S.r.sync[0];yt.seekTo(s?Math.max(0,s[1]-.3):0,true);yt.pauseVideo()}};
async function showBox(){const l=await recAll();$('recs').innerHTML=l.length?l.map(r=>{const d=new Date(r.id);return`<div class="li"><button data-id="${r.id}"><span>${esc(r.title)}</span><small>&nbsp;${d.getMonth()+1}/${d.getDate()} · ${fmt(r.dur)}${r.an?` · ${r.an.score}점`:''}</small></button><button class="ic" data-del="${r.id}" aria-label="녹음 지우기">${svg('del')}</button></div>`}).join(''):'<p>아직 녹음이 없어요. 한 곡 불러 볼까요?</p>';open('dBox')}
$('box').onclick=()=>R.on?toast('녹음을 먼저 마쳐 주세요.'):showBox();
$('recs').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const l=await recAll(),r=l.find(x=>x.id==(b.dataset.id||b.dataset.del));if(b.dataset.del){mem.delete(r.id);try{await dbDo('readwrite',s=>s.delete(r.id))}catch{}await showBox();toast('녹음을 지웠어요.',async()=>{await recPut(r);showBox()})}else showRes(r)};

/* ---------- 발성 연습 ---------- */
const T={run:0,osc:[],i:0};
const day=(d=new Date())=>`${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;
const base=()=>range?Math.round(clamp(range.lo+(range.hi-range.lo)*.3,range.lo+1,Math.max(range.lo+1,range.hi-10))):sex==='m'?50:59;
const seq=(a,d=.55,last=1.1)=>a.map((m,i)=>({m,d:i===a.length-1?last:d}));
const song=(str,b,sh=0)=>str.split('/').map(p=>p.trim().split(/\s+/).map(x=>{const[n,d]=x.split(':');return{m:b+sh+ +n,d:+d*.52}}));
const E=[
 {id:'warm',n:'목 풀기',s:'1분, 준비',say:'콧소리로 편하게'},
 {id:'breath',n:'숨 길게',s:'한 숨에 몇 초?',say:'한 숨에 아—'},
 {id:'hold',n:'한 음 길게',s:'흔들림 잡기',f:b=>[0,2,4,5].map(k=>[{m:b+k+2,d:3.2}])},
 {id:'scale',n:'도레미파솔',s:'음정 계단',f:b=>[0,1,2,3].map(k=>seq([0,2,4,5,7,5,4,2,0].map(x=>x+b+k),.48))},
 {id:'arp',n:'도미솔도',s:'높은 음 가볍게',f:b=>[-1,0,1,2].map(k=>seq([0,4,7,12,7,4,0].map(x=>x+b+k),.52))},
 {id:'star',n:'작은 별',s:'노래, 쉬움',f:b=>song('0:1 0:1 7:1 7:1 9:1 9:1 7:2/5:1 5:1 4:1 4:1 2:1 2:1 0:2/7:1 7:1 5:1 5:1 4:1 4:1 2:2/0:1 0:1 7:1 7:1 9:1 9:1 7:2/5:1 5:1 4:1 4:1 2:1 2:1 0:2',b)},
 {id:'joy',n:'환희의 송가',s:'노래, 보통',f:b=>song('4:1 4:1 5:1 7:1 7:1 5:1 4:1 2:1/0:1 0:1 2:1 4:1 4:1.5 2:.5 2:2/4:1 4:1 5:1 7:1 7:1 5:1 4:1 2:1/0:1 0:1 2:1 4:1 2:1.5 0:.5 0:2',b,1)},
 {id:'syne',n:'올드 랭 사인',s:'노래, 도전',f:b=>song('-5:1 0:1.5 0:.5 0:1 4:1/2:1.5 0:.5 2:1 4:1/0:1.5 0:.5 4:1 7:1 9:3/9:1 7:1.5 4:.5 4:1 0:1/2:1.5 0:.5 2:1 4:1/0:1.5 -3:.5 -3:1 -5:1 0:3',b,3)}];
const log=()=>store.get('log',{});
function mark(id,v){const l=log(),d=day();(l[d]??={})[id]=Math.max(l[d][id]||0,v??1);store.set('log',l);drawEx()}
function streak(){const l=log();let n=0,d=new Date();if(!l[day(d)])d.setDate(d.getDate()-1);while(l[day(d)]){n++;d.setDate(d.getDate()-1)}return n}
function drawEx(){const t=log()[day()]||{};$('exs').innerHTML=E.map((e,i)=>`<button data-i="${i}" aria-pressed="${i===T.i}"><span>${e.n}<small>${e.s}</small></span>${t[e.id]?`<em>${e.id==='breath'?t[e.id]+'초':e.f?t[e.id]+'점':'했어요'}</em>`:''}</button>`).join('');
 const n=streak(),k=Object.keys(t).length;$('streak').textContent=n?`${n}일째 이어서 연습 중 · 오늘 ${k}가지 했어요`:'위에서부터 차례로 하면 10분쯤 걸려요.'}
function idleEx(){const e=E[T.i];$('exMsg').textContent=e.n;$('exSub').textContent=e.f?'듣고 나서 따라 불러요':e.say;$('exGo').textContent='시작';if($('train').hidden)return;if(e.f)drawPh(e.f(base())[0],null,[]);else{const[g,w,h]=ctx('game');ring(g,w,h,0,e.id==='warm'?'1분':'아—')}}
$('exs').onclick=e=>{const b=e.target.closest('button');if(!b)return;stopEx();T.i=+b.dataset.i;drawEx();idleEx()};
function ring(g,w,h,f,t){const r=Math.min(w,h-50)*.36,x=w/2,y=h/2+18;g.lineWidth=14;g.lineCap='round';g.strokeStyle=C.line;g.beginPath();g.arc(x,y,r,0,7);g.stroke();if(f>0){g.strokeStyle=C.acc;g.beginPath();g.arc(x,y,r,-Math.PI/2,-Math.PI/2+Math.min(.9999,f)*2*Math.PI);g.stroke()}g.fillStyle=C.ink;g.font=`${Math.round(r*.55)}px Jua,system-ui`;g.textAlign='center';g.textBaseline='middle';g.fillText(t,x,y);g.textBaseline='alphabetic'}
function drawPh(ph,now,pts){const[g,w,h]=ctx('game'),ms=ph.map(p=>p.m),a=Math.min(...ms)-3,b=Math.max(...ms)+3,D=ph.reduce((s,p)=>s+p.d,0),L=12,x=t=>L+t/D*(w-L*2),y=grid(g,w,h,a,Math.max(b,a+12),50);let t=0;
 ph.forEach(p=>{const on=now!=null&&now>=t&&now<t+p.d;g.fillStyle=on?C.acc:'#b8617c';g.beginPath();g.roundRect(x(t)+2,y(p.m)-9,x(t+p.d)-x(t)-4,18,9);g.fill();t+=p.d});
 trail(g,pts,x,y,p=>p.ok?C.ok:C.bad);if(now!=null){g.strokeStyle=C.ink;g.lineWidth=2;g.beginPath();g.moveTo(x(now),46);g.lineTo(x(now),h-6);g.stroke()}}
const frame=()=>new Promise(r=>requestAnimationFrame(r));
function stopEx(){T.run=0;T.osc.forEach(o=>{try{o.stop()}catch{}});T.osc=[]}
async function during(id,sec,fn){const t0=performance.now();for(;;){await frame();if(T.run!==id)return false;const t=(performance.now()-t0)/1000;if(t>=sec)return true;if(fn(t)===false)return true}}
async function runEx(){
 if(T.run)return stopEx();const e=E[T.i],id=T.run=Date.now();$('exGo').textContent='그만하기';
 if(R.on)stopRec();if(ready&&state===1)yt.pauseVideo();
 const fin=()=>{if(T.run===id||!T.run){T.run=0;T.osc=[];micOff();$('exGo').textContent='한 번 더'}};
 if(e.id==='warm'){const st=[['음—','입 다물고 콧소리로, 코가 울리게',20],['푸르르','입술 떨면서 낮게 높게',20],['하아—','하품하듯 목을 넓게',20]];let i=0;
  for(const[m,s,d]of st){$('exMsg').textContent=m;$('exSub').textContent=s;if(!await during(id,d,t=>{const[g,w,h]=ctx('game');ring(g,w,h,(i*20+t)/60,String(Math.ceil(d-t)))})){fin();return idleEx()}i++}
  mark('warm');$('exMsg').textContent='목이 풀렸어요';$('exSub').textContent="다음은 '숨 길게'";return fin()}
 if(!await mic()){fin();return idleEx()}
 if(e.id==='breath'){$('exMsg').textContent='숨 들이쉬고';$('exSub').textContent='소리를 내면 시간이 가요';let s=0,q=0,best=0,lt=0;
  const ok=await during(id,60,t=>{pitch();if(level>.012){if(!s)s=t;lt=t;best=t-s}else if(s&&t-lt>.45){if(best<1.5){s=0;best=0}else return false}if(s)$('exMsg').textContent='좋아요, 계속';else if(t>15)return false;const[g,w,h]=ctx('game');ring(g,w,h,best/15,best.toFixed(1))});
  if(!ok){fin();return idleEx()}if(best<1.5){$('exMsg').textContent='소리를 못 들었어요';$('exSub').textContent='조금 더 크게 내 보세요'}else{const v=Math.round(best*10)/10;mark('breath',v);$('exMsg').textContent=`${v}초`;$('exSub').textContent=v>=15?'숨이 아주 길어요':v>=10?'좋아요, 15초까지 가 봐요':'배에 힘을 조금씩, 천천히';if(v>=15)fanfare(90)}return fin()}
 const ph=e.f(base()),sc=[];let heard=0;
 for(let k=0;k<ph.length;k++){const p=ph[k],D=p.reduce((s,x)=>s+x.d,0),c=ac();let at=c.currentTime+.15;$('exMsg').textContent='들어 보세요';$('exSub').textContent=`${k+1} / ${ph.length}`;p.forEach(x=>{tone(x.m,at,x.d*.95);at+=x.d});
  if(!await during(id,D+.2,t=>drawPh(p,clamp(t-.15,0,D),[]))){fin();return idleEx()}
  $('exMsg').textContent='따라 부르세요';if(!await during(id,.6,()=>drawPh(p,0,[]))){fin();return idleEx()}
  const pts=[];let hit=0,all=0;
  if(!await during(id,D,t=>{let m=pitch(),s=0,n=p[0];const u=Math.max(0,t-.06);for(const x of p){if(u<s+x.d){n=x;break}s+=x.d;n=x}let ok=false;if(m!=null){heard++;m-=12*Math.round((m-n.m)/12);ok=Math.abs(m-n.m)<.6}if(u-s>Math.min(.16,n.d*.35)){all++;if(ok)hit++}pts.push({t,m,ok});drawPh(p,t,pts);if(m!=null)$('exSub').textContent=ok?'딱 맞아요':m<n.m?'조금 더 높게':'조금 더 낮게'})){fin();return idleEx()}
  sc.push(all?hit/all:0);$('exMsg').textContent=sc[k]>.8?'아주 좋아요':sc[k]>.5?'좋아요':'다음엔 더 잘돼요';if(!await during(id,.7,()=>{})){fin();return idleEx()}}
 const v=Math.round(clamp(sc.reduce((a,b)=>a+b,0)/sc.length*112));if(heard>20)mark(e.id,Math.max(v,1));$('exMsg').textContent=`${v}점`;$('exSub').textContent=v>=90?'귀가 정말 좋아요':v>=70?'거의 다 왔어요':heard>20?'먼저 듣고, 속으로 부른 뒤 소리 내 보세요':'소리를 못 들었어요';if(v>=70)fanfare(v);fin()}
$('exGo').onclick=runEx;

/* ---------- 내 음역 ---------- */
const V={run:0};
const TY={m:[['베이스',52],['바리톤',55],['테너',60]],f:[['알토',63],['메조소프라노',67],['소프라노',71]]};
function drawVoice(){$('gM').setAttribute('aria-pressed',sex==='m');$('gF').setAttribute('aria-pressed',sex==='f');if(!V.run){$('vMsg').textContent=range?'내 목소리':'내 음역 재기';$('vSub').textContent=range?'':'낮은 음, 높은 음 8초씩'}
 $('vGo').textContent=V.run?'그만하기':range?'다시 재기':'재기 시작';
 $('vRes').innerHTML=range?[['lo','가장 낮은 음'],['hi','가장 높은 음']].map(([k,n])=>`<div><small>${n}</small><span class="j">${nm(range[k])}</span><span class="adj"><button data-k="${k}" data-d="-1" aria-label="${n} 반음 내리기">−</button><button data-k="${k}" data-d="1" aria-label="${n} 반음 올리기">+</button></span></div>`).join(''):'';
 if(range){const c=(range.lo+range.hi)/2,t=TY[sex].reduce((a,b)=>Math.abs(b[1]-c)<Math.abs(a[1]-c)?b:a);$('vType').textContent=`${Math.floor((range.hi-range.lo)/12)}옥타브 ${(range.hi-range.lo)%12?'+ 반음 '+(range.hi-range.lo)%12+'개 ':''}폭이고, ${t[0]}에 가까워요(참고용). 노래는 최고음이 ${nm(range.hi-2)}쯤이면 편해요.`}else $('vType').textContent='재고 나면 발성 연습의 높이와 노래 추천이 내 목소리에 맞춰져요.';
 piano();if(!V.run&&!$('voice').hidden)live('vc',[],0)}
function piano(){if($('voice').hidden)return;const[g,w,h]=ctx('piano'),a=36,b=84,wh=[];for(let m=a;m<=b;m++)if(![1,3,6,8,10].includes(m%12))wh.push(m);const k=w/wh.length,inr=m=>range&&m>=range.lo&&m<=range.hi,H=h-20;
 wh.forEach((m,i)=>{g.fillStyle=inr(m)?C.acc:'#fff4ee';g.fillRect(i*k+.5,0,k-1,H);if(m%12===0){g.fillStyle=C.sub;g.font='12px system-ui';g.textAlign='left';g.fillText(`${m/12-3}옥 도`,Math.min(i*k,w-34),h-5)}});
 wh.forEach((m,i)=>{if([0,2,5,7,9].includes(m%12)&&m<b){g.fillStyle=inr(m+1)?'#b08a00':'#2b0d18';g.fillRect((i+1)*k-k*.3,0,k*.6,H*.6)}})}
$('vRes').onclick=e=>{const b=e.target.closest('button');if(!b)return;const v=range[b.dataset.k]+ +b.dataset.d,r={...range,[b.dataset.k]:v};if(r.hi-r.lo<5||r.lo<30||r.hi>96)return;range=r;store.set('range',r);drawVoice()};
const setSex=s=>{sex=s;store.set('sex',s);part=s;drawVoice();drawRc()};$('gM').onclick=()=>setSex('m');$('gF').onclick=()=>setSex('f');
$('vRec').onclick=()=>tab('rcm');
$('vGo').onclick=async()=>{if(V.run){V.run=0;return}if(R.on)stopRec();if(ready&&state===1)yt.pauseVideo();const id=V.run=Date.now();if(!await mic()){V.run=0;return drawVoice()}if(V.run!==id)return;$('vGo').textContent='그만하기';mid=null;const got={};
 for(const[k,m,s]of[['lo','아— 점점 낮게','편하게 낼 수 있는 데까지'],['hi','아— 점점 높게','목이 아프기 전까지만']]){const pts=[],t0=performance.now();let t=0;while((t=(performance.now()-t0)/1000)<9.5){await frame();if(V.run!==id){V.run=0;micOff();return drawVoice()}$('vMsg').textContent=t<1.5?'준비하세요':m;$('vSub').textContent=t<1.5?m:`${s} · ${Math.ceil(9.5-t)}초`;const p=pitch();if(t>1.5)pts.push({t,m:p});live('vc',pts,t)}
  const n=notes(pts,.28).map(x=>x.m).filter(x=>x>34&&x<92);if(n.length)got[k]=Math.round(k==='lo'?Math.min(...n):Math.max(...n))}
 V.run=0;micOff();if(got.lo==null||got.hi==null||got.hi-got.lo<5){drawVoice();$('vMsg').textContent='잘 못 들었어요';$('vSub').textContent='한 음을 1초쯤 멈추며 내려가 보세요';return}
 range=got;store.set('range',got);drawVoice();$('vMsg').textContent='다 쟀어요';toast('연습 높이와 추천을 내 목소리에 맞췄어요.')};

/* ---------- 노래 추천 ---------- */
const MOOD=[['calm','잔잔한 밤'],['fun','신나게'],['love','사랑·고백'],['bye','이별·쓸쓸'],['up','힘내고 싶을 때'],['old','그때 그 노래'],['rain','비 오는 날']];
/* 제목|가수|m,f,d(둘이)|난이도1~3|분위기 */
const DB=`서른 즈음에|김광석|m|1|calm,bye,old
이등병의 편지|김광석|m|1|bye,old
사랑했지만|김광석|m|2|bye,rain,old
너에게 난, 나에게 넌|자전거 탄 풍경|m|1|love,old,calm
걱정말아요 그대|이적|m|1|up,calm
다행이다|이적|m|2|love
하늘을 달리다|이적|m|3|fun,up
벚꽃 엔딩|버스커 버스커|m|2|fun,love
여수 밤바다|버스커 버스커|m|1|calm,bye
말하는 대로|처진 달팽이|m|1|up
그대에게|무한궤도|m|2|fun,up,old
붉은 노을|이문세|m|2|fun,old
옛사랑|이문세|m|1|calm,bye,old
소녀|이문세|m|1|calm,love,old
광화문 연가|이문세|m|2|bye,old
비처럼 음악처럼|김현식|m|2|rain,old
내 사랑 내 곁에|김현식|m|2|bye,old
모든 날, 모든 순간|폴킴|m|2|love,calm
비|폴킴|m|2|rain,bye
취중진담|전람회|m|1|love,old
기억의 습작|전람회|m|2|bye,old,rain
좋니|윤종신|m|3|bye
고백|델리스파이스|m|1|love,old
고백|뜨거운 감자|m|1|love,calm
응급실|izi|m|3|bye,old
가시|버즈|m|3|bye,old
촛불하나|god|m|1|up,fun,old
길|god|m|1|up,calm,old
흰수염고래|YB|m|2|up,calm
나는 나비|YB|m|2|up,fun
여행을 떠나요|조용필|m|2|fun,old
바운스|조용필|m|1|fun,love
이 밤의 끝을 잡고|솔리드|m|2|bye,old
천일동안|이승환|m|3|bye,old
비가 오는 날엔|비스트|m|2|rain,bye
기억을 걷는 시간|넬|m|2|bye,rain
한 페이지가 될 수 있게|DAY6|m|3|fun,up
예뻤어|DAY6|m|3|bye
사랑은 늘 도망가|임영웅|m|1|bye,calm
이젠 나만 믿어요|임영웅|m|2|love
편지|김광진|m|1|bye,calm,old
제주도의 푸른 밤|최성원|m|1|calm,fun,old
헤어지자 말해요|박재정|m|2|bye
소주 한 잔|임창정|m|3|bye,old,rain
밤편지|아이유|f|1|calm,love
너의 의미|아이유|f|1|love,calm
가을 아침|아이유|f|1|calm,up
스물다섯, 스물하나|자우림|f|2|bye,calm
매직 카펫 라이드|자우림|f|2|fun,old
낭만고양이|체리필터|f|3|fun,old
사건의 지평선|윤하|f|3|up,bye
비밀번호 486|윤하|f|3|fun,old
기다리다|윤하|f|2|bye,rain
애인 있어요|이은미|f|2|bye
만약에|태연|f|2|love,bye
보랏빛 향기|강수지|f|1|love,fun,old
인연|이선희|f|2|bye,calm
J에게|이선희|f|2|old,bye
아름다운 강산|이선희|f|3|fun,up,old
총맞은것처럼|백지영|f|2|bye
사랑 안 해|백지영|f|2|bye,old
바람이 분다|이소라|f|1|bye,rain
거위의 꿈|인순이|f|2|up,old
비와 당신|럼블피쉬|f|2|rain,bye
으라차차|럼블피쉬|f|2|up,fun
상록수|양희은|f|1|up,old
봄날은 간다|김윤아|f|1|calm,bye
어른|Sondia|f|1|calm,up
우산|에픽하이(윤하)|d|1|rain,bye
All For You|서인국·정은지|d|2|love,fun
그대 안의 블루|김현철·이소라|d|1|calm,love,old
그 남자 그 여자|바이브(장혜진)|d|2|bye,old
사랑보다 깊은 상처|임재범·박정현|d|3|bye,old
썸|소유·정기고|d|1|love,fun
우리 사랑 이대로|주영훈·이혜진|d|2|love,old
시작되는 연인들을 위해|이원진·류금덕|d|1|love,old
오르막길|윤종신·정인|d|2|up,calm
너를 위해|임재범|m|3|bye,old
사랑 Two|윤도현|m|2|love,old
사랑했나봐|윤도현|m|2|bye
나와 같다면|김장훈|m|2|bye,old
사랑합니다|팀|m|2|love
거리에서|김광석|m|2|bye,rain,old
너무 아픈 사랑은 사랑이 아니었음을|김광석|m|2|bye,old
일어나|김광석|m|1|up,old
바람이 불어오는 곳|김광석|m|1|calm,up
두 사람|성시경|m|1|love,calm
너의 모든 순간|성시경|m|2|love
내게 오는 길|성시경|m|2|love,old
넌 감동이었어|성시경|m|2|love
희재|성시경|m|2|bye
야생화|박효신|m|3|up,bye
눈의 꽃|박효신|m|3|love,calm
좋은 사람|박효신|m|2|bye
숨|박효신|m|2|up,calm
너였다면|정승환|m|2|bye
오래된 노래|스탠딩 에그|m|1|love,calm
나에게로 떠나는 여행|버즈|m|2|fun,old
겁쟁이|버즈|m|3|bye,old
슬픈 언약식|김정민|m|3|bye,old
말리꽃|이승철|m|3|bye,old
소녀시대|이승철|m|1|fun,old
그런 사람 또 없습니다|이승철|m|2|love
아마추어|이승철|m|1|up,calm
친구여|조용필|m|2|old,calm
단발머리|조용필|m|2|fun,old
그 겨울의 찻집|조용필|m|2|calm,bye,old
바람의 노래|조용필|m|2|calm,old
난 알아요|서태지와 아이들|m|2|fun,old
하여가|서태지와 아이들|m|2|fun,old
질풍가도|유정석|m|3|up,fun
낭만에 대하여|최백호|m|1|old,calm,rain
가로수 그늘 아래 서면|이문세|m|1|calm,old
사랑이 지나가면|이문세|m|1|bye,old
이젠 안녕|015B|m|1|bye,old
아주 오래된 연인들|015B|m|2|old,bye
세월이 가면|최호섭|m|2|old,bye
넌 할 수 있어|강산에|m|1|up,old
아파트|윤수일|m|1|fun,old
챔피언|싸이|m|2|fun,up
강남스타일|싸이|m|2|fun
연예인|싸이|m|2|fun,love
말달리자|크라잉넛|m|2|fun,old
밤이 깊었네|크라잉넛|m|2|fun,old,calm
허니|박진영|m|2|fun,old
너의 뒤에서|박진영|m|2|love,old
거짓말|빅뱅|m|2|fun
하루하루|빅뱅|m|2|bye,fun
봄여름가을겨울|빅뱅|m|1|calm
죽어도 못 보내|2AM|m|3|bye
내가 저지른 사랑|임창정|m|3|bye
그때 또 다시|임창정|m|3|bye,old
보고싶다|김범수|m|3|bye
끝사랑|김범수|m|2|love,bye
나타나|김범수|m|2|fun,love
신호등|이무진|m|2|fun,up
에피소드|이무진|m|2|love
주저하는 연인들을 위해|잔나비|m|2|love,calm
뜨거운 여름밤은 가고 남은 건 볼품없지만|잔나비|m|2|calm,bye
사랑인가 봐|멜로망스|m|3|love
선물|멜로망스|m|3|love
너를 만나|폴킴|m|2|love
봄날|방탄소년단|m|2|bye,calm
Dynamite|방탄소년단|m|2|fun,up
사랑을 했다|iKON|m|1|fun,bye
아무노래|지코|m|1|fun
술이 문제야|장덕철|m|2|bye
그날처럼|장덕철|m|2|bye
오늘도 빛나는 너에게|마크툽|m|2|love,up
이별택시|김연우|m|3|bye,rain
여전히 아름다운지|김연우|m|3|bye
흔들리는 꽃들 속에서 네 샴푸향이 느껴진거야|장범준|m|2|love,fun
노래방에서|장범준|m|1|fun,love
잠이 오질 않네요|장범준|m|2|love,calm
처음엔 사랑이란게|버스커 버스커|m|2|love
비의 랩소디|임재현|m|3|rain,bye
사랑에 연습이 있었다면|임재현|m|3|bye
사랑하기 때문에|유재하|m|2|love,old
가리워진 길|유재하|m|2|calm,old
그대 내 품에|유재하|m|2|love,old
별빛 같은 나의 사랑아|임영웅|m|1|love
모래 알갱이|임영웅|m|1|calm
다시 만날 수 있을까|임영웅|m|2|bye,up
막걸리 한잔|영탁|m|2|fun,old
찐이야|영탁|m|2|fun
무조건|박상철|m|1|fun,love
내 나이가 어때서|오승근|m|1|fun
땡벌|강진|m|1|fun,old
샤방샤방|박현빈|m|1|fun
곤드레 만드레|박현빈|m|1|fun
동반자|태진아|m|1|love,old
안동역에서|진성|m|1|old,bye
보릿고개|진성|m|2|old
홍시|나훈아|m|2|old,calm
테스형!|나훈아|m|2|old,up
아름다운 이별|김건모|m|2|bye,old
핑계|김건모|m|2|fun,old
잘못된 만남|김건모|m|3|fun,old
첫인상|김건모|m|2|fun,old
커플|젝스키스|m|1|love,fun,old
같은 베개|테이|m|3|bye
사랑과 우정 사이|피노키오|m|2|old,bye
내가 너의 곁에 잠시 살았다는 걸|토이|m|2|bye,old
좋은 사람|토이|m|2|bye
바람기억|나얼|m|3|bye
거짓말|god|m|2|bye,old
어머님께|god|m|1|old,up
아로하|쿨|m|2|love,old
여름 이야기|DJ DOC|m|1|fun,old
런투유|DJ DOC|m|2|fun,old
캔디|H.O.T.|m|1|fun,old
한 남자|김종국|m|3|love,old
사랑스러워|김종국|m|2|love,fun
제자리걸음|김종국|m|2|bye
그대라는 사치|한동근|m|3|love,bye
이 소설의 끝을 다시 써보려 해|한동근|m|3|bye
내 사람|SG워너비|m|3|love
라라라|SG워너비|m|2|love
살다가|SG워너비|m|3|bye
그대만 있다면|너드커넥션|m|2|love
I Love You|포지션|m|2|love,old
내 생에 봄날은|캔|m|3|bye,old
여름 안에서|듀스|m|1|fun,old
아름다운 구속|김종서|m|3|love,old
너에게로 또 다시|변진섭|m|2|love,old
희망사항|변진섭|m|1|fun,love,old
홀로 된다는 것|변진섭|m|2|bye,old
너를 사랑해|한동준|m|1|love,old
사랑으로|해바라기|m|1|up,old
사랑을 위하여|김종환|m|1|love,old
존재의 이유|김종환|m|1|love,old
비 오는 날의 수채화|강인원·권인하·김현식|m|2|rain,old
모르시나요|조째즈|m|2|love,bye
첫눈처럼 너에게 가겠다|에일리|f|3|love
보여줄게|에일리|f|3|bye,up
노래가 늘었어|에일리|f|2|bye
좋은 날|아이유|f|3|love,fun
Love wins all|아이유|f|2|love
너랑 나|아이유|f|2|fun
금요일에 만나요|아이유|f|1|love,fun
strawberry moon|아이유|f|2|love,fun
내 손을 잡아|아이유|f|1|love,fun
아이와 나의 바다|아이유|f|3|up
나의 사춘기에게|볼빨간사춘기|f|2|calm,up
우주를 줄게|볼빨간사춘기|f|1|love,fun
여행|볼빨간사춘기|f|1|fun
나만 안되는 연애|볼빨간사춘기|f|1|bye,fun
밤양갱|비비|f|1|fun,love
시간을 거슬러|린|f|2|bye
사랑했잖아|린|f|2|bye
술 한잔해요|지아|f|2|bye
헤어지는 중입니다|이은미|f|2|bye
체념|빅마마|f|3|bye
한숨|이하이|f|1|calm,up
Rain|박혜경|f|1|rain,fun,old
꿈에|박정현|f|3|bye,old
편지할게요|박정현|f|2|love
행복한 나를|에코|f|2|fun,old
진달래꽃|마야|f|2|up,old
화장을 고치고|왁스|f|2|bye,old
Tell me|원더걸스|f|1|fun
Nobody|원더걸스|f|1|fun
Gee|소녀시대|f|1|fun
다시 만난 세계|소녀시대|f|2|up,fun
소원을 말해봐|소녀시대|f|1|fun
Rollin'|브레이브걸스|f|2|fun
Hype Boy|NewJeans|f|1|fun
Ditto|NewJeans|f|1|calm
LOVE DIVE|아이브|f|2|fun
I AM|아이브|f|2|up,fun
Next Level|aespa|f|2|fun
오르트구름|윤하|f|2|up,fun
혜성|윤하|f|2|love
비도 오고 그래서|헤이즈|f|2|rain,bye
저 별|헤이즈|f|2|calm
시든 꽃에 물을 주듯|HYNN|f|3|bye
스윗드림|장나라|f|1|love,fun,old
빙글빙글|나미|f|1|fun,old
개똥벌레|신형원|f|1|old,calm
사랑의 미로|최진희|f|2|old,bye
립스틱 짙게 바르고|임주리|f|2|old
남행열차|김수희|f|2|fun,old
짠짜라|장윤정|f|1|fun
어머나|장윤정|f|1|fun,love
사랑의 배터리|홍진영|f|1|fun,love
아모르 파티|김연자|f|1|fun,up
남이 될 수 있을까|볼빨간사춘기·스무살|d|1|bye
봄 사랑 벚꽃 말고|HIGH4·아이유|d|1|love,fun
대낮에 한 이별|박진영·선예|d|1|bye,fun
애상|쿨|d|2|fun,old
해변의 여인|쿨|d|1|fun,old
슬퍼지려 하기 전에|쿨|d|1|fun,bye,old
칵테일 사랑|마로니에|d|1|fun,love,old
다정히 내 이름을 부르면|경서예지·전건호|d|1|love`.split('\n').map(l=>{const[t,a,p,v,m]=l.split('|');return{t,a,p,v:+v,m:m.split(',')}});
let mood=store.get('mood','calm'),part=sex,off=0;const PER=()=>innerHeight<700?4:innerHeight<790?5:6;
const NEED={m:[0,64,67,70],f:[0,69,72,75]};
function fit(s){if(!range)return['b',['','편한 노래','보통 높이','높은 노래'][s.v]];if(s.p!=='d'&&s.p!==sex)return['b','내 목소리 키로'];const g=range.hi-NEED[sex][s.v];return g>=1?['a','내 목소리에 편해요']:g>=-2?['b','조금 도전']:['c','낮은 키로 부르기']}
function drawRc(){$('moods').innerHTML=MOOD.map(([k,n])=>`<button data-m="${k}" aria-pressed="${k===mood}">${n}</button>`).join('');
 $('parts').innerHTML=[['m','남자 노래'],['f','여자 노래'],['d','둘이 부르기']].map(([k,n])=>`<button data-p="${k}" aria-pressed="${k===part}">${n}</button>`).join('');
 const w={a:0,b:1,c:2};const sd=k=>{let h=new Date().getDate();for(const c of k)h=(h*31+c.charCodeAt(0))%9973;return h};let l=DB.filter(s=>s.p===part&&s.m.includes(mood)).sort((x,y)=>w[fit(x)[0]]-w[fit(y)[0]]||sd(x.t)-sd(y.t));const total=l.length,per=PER();if(off>=total)off=0;
 l=l.slice(off,off+per);$('more').hidden=total<=per;$('more').textContent=`다른 노래 보기 (${Math.min(off+per,total)}/${total}곡)`;
 $('songs').innerHTML=l.length?l.map(s=>{const[c,f]=fit(s),key=s.p!=='d'&&s.p!==sex?(sex==='m'?' 남자키':' 여자키'):c==='c'?' -3키':'';return`<div class="song"><div><b>${esc(s.t)}</b><small>${esc(s.a)}</small> <span class="fit ${c}">${f}</span></div><a class="b p" target="_blank" rel="noopener" data-q="${esc(`${s.t} ${s.a}${key}`)}" href="${yq(`${s.t} ${s.a}${key} 금영노래방`)}">찾기</a></div>`}).join(''):'<p class="card">이 분위기에는 아직 노래가 없어요. 다른 기분을 골라 보세요.</p>';
 $('rcNote').textContent=range?'높이는 어림값이에요. 한 번 녹음하면 내 키에 맞는지 알려 줘요.':"'내 목소리'에서 음역을 재면 나에게 편한 노래부터 나와요."}
$('moods').onclick=e=>{const b=e.target.closest('button');if(b){mood=b.dataset.m;off=0;store.set('mood',mood);drawRc()}};
$('parts').onclick=e=>{const b=e.target.closest('button');if(b){part=b.dataset.p;off=0;drawRc()}};
$('more').onclick=()=>{off+=PER();drawRc()};

/* ---------- 잘하는 법 ---------- */
const TIP=[
 ['처음 시작','하루 15분이면 충분해요','한 번에 오래 부르기보다 짧게 자주가 나아요.',['목 풀기와 숨 길게로 5분','음정 연습 한 가지 5분','한 곡에서 안 되는 네 마디만 골라 구간 반복 5분','일주일에 한 번 같은 곡을 녹음해 지난주와 비교하기'],'warm'],
 ['음이 틀려요','부르기 전에 먼저 들으세요','음정은 목보다 귀가 먼저예요.',['첫 음을 듣고 속으로 부른 뒤 소리 내기','이어폰 한쪽을 빼서 내 목소리도 듣기','그래프가 빨간 곳을 찾아 느리게 다시 부르기'],'scale'],
 ['고음이 힘들어요','크게 말고 가볍게','밀어붙이면 목이 조여서 오히려 안 올라가요.',['턱과 어깨의 힘을 빼고, 턱을 들지 않기','고음 바로 앞에서 숨을 새로 채우기','작은 소리나 가성으로 먼저 음을 찾고 조금씩 키우기','그래도 힘들면 2~3키 낮추기. 원키가 정답은 아니에요'],'arp'],
 ['숨이 차요','쉴 곳을 정해 두세요','숨이 모자라기보다 한꺼번에 내보내는 경우가 많아요.',['어깨는 그대로, 옆구리와 배가 부풀게 들이쉬기','가사에서 숨 쉴 자리를 미리 정하기','첫 글자에 숨을 다 쓰지 않고 구절 끝까지 나눠 쓰기'],'breath'],
 ['박자를 놓쳐요','몸으로 먼저 익히세요','가사를 읽느라 늦는 일이 많아요.',['발로 박자를 짚으며 가사를 말하듯 읽기','빠르기를 조금 느리게 해서 부르고 원래대로 올리기','가사를 안 보고 부를 만큼 외우기'],'star'],
 ['밋밋해요','말하듯 부르세요','크고 작은 차이가 있어야 노래가 살아나요.',['1절은 작게, 후렴은 크게','중요한 낱말 하나만 골라 힘주기','구절 끝을 뚝 끊지 말고 스르르 줄이기','에코를 끄고 녹음해서 맨 목소리로 들어 보기'],'hold'],
 ['목 지키기','아프면 바로 쉬세요','따갑거나 쉬는 느낌은 그만하라는 신호예요.',['부르기 전에 목 풀기, 중간중간 물 마시기','40분쯤 부르면 10분 쉬기','헛기침하거나 속삭이는 것도 목에 부담이 돼요','쉰 목소리가 3주 넘게 이어지면 이비인후과에 가 보기'],'warm']];
let pi=0;
function drawTip(){$('probs').innerHTML=TIP.map((t,i)=>`<button data-i="${i}" aria-pressed="${i===pi}">${t[0]}</button>`).join('');const t=TIP[pi],e=E.find(x=>x.id===t[4]);$('tip').innerHTML=`<h2>${t[1]}</h2><p>${t[2]}</p><ol>${t[3].map(x=>`<li>${x}</li>`).join('')}</ol><button class="p" id="tipGo">'${e.n}' 연습하기</button>`;$('tipGo').onclick=()=>{T.i=E.indexOf(e);drawEx();tab('train')};$('tip').scrollTop=0}
$('probs').onclick=e=>{const b=e.target.closest('button');if(b){pi=+b.dataset.i;drawTip()}};

/* ---------- 탭 ---------- */
const TAB=[['sing','노래방'],['train','발성 연습'],['voice','내 목소리'],['rcm','노래 추천'],['how','잘하는 법']];
$('tabs').innerHTML=TAB.map(([k,n])=>`<button role="tab" data-t="${k}">${svg(k)}${n}</button>`).join('');
$('tabs').onclick=e=>{const b=e.target.closest('button');if(b)tab(b.dataset.t)};
function tab(k){if(R.on&&k!=='sing')return toast('녹음을 먼저 마쳐 주세요.');if(k!=='train')stopEx();if(k!=='voice')V.run=0;if(k!=='sing'&&ready&&state===1)yt.pauseVideo();
 TAB.forEach(([t])=>{$(t).hidden=t!==k;document.querySelector(`[data-t=${t}]`).setAttribute('aria-selected',t===k)});draw(k)}
function draw(k){if(k==='sing'&&!R.on)live('live',[],0);if(k==='train'&&!T.run){drawEx();idleEx()}if(k==='voice')drawVoice();if(k==='rcm')drawRc();if(k==='how')drawTip()}
addEventListener('resize',()=>draw(TAB.find(([t])=>!$(t).hidden)[0]));
$('mEar').onclick=()=>{if(R.on)return toast('녹음 중에는 바꿀 수 없어요.');setMode('ear')};$('mSpk').onclick=()=>{if(R.on)return toast('녹음 중에는 바꿀 수 없어요.');setMode('spk');toast('스피커로 부르면 점수는 나오지 않아요.')};
$('help').onclick=()=>open('dHelp');
setMode(mode);setEcho();
/* 유튜브 [공유]로 들어온 주소 */
const u=new URLSearchParams(location.search),sh=vid(u.get('url'))||vid(u.get('text'))||vid(u.get('title'));
if(location.search)history.replaceState(null,'',location.pathname);
tab('sing');if(sh)pickSong(sh);
document.fonts?.ready.then(()=>{if(!T.run&&!$('train').hidden)idleEx()});
window.__sing={detect,notes,analyze,E,DB,nm,base,A,R};

/* ---------- 앱 안에서 찾기 (유튜브 검색 키 · 이 기기에만 저장) ---------- */
{
const key=()=>store.get('ytkey',''),dec=t=>new DOMParser().parseFromString(t,'text/html').body.textContent;
let Q=[];
async function ytSearch(q){
 const box=$('found');keyUI();if(!q)return;store.set('lastQ',q);box.innerHTML='<p class="s">찾는 중…</p>';
 try{const u='https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=15&videoEmbeddable=true&videoSyndicated=true&regionCode=KR&relevanceLanguage=ko&q='+encodeURIComponent(q+' 노래방 반주')+'&key='+encodeURIComponent(key());
  const r=await fetch(u),j=await r.json().catch(()=>({}));
  if(!r.ok){const why=(j.error&&j.error.errors&&j.error.errors[0]&&j.error.errors[0].reason)||'',msg=(j.error&&j.error.message)||'';box.innerHTML=`<p class="s">${/quota/i.test(why)?'오늘 찾기 횟수를 다 썼어요. 내일 다시 돼요. 지금은 아래 유튜브 단추로 찾아 주세요.':/key|forbidden|referer|blocked/i.test(why+msg)?'검색 키가 맞지 않아요. 검색 연결에서 키를 다시 넣어 주세요.':'지금은 찾을 수 없어요. 잠시 뒤 다시 해 주세요.'}</p>`;$('qGo').parentNode.hidden=false;return}
  const bl=store.get('blocked',[]);Q=(j.items||[]).filter(x=>x.id&&x.id.videoId&&!bl.includes(x.id.videoId)&&!/TJ|Ziller|티제이/i.test(x.snippet.channelTitle)).map(x=>({id:x.id.videoId,t:dec(x.snippet.title),c:dec(x.snippet.channelTitle),img:(x.snippet.thumbnails&&x.snippet.thumbnails.default&&x.snippet.thumbnails.default.url)||''}));
  box.innerHTML=Q.length?Q.map((x,i)=>`<button class="hit" data-i="${i}">${/^https:\/\/i\.ytimg\.com\//.test(x.img)?`<img src="${esc(x.img)}" alt="" loading="lazy">`:''}<span><b>${esc(x.t)}</b><small>${esc(x.c)}</small></span></button>`).join(''):'<p class="s">찾은 영상이 없어요. 제목을 조금 바꿔 보세요.</p>'}
 catch{box.innerHTML='<p class="s">인터넷 연결을 확인해 주세요.</p>'}}
window.__ytSearch=ytSearch;
$('found').onclick=e=>{const b=e.target.closest('.hit');if(!b)return;const all=Q,i=+b.dataset.i,x=all[i];Q=all.slice(i+1).concat(all.slice(0,i));pickSong(x.id,x.t)};
$('qFind').onclick=()=>key()?ytSearch($('q').value.trim()):open('dKey');
$('q').addEventListener('keydown',e=>{if(e.key==='Enter'&&key()){e.preventDefault();e.stopImmediatePropagation();ytSearch($('q').value.trim())}},true);
window.__next=()=>{const x=Q.shift();if(!x)return false;toast('막힌 영상이라 다음 반주로 바꿨어요.');setTimeout(()=>pickSong(x.id,x.t),50);return true};
document.addEventListener('click',e=>{const a=e.target.closest('a[href*="youtube.com/results"]');if(!a||!key())return;e.preventDefault();e.stopImmediatePropagation();
 let q=a.dataset.q;if(!q){try{q=new URL(a.href).searchParams.get('search_query')||''}catch{q=''}q=q.replace(/금영노래방|가사 MR|노래방/g,'').trim()}$('q').value=q;openPick();ytSearch(q)},true);
function keyUI(){const k=key();$('keyNow').textContent=k?`연결됨 (끝자리 ${k.slice(-4)})`:'아직 연결 안 됨';$('keyDel').hidden=!k;$('pickTip').hidden=!!k;$('qGo').parentNode.hidden=!!k}
$('keySave').onclick=async()=>{const k=$('keyIn').value.trim();if(!/^[\w-]{30,60}$/.test(k))return toast('키 모양이 아니에요. 다시 복사해 주세요.');
 try{const r=await fetch('https://www.googleapis.com/youtube/v3/search?part=id&maxResults=1&type=video&q=test&key='+encodeURIComponent(k));if(r.ok){store.set('ytkey',k);$('keyIn').value='';keyUI();toast('연결됐어요. 이제 여기서 바로 찾아요.');$('dKey').close()}else toast('키가 아직 안 돼요. 웹사이트 제한을 확인하거나 몇 분 뒤 다시 넣어 주세요.')}catch{toast('인터넷 연결을 확인해 주세요.')}};
$('keyDel').onclick=()=>{store.set('ytkey','');keyUI();toast('검색 연결을 지웠어요.')};
$('keyOpen').onclick=$('keyOpen2').onclick=()=>{keyUI();open('dKey')};
keyUI();
}
}
