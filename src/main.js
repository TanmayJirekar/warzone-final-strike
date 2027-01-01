import * as THREE from 'three';
import './style.css';

const $=id=>document.getElementById(id),T=THREE,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),rnd=(a,b)=>a+Math.random()*(b-a);
const touch=matchMedia('(pointer:coarse)').matches;
const R=new T.WebGLRenderer({antialias:!touch});R.setPixelRatio(Math.min(devicePixelRatio,touch?1.25:1.75));R.shadowMap.enabled=true;R.outputEncoding=T.sRGBEncoding;document.body.prepend(R.domElement);
const scene=new T.Scene();scene.background=new T.Color(0x9fb0b8);scene.fog=new T.Fog(0x9fb0b8,30,95);
const cam=new T.PerspectiveCamera(75,1,.05,200);cam.rotation.order='YXZ';scene.add(cam);
function size(){R.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}addEventListener('resize',size);size();
scene.add(new T.HemisphereLight(0xdde8ff,0x4a3f30,.75));
const sun=new T.DirectionalLight(0xffe2b0,1);sun.position.set(25,40,15);sun.castShadow=true;sun.shadow.mapSize.set(touch?1024:2048,touch?1024:2048);
Object.assign(sun.shadow.camera,{left:-45,right:45,top:45,bottom:-45});scene.add(sun);
function tex(base,stripes,rep){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,128,128);
for(let i=0;i<900;i++){g.fillStyle=`rgba(${Math.random()<.5?0:255},${Math.random()<.5?0:200},0,.08)`;g.fillRect(rnd(0,128),rnd(0,128),rnd(1,5),rnd(1,5))}
g.fillStyle='rgba(0,0,0,.28)';if(stripes)for(let x=0;x<128;x+=stripes)g.fillRect(x,0,4,128);g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=5;g.strokeRect(0,0,128,128);
const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rep||1,rep||1);return t}
const mat=(map,rough=.85,metal=0)=>new T.MeshStandardMaterial({map,roughness:rough,metalness:metal});
const M={con:mat(tex('#8d8a80')),wood:mat(tex('#8a6a40',32)),red:mat(tex('#8b3b30',14),.6,.3),blue:mat(tex('#2f566e',14),.6,.3),green:mat(tex('#4d5c38',14),.6,.3),sand:mat(tex('#a08f68',0))};
const ground=new T.Mesh(new T.PlaneGeometry(60,60),mat(tex('#77705f',0,14),1));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const boxes=[],solids=[ground];
function box(x,z,w,h,d,m){const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,h/2,z);o.castShadow=o.receiveShadow=true;scene.add(o);solids.push(o);boxes.push({x,z,w,d,h})}
[[0,-30.5,62,1],[0,30.5,62,1],[-30.5,0,1,62],[30.5,0,1,62]].forEach(a=>box(a[0],a[1],a[2],4,a[3],M.con));
// containers, cover, sandbags
[[-14,-10,7,2.8,2.6,M.red],[14,10,7,2.8,2.6,M.blue],[-12,14,2.6,2.8,7,M.green],[12,-14,2.6,2.8,7,M.red],[0,-20,9,2.8,2.6,M.blue],[0,20,9,2.8,2.6,M.green],[-23,3,2.6,2.8,8,M.blue],[23,-3,2.6,2.8,8,M.green]].forEach(a=>box(...a));
[[-6,-4],[6,4],[-7,7],[7,-7],[-20,-20],[20,20],[-20,21],[20,-21],[18,1],[-17,-1]].forEach(([x,z],i)=>{box(x,z,1.6,1.2,1.6,M.wood);if(i>3)box(x+1.6,z,1.4,2,1.4,M.wood)});
[[0,-9],[0,9],[-10,1],[10,-1]].forEach(([x,z],i)=>box(x,z,i<2?5:1,1.1,i<2?1:5,M.sand));
// central rooftop with stairs
box(0,0,6,2,6,M.con);for(let i=1;i<6;i++){box(3+(6-i)*.7-.35,0,.7,i*.34,2.4,M.con);box(-3-(6-i)*.7+.35,0,.7,i*.34,2.4,M.con)}
// watchtowers
for(const [x,z] of [[-25,-25],[25,25]]){box(x,z,3,5,3,M.wood);box(x,z,4,5.4,4,M.green)}
const over=(b,x,z,r)=>Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r;
const blocked=(x,z,y)=>Math.abs(x)>29.6||Math.abs(z)>29.6||boxes.some(b=>b.h>y+.4&&over(b,x,z,.35));
const floor=(x,z,y)=>boxes.reduce((f,b)=>b.h<=y+.4&&b.h>f&&over(b,x,z,.3)?b.h:f,0);
// nav grid
const N=30,cell=v=>Math.max(0,Math.min(N-1,Math.floor((v+30)/2))),mid=i=>i*2-29;
const walk=[...Array(N*N)].map((_,i)=>!blocked(mid(i%N),mid(i/N|0),0));
function path(a,x,z){const s=cell(a.x)+cell(a.z)*N,g=cell(x)+cell(z)*N,prev=new Map([[g,-1]]),q=[g];
for(let h=0;h<q.length&&!prev.has(s);h++){const c=q[h];for(const d of[1,-1,N,-N]){const n=c+d;if(n<0||n>=N*N||(Math.abs(d)==1&&(n/N|0)!=(c/N|0))||prev.has(n)||(!walk[n]&&n!=s))continue;prev.set(n,c);q.push(n)}}
const out=[];for(let c=prev.get(s);c>=0;c=prev.get(c))out.push([mid(c%N),mid(c/N|0)]);return out}
// audio
let AC;function snd(f,dur,v=1,type){if(!AC)return;v*=+$('vol').value;if(v<=.001)return;const t=AC.currentTime,g=AC.createGain();g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);g.connect(AC.destination);
if(type){const o=AC.createOscillator();o.type=type;o.frequency.value=f;o.connect(g);o.start();o.stop(t+dur)}else{const b=AC.createBuffer(1,AC.sampleRate*dur|0,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const s=AC.createBufferSource(),l=AC.createBiquadFilter();s.buffer=b;l.frequency.value=f;s.connect(l).connect(g);s.start()}}
// weapons: name,damage,delay,mag,reload,spread,kick,range,pellets,auto,aimFov,length,soundHz
const W=[['Assault rifle',24,.1,30,2,.018,.012,60,1,1,37.5,.7,2200],['SMG',17,.07,35,1.6,.03,.009,30,1,1,37.5,.5,3200],['Shotgun',13,.85,7,2.4,.075,.06,18,8,0,62,.75,900],['Sniper',92,1.3,5,2.8,.05,.08,120,1,0,37.5,1,1400],['Pistol',30,.22,12,1.2,.016,.022,40,1,0,37.5,.28,2600]];
const dark=new T.MeshStandardMaterial({color:0x22252a,metalness:.7,roughness:.4}),tan=new T.MeshStandardMaterial({color:0x8a7a55}),skin=new T.MeshStandardMaterial({color:0x2e3326});
const part=(p,w,h,d,x,y,z,m)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);p.add(o);return o};
const guns=W.map((w,i)=>{const g=new T.Group(),L=w[11];part(g,.08,.11,L*.6,0,0,0,i%2?tan:dark);const b=new T.Mesh(new T.CylinderGeometry(.022,.022,L*.6,10),dark);b.rotation.x=Math.PI/2;b.position.set(0,.015,-L*.55);g.add(b);
part(g,.055,.17,.08,0,-.12,i==4?.05:-.08,dark);part(g,.06,.14,.07,0,-.11,L*.2,dark);part(g,.02,.05,.02,0,.08,-L*.25,dark);if(i<4)part(g,.07,.09,.22,0,-.02,L*.4,tan);
if(i==3){const s=b.clone();s.scale.set(2.2,.5,2.2);s.position.set(0,.11,0);g.add(s)}part(g,.11,.11,.32,.02,-.15,L*.25+.1,skin);g.visible=false;cam.add(g);return g});
const flash=new T.Mesh(new T.IcosahedronGeometry(.06),new T.MeshBasicMaterial({color:0xffc24a}));cam.add(flash);flash.visible=false;
// actors
const spawns=[[-26,-18],[26,18],[-26,26],[26,-26],[0,-26],[0,26],[-27,9],[27,-9],[-9,-15],[9,15]];
const me={name:'You',pos:V()};const actors=[me];
['Viper','Raven','Hawk','Bison','Cobra'].forEach(name=>{const a={name,pos:V()},g=new T.Group(),u=new T.MeshStandardMaterial({color:[0x4b5a32,0x6b5b3e,0x3d4a55,0x55503f,0x39452f][actors.length-1]}),face=new T.MeshStandardMaterial({color:0xb98a66});
a.legs=[-.16,.16].map(x=>{const h=new T.Group();h.position.set(x,.85,0);part(h,.24,.85,.28,0,-.42,0,u);part(h,.26,.18,.36,0,-.77,.04,dark);g.add(h);return h});
part(g,.62,.65,.36,0,1.17,0,u);part(g,.66,.42,.42,0,1.2,0,skin);part(g,.3,.3,.3,0,1.67,0,face);part(g,.38,.17,.38,0,1.85,0,skin);part(g,.16,.16,.5,-.34,1.3,.22,u);part(g,.16,.16,.5,.34,1.3,.22,u);part(g,.09,.13,.85,.12,1.28,.55,dark);
g.traverse(o=>{o.castShadow=true;o.userData.a=a});a.g=g;scene.add(g);actors.push(a)});
let st='menu',t=0,end=0,w=0,ammo,cd=0,rl=0,yaw=0,pitch=0,vy=0,eye=1.7,ads=0,bob=0,kick=0,feed=[],fx=[],keys={},fire=false,aim=false,msg='',msgT=0;
function spawn(a){let best,bd=-1;for(const s of spawns){const d=Math.min(...actors.filter(o=>o!==a&&!o.dead).map(o=>Math.hypot(o.pos.x-s[0],o.pos.z-s[1])),99)+rnd(0,8);if(d>bd){bd=d;best=s}}
a.pos.set(best[0],0,best[1]);a.hp=100;a.dead=0;a.prot=t+2;a.path=[];a.think=0;a.see=0;a.mag=24;a.shot=t+1;if(a.g){a.g.visible=true;a.g.rotation.set(0,0,0)}else{ammo=W.map(x=>x[3]);rl=0;vy=0;yaw=Math.atan2(a.pos.x,a.pos.z);pitch=0}}
function hurt(v,dmg,by,head){if(v.dead||t<v.prot||st!=='play')return;v.hp-=dmg;v.foe=by;if(v===me){$('dmg').style.opacity=comfortMode()&&!reduceMotion()? .45:.9;snd(140,.15,.5,'sawtooth')}
if(v.hp>0)return;v.hp=0;v.dead=t+3;v.deaths++;by.kills++;feed.push([t+5,`${by.name} ${head?'⌖':'▸'} ${v.name}`]);if(by===me){msg='Eliminated '+v.name;msgT=t+1.5;snd(880,.2,.4,'square')}
if(by.kills>=+$('lim').value)finish()}
const ray=new T.Raycaster();
function cast(from,dir,list){ray.set(from,dir);ray.far=150;return ray.intersectObjects(list,true)[0]}
function tracer(a,b,life=.06,color=0xffd27a){const l=new T.Line(new T.BufferGeometry().setFromPoints([a,b]),new T.LineBasicMaterial({color}));scene.add(l);fx.push([t+life,l])}
function spark(p){const s=new T.Mesh(new T.IcosahedronGeometry(.07),flash.material);s.position.copy(p);scene.add(s);fx.push([t+.12,s])}
function shoot(){const g=W[w];if(cd>0||rl>0||me.dead)return;if(!ammo[w])return reload();ammo[w]--;cd=g[2];me.prot=0;snd(g[12],w==3?.5:w==2?.3:.12,.6);kick=comfortMode()? .55:1;flash.visible=$('flashes').checked;flash.position.copy(guns[w].position).add(V(0,.02,-g[11]*.9));
const from=cam.getWorldPosition(V()),list=[...solids,...actors.filter(a=>a.g&&!a.dead).map(a=>a.g)];scene.updateMatrixWorld();
const sp=g[5]*(ads>.8?(w==3?0:.4):1)*(keys.moving?1.5:1)+(w==2?.02:0);
for(let i=0;i<g[8];i++){const dir=V(rnd(-sp,sp),rnd(-sp,sp),-1).normalize().applyQuaternion(cam.quaternion),h=cast(from,dir,list),p=h?h.point:from.clone().addScaledVector(dir,80);
tracer(cam.localToWorld(flash.position.clone()),p);if(!h)continue;const a=h.object.userData.a;if(a){const head=p.y-a.pos.y>1.52;hurt(a,g[1]*(head?2:1)*(h.distance>g[7]?.5:1),me,head);msg=msgT>t?msg:head?'Headshot':'Hit';msgT=Math.max(msgT,t+.25)}else spark(p)}
pitch+=g[6]*(ads>.8?.6:1);yaw+=rnd(-g[6],g[6])*.4}
function reload(){if(rl>0||ammo[w]==W[w][3])return;rl=W[w][4];snd(600,.08,.5);setTimeout(()=>snd(1200,.08,.5),rl*700)}
function swap(i){i=(i+5)%5;if(i===w)return;guns[w].visible=false;w=i;rl=0;cd=.35;kick=0;guns[w].position.y=-.6;snd(900,.06,.3)}
function bot(a,dt){const D=+$('diff').value,eyeP=a.pos.clone().setY(a.pos.y+1.55);
if(t>a.think){a.think=t+rnd(.25,.4);let tg=null,bd=[28,36,45][D];
for(const o of actors){if(o===a||o.dead)continue;const d=o.pos.distanceTo(a.pos),dir=o.pos.clone().setY(o.pos.y+(o===me?eye-.4:1.2)).sub(eyeP),len=dir.length();dir.normalize();
const facing=Math.sin(a.g.rotation.y)*dir.x+Math.cos(a.g.rotation.y)*dir.z;if(d<bd&&(facing>-.2||d<8||a.foe===o)){const h=cast(eyeP,dir,solids);if(!h||h.distance>len){bd=d;tg=o}}}
if(tg!==a.tg){a.see=t+[.9,.55,.3][D]}if(tg)a.last=tg.pos.clone();a.tg=tg;
if(!a.path.length||(tg&&Math.random()<[.1,.25,.4][D])){let x,z;if(a.hp<40||a.mag<1){x=rnd(-28,28);z=rnd(-28,28)}else if(tg){x=tg.pos.x+rnd(-8,8);z=tg.pos.z+rnd(-8,8)}else if(a.last&&Math.random()<.6){x=a.last.x;z=a.last.z;a.last=null}else{x=rnd(-28,28);z=rnd(-28,28)}a.path=path(a.pos,x,z)}}
let moving=false;const p=a.path[0];if(p){const dx=p[0]-a.pos.x,dz=p[1]-a.pos.z,d=Math.hypot(dx,dz);if(d<.3)a.path.shift();else{const s=Math.min(d,[2.6,3.4,4.2][D]*dt),nx=a.pos.x+dx/d*s,nz=a.pos.z+dz/d*s;if(!blocked(nx,nz,a.pos.y)){a.pos.x=nx;a.pos.z=nz;moving=true;a.g.rotation.y=Math.atan2(dx,dz)}else a.path=[]}}
a.pos.y=floor(a.pos.x,a.pos.z,a.pos.y);
const o=a.tg;if(o&&!o.dead){a.g.rotation.y=Math.atan2(o.pos.x-a.pos.x,o.pos.z-a.pos.z);
if(t>a.see&&t>a.shot){if(a.mag<1){a.mag=24;a.shot=t+2}else{a.mag--;a.shot=t+(a.mag%4?.13:[1.1,.8,.5][D]);a.prot=0;
const to=o.pos.clone().setY(o.pos.y+(o===me?eye-.35:1.2)),dir=to.clone().sub(eyeP),len=dir.length(),h=cast(eyeP,dir.normalize(),solids);
if(!h||h.distance>len){const hit=Math.random()<[.22,.38,.55][D]*Math.min(1,14/len);if(!hit)to.add(V(rnd(-1,1),rnd(-.5,.8),rnd(-1,1)));tracer(eyeP.clone().add(V(dir.x,-.2,dir.z)),to);snd(1600,.1,.5/(1+len/8));if(hit)hurt(o,rnd(8,14),a)}}}}
a.g.position.copy(a.pos);a.legs.forEach((l,i)=>l.rotation.x=moving?Math.sin(t*10+i*Math.PI)*.6:0)}
let stepT=0;
function player(dt){let f=(keys.KeyW?1:0)-(keys.KeyS?1:0)-(joy.y),s=(keys.KeyD?1:0)-(keys.KeyA?1:0)+joy.x;const l=Math.max(1,Math.hypot(f,s));f/=l;s/=l;
const crouch=keys.KeyC||keys.ControlLeft,sprint=keys.ShiftLeft&&f>0&&!crouch&&!aim,sp=(crouch?2.2:sprint?7.5:aim?2.8:5)*dt,k=Math.min(1,dt*12);
me.vx=(me.vx||0)+((-Math.sin(yaw)*f+Math.cos(yaw)*s)*sp/dt-(me.vx||0))*k;me.vz=(me.vz||0)+((-Math.cos(yaw)*f-Math.sin(yaw)*s)*sp/dt-(me.vz||0))*k;
const p=me.pos;if(!blocked(p.x+me.vx*dt,p.z,p.y))p.x+=me.vx*dt;if(!blocked(p.x,p.z+me.vz*dt,p.y))p.z+=me.vz*dt;
const gy=floor(p.x,p.z,p.y),on=p.y<=gy+.02;if(on&&keys.Space&&!crouch){vy=6.2;snd(300,.1,.3)}vy-=17*dt;p.y+=vy*dt;if(p.y<=gy){p.y=gy;vy=0}
keys.moving=Math.hypot(me.vx,me.vz)>1;if(keys.moving&&on){bob+=dt*(reduceMotion()?0:(sprint?14:9));if(t>stepT){stepT=t+(sprint?.28:.42);snd(350,.07,.25)}}
eye+=((crouch?1.1:1.7)-eye)*k;cam.position.set(p.x,p.y+eye+(reduceMotion()?0:Math.sin(bob*2)*.025),p.z)}
function update(dt){t+=dt;cd-=dt;if(rl>0&&(rl-=dt)<=0){const n=Math.min(W[w][3]-ammo[w],res[w]);ammo[w]+=n;res[w]-=n}
for(const a of actors){if(a.dead){if(a.g){a.g.rotation.x=Math.max(-1.55,a.g.rotation.x-dt*5);if(t>a.dead-1.8)a.g.visible=false}if(t>a.dead)spawn(a)}else if(a===me)player(dt);else bot(a,dt);if(st!=='play')return}
if(fire&&!me.dead){shoot();if(!W[w][9])fire=false}
ads+=((aim&&!me.dead?1:0)-ads)*Math.min(1,dt*14);cam.fov=75+(W[w][10]-75)*ads+(keys.ShiftLeft&&keys.moving?5:0);cam.updateProjectionMatrix();cam.rotation.set(pitch,yaw,me.dead?.4:0);
kick*=Math.pow(.001,dt*1.5);const g=guns[w],tx=.22*(1-ads),ty=-.2+.08*ads-(rl>0?.22:0)-(me.dead?1:0);g.visible=!(w==3&&ads>.8);
g.position.x+=(tx+Math.sin(bob)*.012*(1-ads)-g.position.x)*.3;g.position.y+=(ty+Math.abs(Math.cos(bob))*.012*(1-ads)-g.position.y)*.25;g.position.z=-.5+kick*.09;g.rotation.set(kick*.12-(rl>0?.6:0),0,rl>0?.5:0);
if(t>=end)finish()}
const rank=()=>[...actors].sort((a,b)=>b.kills-a.kills||a.deaths-b.deaths);
const table=()=>rank().map(a=>`${a.name}  ${a.kills} / ${a.deaths}`).join('\n');
function hud(){const left=Math.max(0,end-t|0);$('top').textContent=`${left/60|0}:${String(left%60).padStart(2,'0')}   Kills ${me.kills}/${$('lim').value}   Deaths ${me.deaths}`;
$('am').textContent=`${W[w][0]}  ${rl>0?'Reloading':ammo[w]+' / '+W[w][3]}`;
$('board').textContent=innerWidth>700?table():'';$('feed').textContent=feed.filter(f=>f[0]>t).slice(-4).map(f=>f[1]).join('\n');
$('mid').textContent=me.dead?'Respawning in '+Math.ceil(me.dead-t):msgT>t?msg:t<me.prot?'Spawn protection':'';
const gap=6+W[w][5]*200+kick*14+(keys.moving?6:0);[...$('x').children].forEach((c,i)=>c.style.transform=`rotate(${i*90}deg) translateY(${-gap}px)`);$('x').hidden=ads>.5;
$('scope').style.display=w!==2&&ads>.8?'block':'none';$('dmg').style.opacity*=.93}
function show(state){st=state;const p=state==='play';$('menu').style.display=p?'none':'flex';$('hud').hidden=state==='menu';$('touch').style.display=p&&touch?'block':'none';
$('resume').hidden=state!=='pause';$('quit').hidden=state==='menu';$('opts').hidden=state==='over';$('play').textContent=state==='menu'?'Play deathmatch':state==='over'?'Play again':'Restart match';
if(!p){fire=aim=false;keys={};joy.x=joy.y=0;$('stick').style.display='none';if(document.pointerLockElement)document.exitPointerLock()}}
function finish(){const top=rank()[0],won=top.kills===me.kills;show('over');$('title').textContent=won?(me.kills===rank()[1].kills?'Draw':'Victory'):'Defeat';
$('info').style.whiteSpace='pre';$('info').textContent=table()+'\n(kills / deaths)';[440,won?660:330,won?880:220].forEach((f,i)=>setTimeout(()=>snd(f,.4,.4,'triangle'),i*200))}
function lock(){if(!touch)try{const p=R.domElement.requestPointerLock();p&&p.catch(()=>{})}catch(e){}}
function start(){AC=AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume();t=0;end=+$('mins').value*60;feed=[];actors.forEach(a=>{a.kills=a.deaths=0;a.dead=1;a.tg=a.foe=a.last=null});actors.forEach(spawn);
guns.forEach(g=>g.visible=false);w=+$('load').value;cd=3;actors.forEach(a=>a.shot=3.5);msg='Fight!';msgT=2;show('play');lock();snd(520,.5,.4,'square')}
$('play').onclick=start;$('resume').onclick=()=>{show('play');lock()};
$('quit').onclick=()=>{$('title').textContent='Warzone: Final Strike';$('info').textContent='Free-for-all deathmatch against five bots.';show('menu')};
$('full').onclick=()=>{try{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{})}catch(e){}};
for(const id of['sens','vol','comfort','brightness','motion','flashes']){try{const v=localStorage.getItem('wz_'+id);if(v)$(id).type==='checkbox'?$(id).checked=v==='true':$(id).value=v}catch(e){}$(id).oninput=()=>{try{const v=$(id).type==='checkbox'?$(id).checked:$(id).value;localStorage.setItem('wz_'+id,String(v))}catch(e){}}}
const comfortMode=()=> $('comfort').value==='low';
const reduceMotion=()=> $('motion').checked;
const displayBrightness=()=>Math.max(.85,Math.min(1.15,+$('brightness').value||1));
const look=(x,y,m)=>{const s=m*$('sens').value*(cam.fov/75);yaw-=x*s;pitch=Math.max(-1.45,Math.min(1.45,pitch-y*s))};
addEventListener('keydown',e=>{if(st!=='play'){if(st==='pause'&&e.code==='KeyP')$('resume').click();return}e.preventDefault();keys[e.code]=true;if(e.code==='KeyR')reload();if(/^Digit[1-5]$/.test(e.code))swap(+e.code[5]-1);if(e.code==='Escape'||e.code==='KeyP')show('pause')});
addEventListener('keyup',e=>keys[e.code]=false);addEventListener('blur',()=>{if(st==='play')show('pause')});
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&st==='play')show('pause')});
R.domElement.addEventListener('mousedown',e=>{if(touch||st!=='play')return;if(!document.pointerLockElement)lock();if(e.button==0)fire=true;if(e.button==2)aim=true});
addEventListener('mouseup',e=>{if(touch)return;if(e.button==0)fire=false;if(e.button==2)aim=false});
addEventListener('mousemove',e=>{if(!touch&&st==='play'&&(document.pointerLockElement||e.buttons))look(e.movementX,e.movementY,.0022)});
addEventListener('wheel',e=>{if(st==='play')swap(w+Math.sign(e.deltaY))});addEventListener('contextmenu',e=>e.preventDefault());
// touch
const joy={x:0,y:0},ptr={};
function down(e,kind){e.preventDefault();ptr[e.pointerId]={kind,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY};try{e.target.setPointerCapture(e.pointerId)}catch(_){}}
R.domElement.addEventListener('pointerdown',e=>{if(!touch||st!=='play')return;const move=e.clientX<innerWidth*.45;down(e,move?'move':'look');if(move)Object.assign($('stick').style,{display:'block',left:e.clientX-45+'px',top:e.clientY-45+'px'})});
addEventListener('pointermove',e=>{const p=ptr[e.pointerId];if(!p)return;if(p.kind==='move'){joy.x=Math.max(-1,Math.min(1,(e.clientX-p.sx)/45));joy.y=Math.max(-1,Math.min(1,(e.clientY-p.sy)/45))}else if(p.kind==='look'||p.kind==='Fire')look(e.clientX-p.x,e.clientY-p.y,.005);p.x=e.clientX;p.y=e.clientY});
function up(e){const p=ptr[e.pointerId];if(!p)return;delete ptr[e.pointerId];if(p.kind==='move'){joy.x=joy.y=0;$('stick').style.display='none'}if(p.kind==='Fire')fire=false;if(p.kind==='Jump')keys.Space=false}
addEventListener('pointerup',up);addEventListener('pointercancel',up);
[['Fire',24,70],['Aim',96,110],['Jump',24,142],['Load',96,40],['Duck',168,40],['Run',168,110],['Gun',96,180],['II',24,214]].forEach(([n,r,b])=>{const e=document.createElement('button');e.textContent=n;e.style.right=`calc(${r}px + env(safe-area-inset-right,0px))`;e.style.bottom=b+'px';$('touch').append(e);
e.addEventListener('pointerdown',ev=>{down(ev,n);if(n==='Fire')fire=true;if(n==='Aim')aim=!aim;if(n==='Jump')keys.Space=true;if(n==='Load')reload();if(n==='Duck')keys.KeyC=!keys.KeyC;if(n==='Run')keys.ShiftLeft=!keys.ShiftLeft;if(n==='Gun')swap(w+1);if(n==='II')show('pause')})});
if(touch){$('am').style.cssText='right:50%;transform:translateX(50%);font-size:16px';$('hp').style.cssText='left:50%;transform:translateX(-50%);bottom:40px;font-size:22px'}
actors.forEach(a=>{a.kills=a.deaths=0});actors.forEach(spawn);
let last=performance.now();
R.setAnimationLoop(now=>{const dt=Math.min(.05,(now-last)/1000);last=now;
if(st==='play'){update(dt);if(st==='play')hud();flash.visible=flash.visible&&kick>.5;fx=fx.filter(([d,o])=>{if(t<d)return true;scene.remove(o);o.geometry.dispose();if(o.isLine)o.material.dispose();return false})}
else if(st==='menu'){const a=now*.00008;cam.position.set(Math.sin(a)*26,13,Math.cos(a)*26);cam.lookAt(0,1,0);guns.forEach(g=>g.visible=false);actors.slice(1).forEach(b=>b.g.position.copy(b.pos))}
tick(dt,now);R.render(scene,cam)});

// ===== upgrade: operators, ammo, economy, missions, atmosphere =====
const CAP=[180,210,42,30,72],START=[90,105,21,15,36],KEY='wz_save_v1';
const fresh=()=>({v:1,coins:0,xp:0,owned:[0],skin:0,claimed:[],s:{kills:0,crates:0,survive:0,sniper:0,wins:0,matches:0,deaths:0}});
let save=fresh();try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&d.v===1&&Array.isArray(d.owned))save={...save,...d,s:{...save.s,...d.s}}}catch(e){}
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(save))}catch(e){}};
const level=()=>1+(save.xp/500|0);
const OPS=[['Shadow Assassin','Hooded ninja suit with a blade on the back.',0],['Night Hunter','Helmet, night-vision goggles, grey plates.',300],['Ghost Operator','Gas mask and radio antenna.',600],['Phantom','Full visor helmet and heavy shoulders. Claim 3 missions.',0,()=>save.claimed.length>=3],['Elite Commander','Metal pauldrons and cape. Reach level 5.',0,()=>level()>=5]];
const std=(c,m=.1,r=.8,e=0)=>new T.MeshStandardMaterial({color:c,metalness:m,roughness:r,emissive:e});
const cloth=std(0x0c0d10),armor=std(0x1b1d22,.5,.45),grey=std(0x4a4f57,.6,.4),metal=std(0x8d9096,.9,.3),flesh=std(0x9a6e52),glow=std(0x300000,0,1,0xcc1111);
function mesh(p,geo,m,x=0,y=0,z=0){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;p.add(o);return o}
const ball=(p,r,m,x,y,z)=>mesh(p,new T.SphereGeometry(r,14,10),m,x,y,z);
function limb(p,a,b,r,m){const A=V(...a),d=V(...b).sub(A),o=mesh(p,new T.CapsuleGeometry(r,d.length(),4,8),m);o.position.copy(A).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o}
function soldier(id){const g=new T.Group(),plate=id==1?grey:id==4?metal:armor;
g.legs=[-.14,.14].map(x=>{const h=new T.Group();h.position.set(x,.92,0);limb(h,[0,0,0],[0,-.42,.03],.11,cloth);limb(h,[0,-.42,.03],[0,-.82,0],.085,cloth);ball(h,.09,plate,0,-.43,.09);part(h,.17,.14,.3,0,-.85,.06,armor);g.add(h);return h});
const torso=mesh(g,new T.CylinderGeometry(.27,.19,.6,12),cloth,0,1.24,0);torso.scale.z=.65;
part(g,.4,.3,.1,0,1.34,.15,plate);part(g,.3,.16,.08,0,1.12,.13,armor);part(g,.46,.09,.3,0,.95,0,armor);for(const x of[-.16,0,.16])part(g,.11,.13,.08,x,.95,.18,cloth);
for(const s of[-1,1]){const hand=s<0?[-.06,1.17,.34]:[.08,1.2,.58],elbow=[s*.38,1.17,.12];limb(g,[s*.29,1.46,0],elbow,.085,cloth);limb(g,elbow,hand,.07,cloth);ball(g,.075,armor,...hand);ball(g,.085,plate,...elbow);const sh=ball(g,id>2?.17:.12,plate,s*.31,1.48,0);sh.scale.y=.75}
ball(g,.15,cloth,0,1.7,0);part(g,.19,.05,.05,0,1.72,.13,flesh);
if(id==0){const hood=mesh(g,new T.SphereGeometry(.2,14,10,Math.PI*.8,Math.PI*1.4),cloth,0,1.72,0);hood.material.side=2;mesh(g,new T.TorusGeometry(.13,.06,8,14),cloth,0,1.55,0).rotation.x=1.57;limb(g,[-.3,1.0,-.24],[.3,1.75,-.24],.025,metal)}
if(id==1||id==2||id==4){const hm=mesh(g,new T.SphereGeometry(.185,14,8,0,6.29,0,1.5),armor,0,1.73,0)}
if(id==1){for(const x of[-.06,.06])mesh(g,new T.CylinderGeometry(.04,.04,.09),grey,x,1.83,.17).rotation.x=1.57}
if(id==2){for(const x of[-.065,.065])ball(g,.048,armor,x,1.72,.14);mesh(g,new T.CylinderGeometry(.07,.07,.08),grey,0,1.62,.17).rotation.x=1.57;limb(g,[.2,1.4,-.2],[.2,2,-.2],.012,armor)}
if(id==3){ball(g,.19,armor,0,1.72,0);part(g,.26,.045,.04,0,1.73,.18,glow);part(g,.36,.42,.18,0,1.3,-.25,armor)}
if(id==4){part(g,.04,.08,.26,0,1.93,0,metal);const c=part(g,.52,.9,.03,0,1.05,-.22,std(0x18090b));c.rotation.x=.12}
const gun=part(g,.07,.11,.6,.04,1.22,.46,armor);gun.name='gun';part(gun,.04,.04,.35,0,.02,.45,grey);part(gun,.05,.2,.08,0,-.13,.05,armor);return g}
// bots wear the new models
actors.slice(1).forEach((a,i)=>{scene.remove(a.g);const g=soldier(i);g.traverse(o=>o.userData.a=a);a.g=g;a.legs=g.legs;scene.add(g)});
let preview;const PX=0,PZ=-14;
const rim=new T.PointLight(0x9fc4ff,1.2,9);rim.position.set(PX-2,2.6,PZ+1);scene.add(rim);
function dressPreview(id=save.skin){if(preview)scene.remove(preview);preview=soldier(id);preview.position.set(PX,0,PZ);preview.getObjectByName('gun').removeFromParent();
const gun=guns[+$('load').value].clone();gun.children.filter(c=>c.userData.g||c.material===cloth||c.material===skin).forEach(c=>gun.remove(c));gun.visible=true;gun.position.set(.04,1.24,.42);gun.rotation.set(0,Math.PI,0);preview.add(gun);scene.add(preview)}
function dressArms(){guns.forEach(g=>{const arm=g.children.filter(c=>!c.userData.g).pop();arm.material=cloth;g.children.filter(c=>c.userData.g).forEach(c=>g.remove(c));
const p=part(g,.125,.04,.16,arm.position.x,arm.position.y+.065,arm.position.z,[armor,grey,armor,armor,metal][save.skin]);p.userData.g=1})}
// crates
const AC_=[0x4f6b3a,0x3a5f6b,0x7a4a2a,0x54406b,0x6b6b3a];
const crates=[[-4,-13,0],[4,13,1],[-18,-14,2],[18,14,3],[-15,22,4],[15,-22,0],[-26,12,-1],[26,-12,-1]].map(([x,z,k])=>{const g=new T.Group(),c=k<0?0xb8892e:AC_[k];part(g,.7,.38,.45,0,0,0,std(c,.4,.5));part(g,.74,.06,.49,0,.21,0,armor);part(g,.3,.08,.47,0,0,0,std(0,0,1,c));g.position.set(x,.5,z);scene.add(g);return{g,k,back:0}});
let res=[...START],near=null,pickBtn;
const amount=k=>Math.min(W[k][3],CAP[k]-res[k]);
function pickup(){if(st!=='play'||!near||me.dead)return;const ks=near.k<0?[0,1,2,3,4]:[near.k],got=ks.reduce((n,k)=>{const a=amount(k);res[k]+=a;return n+a},0);
if(!got){msg='Ammo full';msgT=t+1;return}near.back=t+20;near.g.visible=false;near=null;save.s.crates++;store();msg='+'+got+' ammo';msgT=t+1.5;snd(700,.15,.5,'triangle')}
addEventListener('keydown',e=>{if(e.code==='KeyE')pickup()});
// HUD
const el=(tag,p,css,text='')=>{const e=document.createElement(tag);e.style.cssText=css;e.textContent=text;p.append(e);return e};
$('hp').textContent='';const hpT=el('div',$('hp'),'font-size:16px'),hpBar=el('div',el('div',$('hp'),'width:min(220px,34vw);height:12px;background:#0009'),'height:100%;transition:width .25s');
const prompt_=el('div',$('hud'),'position:absolute;left:50%;top:62%;transform:translateX(-50%);white-space:pre;text-align:center;text-shadow:0 1px 3px #000');
const arrow=el('div',$('hud'),'position:absolute;left:50%;top:50%;width:60px;height:10px;margin:-5px -30px;background:#d9483b;border-radius:50%;opacity:0');
if(touch){pickBtn=el('button',$('touch'),'right:184px;bottom:185px;display:none','Take');pickBtn.onpointerdown=e=>{e.preventDefault();pickup()}}
const _hud=hud;hud=()=>{_hud();const h=Math.ceil(me.hp);hpBar.style.width=h+'%';hpBar.style.background=`hsl(${h*1.2},75%,48%)`;
if(h<40&&!me.dead)$('dmg').style.opacity=Math.max(+$('dmg').style.opacity,comfortMode()?.18:.3);
const low=ammo[w]<=W[w][3]*.25;$('am').style.whiteSpace='pre';$('am').style.textAlign='right';$('am').style.color=low?'#ff6b55':'';
$('am').textContent=`${W[w][0]} (${W[w][9]?'auto':'single'})\n${ammo[w]} | ${res[w]}   mag ${W[w][3]}\n${rl>0?'Reloading '+'■'.repeat(8-Math.ceil(rl/W[w][4]*8)):!ammo[w]?(res[w]?'RELOAD':'NO AMMO'):low?'LOW AMMO':''}`;
prompt_.textContent=near?(near.k<0?'Universal supply: one magazine per weapon':`+${amount(near.k)} ${W[near.k][0]} ammo`)+(touch?'':'\nPress E to pick up'):'';if(pickBtn)pickBtn.style.display=near?'block':'none';arrow.style.opacity*=.95};
// wrap existing systems
const _spawn=spawn;spawn=a=>{_spawn(a);if(a===me)res=[...START]};
const _reload=reload;reload=()=>{if(res[w]>0)_reload()};
const _hurt=hurt;hurt=(v,d,by,head)=>{const alive=!v.dead,hp=v.hp;_hurt(v,d,by,head);if(v===me&&v.hp<hp){const rel=Math.atan2(by.pos.x-me.pos.x,by.pos.z-me.pos.z)-yaw-Math.PI;arrow.style.transform=`rotate(${-rel}rad) translateY(-90px)`;arrow.style.opacity=1}
if(alive&&v.dead){if(by===me){save.s.kills++;if(w===3)save.s.sniper++}if(v===me)save.s.deaths++;store()}};
const _finish=finish;finish=()=>{if(st!=='play')return;const won=rank()[0].kills===me.kills&&me.kills>rank()[1].kills,coins=50+me.kills*10+(won?100:0),xp=50+me.kills*20,was=level();
save.coins+=coins;save.xp+=xp;save.s.matches++;if(won)save.s.wins++;if(!me.dead&&me.hp>=50)save.s.survive++;store();_finish();$('info').textContent+=`\n+${coins} coins   +${xp} XP${level()>was?'\nLevel up: '+level():''}`;wallet()};
// menu panels
const MIS=[['First strike','kills',5,100],['Ammo master','crates',3,75],['Survivor (finish with 50+ health)','survive',1,100],['Sharpshooter','sniper',5,150],['War machine','kills',15,200],['Victory hunter','wins',3,250]];
const bar=el('div',$('menu'),'margin-bottom:8px;color:#e6a23c');$('menu').prepend(bar);
const nav=el('div',$('menu'),''),panel=el('div',$('menu'),'width:min(440px,100%)');$('play').parentNode.after(nav,panel);
const wallet=()=>bar.textContent=`Level ${level()}  (${save.xp%500}/500 XP)    ${save.coins} coins`;
const row=(text,label,fn,off)=>{const r=el('div',panel,'display:flex;justify-content:space-between;align-items:center;border-top:1px solid #55604a;gap:8px;padding-bottom:8px');el('span',r,'white-space:pre-line',text);const b=el('button',r,off?'opacity:.45':'',label);b.disabled=!!off;b.onclick=fn};
function operators(){panel.textContent='';OPS.forEach(([n,d,cost,req],i)=>{const own=save.owned.includes(i),locked=!own&&(req?!req():save.coins<cost);
row(`${n}\n${d}`,save.skin===i?'Equipped':own?'Equip':req?(locked?'Locked':'Unlock'):'Buy '+cost,()=>{if(!own){if(!req)save.coins-=cost;save.owned.push(i)}save.skin=i;store();wallet();dressPreview();dressArms();operators()},save.skin===i||locked);
const b=panel.lastChild.firstChild;b.style.cursor='pointer';b.onclick=()=>dressPreview(i)})}
function missions(){panel.textContent='';MIS.forEach(([n,k,goal,pay],i)=>{const have=Math.min(goal,save.s[k]),done=save.claimed.includes(i);row(`${n}: ${have}/${goal}\n${pay} coins`,done?'Claimed':'Claim',()=>{if(save.claimed.includes(i))return;save.claimed.push(i);save.coins+=pay;store();wallet();snd(900,.3,.4,'triangle');missions()},done||have<goal)})}
function stats(){panel.textContent='';const s=save.s;el('div',panel,'white-space:pre',`Matches ${s.matches}\nWins ${s.wins}\nEliminations ${s.kills}\nDeaths ${s.deaths}\nCrates ${s.crates}`);let sure=false;row('Erase all progress','Reset',e=>{if(!sure){sure=true;e.target.textContent='Confirm reset';return}save=fresh();store();wallet();dressPreview();dressArms();stats()})}
[['Operators',operators],['Missions',missions],['Career',stats]].forEach(([n,fn])=>el('button',nav,'',n).onclick=()=>{dressPreview();fn()});
$('load').onchange=()=>dressPreview();
const _show=show;show=s=>{_show(s);panel.textContent='';nav.hidden=s==='pause';preview.visible=s!=='play'&&s!=='pause';rim.visible=preview.visible;if(s==='menu')actors.slice(1).forEach(a=>a.g.visible=false);wallet()};
// atmosphere
scene.background.set(0x2b3038);scene.fog.color.set(0x2b3038);sun.color.set(0xffb070);
const puff=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(1,'#fff0');g.fillStyle=r;g.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
const parts=[];for(const [x,y,z] of[[-14,2.9,-10],[23,3,-3],[0,3,20]]){const l=new T.PointLight(0xff6a20,1.5,12);l.position.set(x,y+.8,z);scene.add(l);
for(let i=0;i<14;i++){const fire=i<5,s=new T.Sprite(new T.SpriteMaterial({map:puff,color:fire?0xff7a1a:0x15161a,transparent:true,depthWrite:false,blending:fire?2:1}));scene.add(s);parts.push({s,x,y,z,fire,p:Math.random(),l})}}
let boom=0;
function tick(dt,now){for(const q of parts){q.p=(q.p+dt*(q.fire?(reduceMotion()?.45:1.4):.16))%1;const h=q.fire?.9:6,z=q.fire?1-q.p*.6:.8+q.p*3;q.s.position.set(q.x+Math.sin(q.p*5+q.x)*.3+(q.fire?0:q.p*1.5),q.y+q.p*h,q.z);q.s.scale.set(z,z,1);q.s.material.opacity=(1-q.p)*(q.fire?(comfortMode()?.45:.9):(comfortMode()?.35:.55));q.l.intensity=comfortMode()?1.15:(1.3+Math.random()*.5)}
if(st==='play'){if(t>boom){boom=t+rnd(6,14);if(!comfortMode())snd(120,1.4,.25)}near=null;for(const c of crates){if(c.back&&t>c.back){c.back=0;c.g.visible=true}c.g.rotation.y+=dt;c.g.position.y=.5+Math.sin(t*3)*.07;if(!c.back&&Math.hypot(c.g.position.x-me.pos.x,c.g.position.z-me.pos.z)<1.8&&me.pos.y<1)near=c}}
else if(st!=='pause'){guns.forEach(g=>g.visible=false);flash.visible=false;const a=now*.001,wide=innerWidth>760;preview.rotation.y=Math.sin(a*.4)*.5;preview.scale.y=1+Math.sin(a*2)*.006;cam.fov=55;cam.updateProjectionMatrix();cam.position.set(PX+Math.sin(a*.2)*.5,1.5,PZ+3.5);cam.lookAt(PX-(wide?1:0),1.05,PZ)}}
dressArms();dressPreview();if(touch)$('hp').style.bottom='92px';show('menu');

// ===== HP line at bottom centre =====
$('hp').style.cssText='left:50%;transform:translateX(-50%);bottom:14px;display:flex;align-items:center;gap:10px;white-space:nowrap';
hpT.style.display='none';hpBar.parentNode.style.cssText='width:min(340px,44vw);height:10px;background:#0009;border:1px solid #fff5';
if(touch)$('am').style.bottom='46px';
// ===== main menu war scene =====
const war=new T.Group();scene.add(war);
const sprite=(color,add)=>{const s=new T.Sprite(new T.SpriteMaterial({map:puff,color,transparent:true,depthWrite:false,blending:add?2:1}));war.add(s);return s};
const squad=[[-2.6,-16.5,.3,0],[.9,-17,0,1],[3.4,-15.8,-.5,2],[-4,-18,1.57,3],[2,-18.3,-1.57,4]].map(([x,z,r,id],i)=>{const g=soldier(id);g.position.set(x,0,z);g.rotation.y=r;war.add(g);
const run=i>2,f=run?null:sprite(0xffd27a,1);if(i==2){g.position.y=-.35;g.legs[0].rotation.x=-1.2;g.legs[1].rotation.x=.5}return{g,f,run,x,r}});
for(const [x,y,z,w_,h_,tilt] of[[-6,1.6,-19,2,3.2,.08],[5.6,1.2,-18,1.6,2.4,-.12],[6.8,.5,-15,2.6,1,.2],[-5,.3,-15.5,1.8,.6,-.15]]){const m=part(war,w_,h_,.7,x,y,z,std(0x201c19));m.rotation.z=tilt}
const booms=[[-5,2.5,-22],[4,3.5,-23],[7,1.2,-17]].map(([x,y,z],i)=>{const l=new T.PointLight(0xff7a22,0,18);l.position.set(x,y,z+1.5);war.add(l);
return{x,y,z,l,p:i/3,bits:[...Array(16)].map((_,k)=>({s:sprite(k<10?[0xffd060,0xff6a10][k%2]:0x14100e,k<10),dx:rnd(-1,1),dy:rnd(-.3,1.2),smoke:k>=10}))}});
const N_=250,pos=new Float32Array(N_*3);for(let i=0;i<N_;i++)pos.set([rnd(-8,8),rnd(0,6),rnd(-22,-11)],i*3);
const eg=new T.BufferGeometry();eg.setAttribute('position',new T.BufferAttribute(pos,3));war.add(new T.Points(eg,new T.PointsMaterial({color:0xffa040,size:.05,blending:2,depthWrite:false})));
const shots=[...Array(7)].map(()=>{const m=mesh(war,new T.BoxGeometry(.7,.015,.015),new T.MeshBasicMaterial({color:0xffc860}));return{m,y:rnd(1,4),z:rnd(-22,-16),v:rnd(14,26)*(Math.random()<.5?-1:1),x:rnd(-10,10)}});
const sky=on=>{war.visible=on;const c=on?(comfortMode()?0x3d4249:0x5c2c17):0x2b3038;scene.background.set(c);scene.fog.color.set(c)};
const _show2=show;show=s=>{_show2(s);sky(s==='menu'||s==='over')};
const _tick=tick;tick=(dt,now)=>{_tick(dt,now);if(!war.visible)return;const a=now*.001;
for(const b of booms){const was=b.p;b.p=(b.p+dt*(reduceMotion()?.22:.45))%1;if(b.p<was&&$('flashes').checked)snd(90,1,.3);const q=b.p,grow=1-Math.pow(1-q,3);b.l.intensity=comfortMode()?Math.max(0,1-q*2.5)*1.5:Math.max(0,1-q*2.5)*5;
for(const k of b.bits){k.s.position.set(b.x+k.dx*grow*2,b.y+k.dy*grow*2+(k.smoke?q*2:0),b.z);const z=k.smoke?1+q*3.5:.4+grow*1.8;k.s.scale.set(z,z,1);k.s.material.opacity=k.smoke?Math.min(q*3,1)*(1-q)*.8:Math.max(0,1-q*1.8)}}
for(let i=0;i<N_;i++){pos[i*3+1]+=dt*(.3+i%5*.12);pos[i*3]+=Math.sin(a+i)*dt*.2;if(pos[i*3+1]>6)pos[i*3+1]=0}eg.attributes.position.needsUpdate=true;
for(const s of shots){s.x+=s.v*dt;if(Math.abs(s.x)>12)s.x=-Math.sign(s.v)*12;s.m.position.set(s.x,s.y,s.z)}
squad.forEach((u,i)=>{if(u.run){const d=Math.sign(u.r);u.g.position.x+=d*dt*2.2;if(Math.abs(u.g.position.x)>8)u.g.position.x=-d*8;u.g.legs.forEach((l,j)=>l.rotation.x=Math.sin(a*10+j*Math.PI)*.7);u.g.position.y=Math.abs(Math.sin(a*10))*.05}
else{const on=Math.sin(a*3+i*2)>.3&&(now/70|0)%2;u.f.visible=!!on;const m=u.g.localToWorld(V(.04,1.22,1.05));u.f.position.copy(m);u.f.scale.set(.35,.35,1)}})};
sky(true);

// ===== procedural modelling: seeded props and ruins =====
const GEO={box:new T.BoxGeometry(1,1,1),bag:new T.CapsuleGeometry(.5,1,3,8),cyl:new T.CylinderGeometry(.5,.5,1,14),rock:new T.IcosahedronGeometry(.5,0)};
const PM={bag:std(0x8c7c56,0,1),concrete:std(0x6f6b62,0,.95),dark:std(0x141516,.4,.7),rust:std(0x6e3b22,.6,.6),olive:std(0x454f32,.4,.6),lit:std(0x2a1a08,0,1,0x7a4a12),wood:std(0x4a3320,0,1),plank:std(0x9b7a4c,0,.9)};
const wallBoxes=boxes.slice(),baseBoxes=boxes.length,baseSolids=solids.length;
solids.forEach(o=>{if(o.material===M.sand)o.visible=false});
let decor;
function generate(seed){let s=seed>>>0;const r=(a=0,b=1)=>{s=(s*1664525+1013904223)>>>0;return a+s/4294967296*(b-a)};
if(decor){scene.remove(decor);decor.children.forEach(m=>m.dispose())}decor=new T.Group();scene.add(decor);boxes.length=baseBoxes;solids.length=baseSolids;
const batch=new Map(),o=new T.Object3D();
const put=(geo,m,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0)=>{o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(rx,ry,rz);o.updateMatrix();const k=geo+'|'+m;(batch.get(k)||batch.set(k,[]).get(k)).push(o.matrix.clone())};
// sandbag walls, container ribs and crate frames
for(const b of wallBoxes){const m=solids[boxes.indexOf(b)+1].material,alongX=b.w>=b.d,len=alongX?b.w:b.d;
if(m===M.sand){for(let row=0;row<3;row++)for(let u=-len/2+.35+(row%2)*.15;u<len/2-.2;u+=.65)for(const v of[-.22,.22])put('bag','bag',b.x+(alongX?u:v),.18+row*.36,b.z+(alongX?v:u),.4,.34,.4,alongX?0:Math.PI/2,0,alongX?Math.PI/2+r(-.08,.08):r(-.08,.08))}
else if(m===M.red||m===M.blue||m===M.green){for(let u=-len/2+.3;u<len/2;u+=.6)for(const v of[-1,1])put('box','dark',b.x+(alongX?u:v*b.w/2),b.h/2,b.z+(alongX?v*b.d/2:u),.07,b.h-.2,.07)}
else if(m===M.wood){for(const sx of[-1,1])for(const sz of[-1,1])put('box','plank',b.x+sx*b.w/2,b.h/2,b.z+sz*b.d/2,.12,b.h,.12);for(const y of[.06,b.h])for(const v of[-1,1]){put('box','plank',b.x,y,b.z+v*b.d/2,b.w,.12,.06);put('box','plank',b.x+v*b.w/2,y,b.z,.06,.12,b.d)}}}
// free spot that keeps spawns, crates, cover and the menu stage clear
const spot=m=>{for(let i=0;i<60;i++){const x=r(-27,27),z=r(-27,27);if(Math.abs(x)<9&&z>-24&&z<-8)continue;
if(boxes.some(b=>over(b,x,z,m))||spawns.some(p=>Math.hypot(x-p[0],z-p[1])<m+1.5)||crates.some(c=>Math.hypot(x-c.g.position.x,z-c.g.position.z)<m+1))continue;return[x,z]}};
const collide=(x,z,w,h,d)=>{boxes.push({x,z,w,h,d});const c=new T.Mesh(GEO.box,PM.dark);c.position.set(x,h/2,z);c.scale.set(w,h,d);c.visible=false;c.updateMatrixWorld();solids.push(c)};
// wrecked vehicles
for(let i=0;i<3;i++){const p=spot(3);if(!p)continue;const[x,z]=p,m=r()<.5?'rust':'olive';collide(x,z,3.6,1.5,1.8);
put('box',m,x,.75,z,3.5,.6,1.7);put('box',m,x-.4,1.3,z,1.7,.55,1.6,0,0,r(-.08,.08));put('box','dark',x-.4,1.33,z,1.72,.3,1.4);for(const dx of[-1.2,1.2])for(const dz of[-.85,.85])put('cyl','dark',x+dx,.4,z+dz,.8,.3,.8,Math.PI/2)}
// barrel clusters
for(let i=0;i<7;i++){const p=spot(2.2);if(!p)continue;const[x,z]=p,m=['rust','olive','dark'][r(0,3)|0];collide(x,z,1.3,1.1,1.3);
for(const[dx,dz]of[[-.32,-.25],[.33,-.18],[0,.34]]){put('cyl',m,x+dx,.55,z+dz,.62,1.1,.62);for(const y of[.25,.85])put('cyl','dark',x+dx,y,z+dz,.66,.05,.66)}}
// rubble piles
for(let i=0;i<40;i++){const p=spot(.6);if(!p)continue;for(let k=0;k<12;k++){const q=r(.08,.35);put(r()<.7?'rock':'box','concrete',p[0]+r(-.8,.8),q*.25,p[1]+r(-.8,.8),q,q*.55,q,r(0,3),r(0,3),r(0,3))}}
// ruined buildings beyond the walls: storeys, windows, broken tops
for(let side=0;side<4;side++)for(let u=-30;u<30;){const w=r(6,11),floors=r(2,6)|0,cx=u+w/2,rot=side*Math.PI/2,c=Math.cos(rot),n=Math.sin(rot),at=(a,out,y,geo,m,sx,sy,sz,rz)=>put(geo,m,a*c+out*n,y,-a*n+out*c,sx,sy,sz,0,rot,rz);
at(cx,37,floors*1.5,'box','concrete',w-.6,floors*3,5);
for(let f=0;f<floors;f++){at(cx,34.4,f*3+3,'box','trim',w-.6,.18,.25);for(let a=u+1.4;a<u+w-1.2;a+=2)facade(at,a,34.5,f*3+1.7,f===0)}
for(let a=u+.8;a<u+w-.8;a+=1.2)at(a,37,floors*3+r(0,.8),'box','concrete',1.1,r(.2,2),r(1,5),r(-.25,.25));u+=w}
// modular facade kit: window, shutters, balcony, shell hole, roller door
function facade(at,a,face,y,ground){PM.trim||(PM.trim=std(0xb3aa94,0,.9));PM.shutter||(PM.shutter=std(0x3f5a4e,.2,.7));
const p=(da,dy,d,sx,sy,sz,m,rz)=>at(a+da,face-d,y+dy,'box',m,sx,sy,sz,rz),kind=r()*(ground?4:5)|0;
const frame=h=>{p(0,h/2,.06,1.25,.14,.14,'trim');p(0,-h/2,.1,1.4,.14,.22,'trim');for(const s of[-.57,.57])p(s,0,.05,.12,h,.12,'trim')};
if(kind===0){frame(1.4);p(0,0,.02,1.05,1.3,.04,r()<.15?'lit':'dark');p(0,0,.05,.06,1.3,.04,'trim');p(0,.1,.05,1.05,.06,.04,'trim')}
else if(kind===1){frame(1.4);p(0,0,.02,1.05,1.3,.04,'dark');for(const s of[-.27,.27]){const tilt=r()<.2?r(-.25,.25):0;p(s,0,.08,.5,1.3,.06,'shutter',tilt);for(let k=-.5;k<=.5;k+=.25)p(s,k,.12,.46,.05,.03,'dark',tilt)}}
else if(kind===2){p(0,0,.02,1.1,1.8,.04,'dark');for(let k=0;k<9;k++){const q=r(.15,.5);p(r(-.65,.65),r(-.9,.9),.06,q,q,.1,k%3?'concrete':'dark',r(0,3))}}
else if(kind===3){if(ground){p(0,-.2,.03,1.5,2.5,.06,'rust');for(let k=-1.35;k<1;k+=.2)p(0,k,.08,1.5,.04,.04,'dark');p(0,1.15,.1,1.7,.22,.2,'trim')}else{frame(1.4);p(0,0,.02,1.05,1.3,.04,'dark')}}
else{p(0,-.1,.02,1,1.9,.04,'dark');p(0,.9,.06,1.2,.14,.14,'trim');p(0,-1.05,.4,1.7,.14,.8,'concrete');p(0,-.35,.76,1.7,.06,.06,'dark');for(let k=-.8;k<=.81;k+=.2)p(k,-.68,.76,.04,.66,.04,'dark')}}
// facades on the inside of the arena walls
for(let side=0;side<4;side++){const rot=side*Math.PI/2,c=Math.cos(rot),n=Math.sin(rot),at=(a,out,y,geo,m,sx,sy,sz,rz)=>put(geo,m,a*c+out*n,y,-a*n+out*c,sx,sy,sz,0,rot,rz);
for(let a=-27;a<=27;a+=3.6){facade(at,a,30,1.6,true);at(a+1.8,29.94,2,'box','trim',.35,4,.12)}at(0,29.9,3.9,'box','trim',60,.22,.2)}
// dead trees
const branch=(a,d,len,th,depth)=>{const b=a.clone().addScaledVector(d,len);o.position.copy(a).lerp(b,.5);o.quaternion.setFromUnitVectors(V(0,1,0),d);o.scale.set(th,len,th);o.updateMatrix();(batch.get('cyl|wood')||batch.set('cyl|wood',[]).get('cyl|wood')).push(o.matrix.clone());
if(depth)for(let i=0;i<2;i++)branch(b,d.clone().add(V(r(-.9,.9),r(-.1,.6),r(-.9,.9))).normalize(),len*.72,th*.62,depth-1)};
for(let i=0;i<8;i++){const p=spot(1.6);if(!p)continue;collide(p[0],p[1],.45,3,.45);branch(V(p[0],0,p[1]),V(0,1,0),1.8,.34,3)}
for(const[k,list]of batch){const[g,m]=k.split('|'),mesh_=new T.InstancedMesh(GEO[g],PM[m],list.length);list.forEach((mx,i)=>mesh_.setMatrixAt(i,mx));mesh_.castShadow=mesh_.receiveShadow=true;mesh_.frustumCulled=false;decor.add(mesh_)}
walk.forEach((_,i)=>walk[i]=!blocked(mid(i%N),mid(i/N|0),0))}
generate(1);
const _start=$('play').onclick;$('play').onclick=()=>{generate(Math.random()*4294967296);_start()};

// ===== PBR: generated normal and roughness maps, reflections, filmic tone mapping =====
function surface(kind,S=256){const grid=[...Array(64*64)].map(Math.random),g=(x,y,f)=>grid[(y%f)*64+(x%f)],sm=v=>v*v*(3-2*v);
const noise=(u,v,f)=>{const x=u*f,y=v*f,i=x|0,j=y|0,a=sm(x-i),b=sm(y-j),top=g(i,j,f)+(g(i+1,j,f)-g(i,j,f))*a,low=g(i,j+1,f)+(g(i+1,j+1,f)-g(i,j+1,f))*a;return top+(low-top)*b};
const H=new Float32Array(S*S);for(let y=0;y<S;y++)for(let x=0;x<S;x++){const u=x/S,v=y/S,n=noise(u,v,8)*.6+noise(u,v,32)*.3+noise(u,v,64)*.1;
H[y*S+x]=kind==='concrete'?n*2-(noise(u,v,48)>.78?.5:0):kind==='ribbed'?Math.sin(u*Math.PI*18)*1.6+n*.3:kind==='wood'?Math.sin((u*14+noise(u,v,8)*1.5)*6.283)*.35+n*.4:kind==='fabric'?(Math.sin(x*1.57)+Math.sin(y*1.57))*.25+n*.6:n*.5+(noise(u,v*.1,64)>.8?.25:0)}
const make=fn=>{const c=document.createElement('canvas');c.width=c.height=S;const ctx=c.getContext('2d'),img=ctx.createImageData(S,S);for(let y=0;y<S;y++)for(let x=0;x<S;x++){const i=y*S+x;img.data.set(fn(x,y,i),i*4)}ctx.putImageData(img,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=touch?2:8;return t};
const at=(x,y)=>H[(y+S)%S*S+(x+S)%S];
return{normal:make((x,y)=>{const nx=(at(x-1,y)-at(x+1,y))*2,ny=(at(x,y+1)-at(x,y-1))*2,l=Math.hypot(nx,ny,1);return[128+nx/l*127,128+ny/l*127,128+127/l,255]}),rough:make((x,y,i)=>{const q=Math.max(150,Math.min(255,215+H[i]*40));return[q,q,q,255]})}}
const SURF={};for(const k of['concrete','ribbed','wood','fabric','scratched'])SURF[k]=surface(k);
function pbr(m,kind,rough,metal,strength=1){m.normalMap=SURF[kind].normal;m.roughnessMap=SURF[kind].rough;m.normalScale.set(strength,strength);m.roughness=rough;m.metalness=metal;m.envMapIntensity=.7;m.needsUpdate=true}
pbr(M.con,'concrete',.95,0);pbr(ground.material,'concrete',.9,0,.8);pbr(PM.concrete,'concrete',.95,0);
for(const m of[M.red,M.blue,M.green])pbr(m,'ribbed',.6,.55);
for(const m of[M.wood,PM.wood,PM.plank])pbr(m,'wood',.85,0);
for(const m of[PM.bag,M.sand,cloth,skin,flesh])pbr(m,'fabric',.95,0,.7);
for(const m of[dark,armor,grey,PM.dark])pbr(m,'scratched',.45,.75,.5);
pbr(metal,'scratched',.3,.95,.4);pbr(tan,'scratched',.6,.3,.6);pbr(PM.rust,'scratched',.75,.5,1.5);pbr(PM.olive,'scratched',.55,.5,.8);
{const env=new T.Scene();env.background=new T.Color(0x3a4150);const panel=(c,i,x,y,z,s)=>{const p=new T.Mesh(new T.SphereGeometry(s,12,8),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i)}));p.position.set(x,y,z);env.add(p)};
panel(0xffb46a,6,6,5,3,2);panel(0x8fb4ff,2.5,-7,3,-4,3);panel(0xffffff,1.5,0,9,0,3);panel(0x4a3a28,1,0,-14,0,10);
const pm=new T.PMREMGenerator(R);scene.environment=pm.fromScene(env,.04).texture;pm.dispose()}
R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.2;sun.intensity=1.4;scene.children.find(o=>o.isHemisphereLight).intensity=.4;

// ===== shadow mapping: full-arena coverage, soft edges, characters cast and receive =====
R.shadowMap.type=T.PCFSoftShadowMap;
sun.position.set(22,30,16);
Object.assign(sun.shadow.camera,{near:5,far:110});sun.shadow.camera.updateProjectionMatrix();
sun.shadow.bias=-.0003;sun.shadow.normalBias=.03;
const shade=root=>root.traverse(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial)o.castShadow=o.receiveShadow=true});
shade(scene);cam.traverse(o=>{o.castShadow=o.receiveShadow=false});ground.castShadow=false;
const _soldier=soldier;soldier=id=>{const g=_soldier(id);shade(g);return g};

// ===== GPU instancing: ground clutter, sparks and shell casings =====
const dummy=new T.Object3D();
function instances(geo,m,n){const im=new T.InstancedMesh(geo,m,n);im.frustumCulled=false;scene.add(im);return im}
function setAt(im,i,p,sx,sy,sz,rx=0,ry=0,rz=0){dummy.position.copy(p);dummy.scale.set(sx,sy,sz);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();im.setMatrixAt(i,dummy.matrix);im.instanceMatrix.needsUpdate=true}
function clutter(geo,m,n,place){const im=instances(geo,m,n),p=V();for(let i=0;i<n;i++){do p.set(rnd(-29.5,29.5),0,rnd(-29.5,29.5));while(wallBoxes.some(b=>over(b,p.x,p.z,.05)));place(im,i,p)}im.receiveShadow=true}
clutter(GEO.rock,PM.concrete,touch?900:2500,(im,i,p)=>{const q=rnd(.03,.14);p.y=q*.2;setAt(im,i,p,q,q*.5,q,rnd(0,3),rnd(0,3))});
clutter(new T.ConeGeometry(.5,1,3),std(0x8a7b45,0,1),touch?700:2200,(im,i,p)=>{const h=rnd(.08,.3);p.y=h/2;setAt(im,i,p,.035,h,.035,rnd(-.4,.4),rnd(0,6),rnd(-.4,.4))});
function pool(geo,m,n){const im=instances(geo,m,n),items=[...Array(n)].map(()=>({p:V(),v:V(),life:0}));let next=0;items.forEach((q,i)=>setAt(im,i,q.p,0,0,0));
return{emit(p,v,life){const q=items[next];next=(next+1)%n;q.p.copy(p);q.v.copy(v);q.life=life},
step(dt,sx,sy,sz){items.forEach((q,i)=>{if(q.life<=0)return;q.life-=dt;q.v.y-=9*dt;q.p.addScaledVector(q.v,dt);if(q.p.y<.02){q.p.y=.02;q.v.set(0,0,0)}const k=q.life>0?1:0;setAt(im,i,q.p,sx*k,sy*k,sz*k,q.p.x*9,q.p.y*9,0)})}}}
const sparks=pool(GEO.box,new T.MeshBasicMaterial({color:0xffb040}),160),casings=pool(GEO.cyl,std(0xc59a3a,.9,.3),64);
spark=p=>{for(let i=0;i<6;i++)sparks.emit(p,V(rnd(-2,2),rnd(0,3),rnd(-2,2)),rnd(.15,.4))};
const _shoot=shoot;shoot=()=>{const gun=w,had=ammo[w];_shoot();if(ammo[gun]<had){const p=cam.localToWorld(guns[gun].position.clone().add(V(.05,.03,0))),v=V(rnd(1,2),rnd(1,2),rnd(-.3,.3)).applyQuaternion(cam.quaternion);casings.emit(p,v,1.5)}};
const _tick2=tick;tick=(dt,now)=>{_tick2(dt,now);if(st!=='play')return;sparks.step(dt,.03,.03,.03);casings.step(dt,.018,.05,.018)};

// ===== emissive materials =====
const emit=(c,i)=>{const m=std(0x111111,0,.5,c);m.emissiveIntensity=i;return m};
const lampM=emit(0xffb45a,3),stripM=emit(0x30c8ff,2),redM=emit(0xff2a1a,2.5);
PM.lit.emissiveIntensity=2.5;glow.emissiveIntensity=3;
function block(sx,sy,sz,x,y,z,m){const o=mesh(scene,GEO.box,m,x,y,z);o.scale.set(sx,sy,sz);o.castShadow=false;return o}
for(const[x,z]of[[-29.3,-14],[-29.3,14],[29.3,-14],[29.3,14],[-14,-29.3],[14,-29.3],[-14,29.3],[14,29.3]]){block(.12,4.4,.12,x,2.2,z,dark);block(.5,.18,.5,x,4.45,z,lampM);
const halo=new T.Sprite(new T.SpriteMaterial({map:puff,color:0xff9a3a,transparent:true,opacity:.5,blending:2,depthWrite:false}));halo.position.set(x,4.45,z);halo.scale.set(2.2,2.2,1);scene.add(halo)}
for(const s of[-1,1]){block(6.04,.06,.04,0,1.85,s*3.02,stripM);block(.04,.06,6.04,s*3.02,1.85,0,stripM)}
for(const[x,z]of[[-25,-25],[25,25]])block(.3,.3,.3,x,5.55,z,redM);

// ===== planar reflections: puddles that mirror the scene =====
const rt=new T.WebGLRenderTarget(touch?256:768,touch?256:768,{type:T.HalfFloatType}),mirror=new T.PerspectiveCamera(),texM=new T.Matrix4();
const water=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{map:{value:rt.texture},texM:{value:texM},time:{value:0}},
vertexShader:`uniform mat4 texM;varying vec4 vP;varying vec3 vW;varying vec2 vU;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vP=texM*w;vU=uv;gl_Position=projectionMatrix*viewMatrix*w;}`,
fragmentShader:`uniform sampler2D map;uniform float time;varying vec4 vP;varying vec3 vW;varying vec2 vU;void main(){vec2 rip=vec2(sin(vW.z*9.+time*2.),cos(vW.x*8.+time*1.7))*.004;vec3 refl=texture2D(map,vP.xy/vP.w+rip).rgb;float f=.35+.65*pow(1.-abs(normalize(cameraPosition-vW).y),3.);vec2 d=vU-.5;float a=atan(d.y,d.x);float edge=.42+.05*sin(a*3.+vW.x)+.03*sin(a*7.);gl_FragColor=vec4(mix(vec3(.012,.016,.02),refl,f),smoothstep(edge,edge-.12,length(d))*.9);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}`});
const puddles=[[PX,PZ,4.5],[-8,-13,4],[9,13,4.5],[-18,7,3.5],[18,-9,4],[5,-25,3],[-5,25,3.5],[-24,-12,3],[24,12,3],[8,3,2.6],[-8,-3,2.6]].map(([x,z,s])=>{const m=mesh(scene,new T.PlaneGeometry(s,s*.8),water,x,.015,z);m.rotation.x=-Math.PI/2;m.castShadow=false;return m});
const _tick3=tick;tick=(dt,now)=>{_tick3(dt,now);water.uniforms.time.value=now*.001;cam.updateMatrixWorld();
const p=cam.getWorldPosition(V()),d=V(0,0,-1).applyQuaternion(cam.quaternion),u=V(0,1,0).applyQuaternion(cam.quaternion);
mirror.position.set(p.x,-p.y,p.z);mirror.up.set(u.x,-u.y,u.z);mirror.lookAt(p.x+d.x,-(p.y+d.y),p.z+d.z);mirror.far=cam.far;mirror.projectionMatrix.copy(cam.projectionMatrix);mirror.updateMatrixWorld();
texM.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(mirror.projectionMatrix).multiply(mirror.matrixWorldInverse);
const seen=cam.visible;cam.visible=ground.visible=false;puddles.forEach(m=>m.visible=false);R.shadowMap.autoUpdate=false;
R.setRenderTarget(rt);R.clear();R.render(scene,mirror);R.setRenderTarget(null);
R.shadowMap.autoUpdate=true;cam.visible=seen;ground.visible=true;puddles.forEach(m=>m.visible=true)};

// ===== volumetric light (shader beams): lamp cones, sweeping searchlights, sun shafts =====
const beamMat=(color,k)=>new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{c:{value:new T.Color(color)},k:{value:k},time:{value:0}},
vertexShader:`varying vec3 vN,vE,vW;varying float vH;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vE=cameraPosition-w.xyz;vH=uv.y;gl_Position=projectionMatrix*viewMatrix*w;}`,
fragmentShader:`uniform vec3 c;uniform float k,time;varying vec3 vN,vE,vW;varying float vH;void main(){float core=pow(abs(dot(normalize(vN),normalize(vE))),2.);float fall=pow(vH,1.4)*smoothstep(0.,.08,vH);float dust=.85+.15*sin(vW.x*3.+time)*sin(vW.y*4.-time*.7)*sin(vW.z*3.);float near=smoothstep(.5,4.,length(vE));gl_FragColor=vec4(c,core*fall*dust*near*k);}`});
const beams=[];
function beam(parent,top,bottom,len,m){const g=new T.CylinderGeometry(top,bottom,len,24,1,true);g.translate(0,-len/2,0);const o=new T.Mesh(g,m);parent.add(o);if(!beams.includes(m))beams.push(m);return o}
const lampBeam=beamMat(0xffa64d,.28),search=beamMat(0xbfd8ff,.3),shaft=beamMat(0xffc890,.07);
for(const[x,z]of[[-29.3,-14],[-29.3,14],[29.3,-14],[29.3,14],[-14,-29.3],[14,-29.3],[-14,29.3],[14,29.3]])beam(scene,.2,2.2,4.4,lampBeam).position.set(x,4.4,z);
const sweep=[[-25,-25],[25,25]].map(([x,z])=>{const o=beam(scene,.15,3,30,search);o.position.set(x,5.8,z);return o});
const sunDir=sun.position.clone().normalize();
for(const[x,z]of[[-14,6],[12,-8],[4,18],[-6,-22],[20,14]]){const o=beam(scene,.7,1.8,22,shaft);o.position.set(x,0,z).addScaledVector(sunDir,22);o.quaternion.setFromUnitVectors(V(0,1,0),sunDir)}
const sky_=[-1,1].map(s=>{const o=beam(war,.12,2,20,search);o.position.set(s*7,.2,-25);return o});
const _tick4=tick;tick=(dt,now)=>{const a=now*.001;beams.forEach(m=>{m.uniforms.time.value=a;if(!m.userData.baseK)m.userData.baseK=m.uniforms.k.value;m.uniforms.k.value=m.userData.baseK*(comfortMode()?.45:1)});
sweep.forEach((o,i)=>o.rotation.set(Math.sin(a*.35+i*3)*.35+(i?1.15:-1.15),0,Math.cos(a*.45+i)*.35+(i?-1.15:1.15)));
sky_.forEach((o,i)=>o.rotation.set(0,0,Math.PI+Math.sin(a*.6+i*2.5)*.5));_tick4(dt,now)};

// ===== colour grading: muted filmic look, split tone, vignette =====
const tone=document.createElement('div');tone.className='o';tone.style.cssText='mix-blend-mode:soft-light;background:linear-gradient(#5f8fa8 0%,#808080 45%,#b98a5a 100%)';
const vignette=document.createElement('div');vignette.className='o';
R.domElement.after(tone,vignette);
let graded='';
const _tick5=tick;tick=(dt,now)=>{_tick5(dt,now);const playing=st==='play'||st==='pause',hurtLook=playing&&me.hp<40;
const low=comfortMode(),brightness=displayBrightness();
tone.style.opacity=low?'0.10':'0.28';
vignette.style.background=low?'radial-gradient(ellipse at center,transparent 68%,#0002 100%)':'radial-gradient(ellipse at center,transparent 55%,#0006 100%)';
R.toneMappingExposure=low?1.08:1.18;
const f=hurtLook?(low?`contrast(1.02) saturate(.82) brightness(${brightness})`:`contrast(1.14) saturate(.5) brightness(${brightness*.94})`):playing?(low?`contrast(1.02) saturate(.88) brightness(${brightness})`:`contrast(1.08) saturate(.86) brightness(${brightness*1.03})`):(low?`contrast(1.02) saturate(.92) brightness(${brightness})`:`contrast(1.1) saturate(.95) sepia(.12) brightness(${brightness})`);
if(f!==graded)R.domElement.style.filter=graded=f};

// ===== procedural textures: cracks, rust, planks, camouflage =====
function paint(base,draw,rep=1){const S=touch?256:512,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');g.scale(S/512,S/512);g.fillStyle=base;g.fillRect(0,0,512,512);
for(let i=0;i<5000;i++){g.fillStyle=Math.random()<.5?'#0000001c':'#ffffff10';g.fillRect(rnd(0,512),rnd(0,512),rnd(1,4),rnd(1,4))}draw(g);
const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rep,rep);t.anisotropy=touch?2:8;return t}
function blots(g,n,color,min,max){for(let i=0;i<n;i++){const x=rnd(0,512),y=rnd(0,512),r=rnd(min,max),f=g.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,color);f.addColorStop(1,color.slice(0,7)+'00');g.fillStyle=f;g.fillRect(x-r,y-r,r*2,r*2)}}
function cracks(g,n){g.strokeStyle='#00000066';for(let i=0;i<n;i++){let x=rnd(40,470),y=rnd(40,470),a=rnd(0,6.3);g.lineWidth=rnd(.8,2.2);g.beginPath();g.moveTo(x,y);for(let k=0;k<14;k++){a+=rnd(-.7,.7);x+=Math.cos(a)*11;y+=Math.sin(a)*11;g.lineTo(x,y)}g.stroke()}}
const concreteTex=paint('#85827a',g=>{blots(g,40,'#3a352c55',15,80);cracks(g,9);blots(g,45,'#1c1a17aa',2,6)});
const dirtTex=paint('#6e675a',g=>{blots(g,70,'#2e281f66',20,90);blots(g,30,'#9a8a6455',20,60);cracks(g,14)},8);
const containerTex=color=>paint(color,g=>{for(let x=0;x<512;x+=56){g.fillStyle='#00000040';g.fillRect(x,0,14,512);g.fillStyle='#ffffff18';g.fillRect(x+14,0,8,512)}
for(let i=0;i<60;i++){const x=rnd(0,512),y=rnd(0,200),f=g.createLinearGradient(0,y,0,y+200);f.addColorStop(0,'#6b351a99');f.addColorStop(1,'#6b351a00');g.fillStyle=f;g.fillRect(x,y,rnd(2,9),200)}blots(g,30,'#4a2410bb',4,28);g.fillStyle='#00000055';g.fillRect(0,0,512,14);g.fillRect(0,498,512,14)});
const plankTex=paint('#7b5c38',g=>{for(let y=0;y<512;y+=102){g.fillStyle='#00000066';g.fillRect(0,y,512,5);for(let i=0;i<40;i++){g.fillStyle='#2a170833';g.fillRect(rnd(0,420),y+rnd(8,96),rnd(30,160),rnd(1,3))}g.fillStyle='#222';for(const x of[18,494]){g.beginPath();g.arc(x,y+50,5,0,6.3);g.fill()}}});
const camoTex=paint('#7a6f4c',g=>{blots(g,60,'#3d4529ff',20,55);blots(g,40,'#4d3a25ff',12,40)});
function skinTex(m,map){m.map=map;m.color.set(0xffffff);m.needsUpdate=true}
skinTex(M.con,concreteTex);skinTex(PM.concrete,concreteTex);skinTex(ground.material,dirtTex);
skinTex(M.red,containerTex('#8b3b30'));skinTex(M.blue,containerTex('#2f566e'));skinTex(M.green,containerTex('#4d5c38'));
for(const m of[M.wood,PM.wood,PM.plank])skinTex(m,plankTex);
skinTex(PM.bag,camoTex);skinTex(PM.rust,containerTex('#6e3b22'));skinTex(PM.olive,containerTex('#454f32'));

// ===== decals: cracks and old chewing-gum spots =====
function decalMat(draw,rough){const c=document.createElement('canvas');c.width=c.height=256;draw(c.getContext('2d'));const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return new T.MeshStandardMaterial({map:t,transparent:true,depthWrite:false,roughness:rough,polygonOffset:true,polygonOffsetFactor:-2})}
const crackM=decalMat(g=>{g.lineCap='round';const grow=(x,y,a,w)=>{for(let k=0;k<12&&w>.5;k++){const nx=x+Math.cos(a)*9,ny=y+Math.sin(a)*9;g.strokeStyle='#120f0ccc';g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(nx,ny);g.stroke();x=nx;y=ny;a+=rnd(-.6,.6);w*=.9;if(Math.random()<.12)grow(x,y,a+rnd(-1.3,1.3),w*.6)}};for(let i=0;i<4;i++)grow(128,128,i*1.57+rnd(-.5,.5),4)},1);
const gumM=decalMat(g=>{for(const[color,r]of[['#1b1a18b0',92],['#34322ecc',70]]){g.fillStyle=color;g.beginPath();for(let a=0;a<6.28;a+=.35){const q=r*rnd(.8,1.15);g.lineTo(128+Math.cos(a)*q,128+Math.sin(a)*q)}g.fill()}g.fillStyle='#ffffff18';g.beginPath();g.arc(108,108,18,0,6.3);g.fill()},.6);
const flat=new T.PlaneGeometry(1,1);
function scatter(m,list){const im=instances(flat,m,list.length);list.forEach((d,i)=>setAt(im,i,...d));im.receiveShadow=true}
const ground_=(n,min,max,y)=>[...Array(n)].map(()=>{const q=rnd(min,max);return[V(rnd(-29,29),y,rnd(-29,29)),q,q*rnd(.7,1),1,-Math.PI/2,0,rnd(0,6.3)]});
scatter(gumM,ground_(touch?160:320,.07,.17,.006));
const cracked=ground_(70,1,3.2,.004);
for(let side=0;side<4;side++)for(let i=0;i<12;i++){const rot=side*Math.PI/2,u=rnd(-28,28),q=rnd(1,2.4);cracked.push([V(u*Math.cos(rot)-29.97*Math.sin(rot),rnd(.8,3),-u*Math.sin(rot)-29.97*Math.cos(rot)),q,q,1,0,rot,rnd(0,6.3)])}
for(const b of wallBoxes.slice(4)){if(solids[boxes.indexOf(b)+1].material===M.sand)continue;
for(const[nx,nz,ry]of[[0,1,0],[0,-1,Math.PI],[1,0,Math.PI/2],[-1,0,-Math.PI/2]]){const len=nz?b.w:b.d,q=Math.min(len,b.h)*rnd(.4,.7),u=rnd(-.5,.5)*(len-q);
cracked.push([V(b.x+nx*(b.w/2+.05)+(nz?u:0),b.h/2,b.z+nz*(b.d/2+.05)+(nx?u:0)),q,q,1,0,ry,0])}}
scatter(crackM,cracked);

// ===== jointed character rig and extra detail =====
function detail(g,id){const accent=[armor,grey,armor,armor,metal][id];
for(const[x,y,z]of[[-.06,1.17,.34],[.08,1.2,.58]]){for(let i=0;i<4;i++)limb(g,[x-.05,y+.045-i*.03,z+.02],[x+.04,y+.045-i*.03,z+.07],.013,armor);limb(g,[x,y+.03,z-.03],[x+.02,y+.08,z+.04],.016,armor)}
for(const s of[-1,1]){part(g,.07,.62,.03,s*.15,1.27,.19,armor).rotation.z=s*.12;part(g,.035,.018,.02,s*.05,1.72,.16,dark);ball(g,.055,accent,s*.155,1.7,0);part(g,.09,.18,.13,s*.27,.96,.02,cloth)}
part(g,.1,.06,.03,0,.95,.2,metal);part(g,.09,.13,.06,.13,1.36,.22,accent);part(g,.28,.32,.13,0,1.28,-.23,cloth);part(g,.07,.24,.1,.3,.72,.02,armor)}
function rig(g){const spine=new T.Group(),head=new T.Group();spine.position.y=.95;head.position.y=1.58;g.add(spine,head);g.updateMatrixWorld(true);
for(const o of[...g.children]){if(o===spine||o===head||g.legs.includes(o))continue;(o.position.y>1.6&&o.position.z>-.15?head:spine).attach(o)}spine.attach(head);
g.knees=g.legs.map(h=>{const[,shin,pad,boot]=h.children,k=new T.Group();k.position.set(0,-.42,.03);h.add(k);g.updateMatrixWorld(true);for(const o of[shin,pad,boot])k.attach(o);part(k,.19,.045,.33,0,-.5,.03,dark);return k});g.spine=spine;g.head=head}
const _soldier2=soldier;soldier=id=>{const g=_soldier2(id);detail(g,id);rig(g);shade(g);return g};
function remodel(old,id,parent){const g=soldier(id);g.position.copy(old.position);g.rotation.copy(old.rotation);g.visible=old.visible;g.legs.forEach((l,i)=>l.rotation.copy(old.legs[i].rotation));parent.remove(old);parent.add(g);return g}
actors.slice(1).forEach((a,i)=>{const g=remodel(a.g,i,scene);g.traverse(o=>o.userData.a=a);a.g=g;a.legs=g.legs});
squad.forEach((u,i)=>u.g=remodel(u.g,i,war));
dressPreview();preview.visible=rim.visible=st!=='play';
function pose(g,a,lean,look){g.knees.forEach((k,i)=>{const x=g.legs[i].rotation.x;k.rotation.x=x<-.8?1.35:Math.max(0,x)*1.4+.04});
g.spine.rotation.x=lean+Math.sin(a*2)*.012;g.head.rotation.y=look}
const _tick6=tick;tick=(dt,now)=>{_tick6(dt,now);const a=now*.001;
if(st==='play')actors.slice(1).forEach((b,i)=>{if(b.hp<b.prevHp)b.flinch=1;if(b.mag<b.prevMag)b.recoil=1;b.prevHp=b.hp;b.prevMag=b.mag;
b.flinch=Math.max(0,(b.flinch||0)-dt*4);b.recoil=Math.max(0,(b.recoil||0)-dt*9);
const run=Math.abs(b.legs[0].rotation.x)>.05,reload=!b.dead&&b.mag===24&&b.shot-t>1.2;
pose(b.g,a+i,(run?.16:.04)-b.flinch*.28-b.recoil*.07+(reload?.22:0),b.tg?0:Math.sin(a*.8+i*2)*.5);
if(b.dead)b.g.knees.forEach(k=>k.rotation.x=1.3)});
else if(st!=='pause'){pose(preview,a,0,Math.sin(a*.6)*.25);squad.forEach((u,i)=>pose(u.g,a+i,u.run?.25:.05,0))}};
