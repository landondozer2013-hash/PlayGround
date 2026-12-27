import * as THREE from 'three';

const canvas = document.querySelector('#game');
const loading = document.querySelector('#loading');
const scene = new THREE.Scene();
scene.background = new THREE.Color('#a9c5c7');
scene.fog = new THREE.Fog('#b9cbca', 34, 112);
const camera = new THREE.PerspectiveCamera(54, innerWidth / innerHeight, .1, 180);
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (error) {
  loading.innerHTML = '<div class="loading-logo">SB</div><span>WEBGL UNAVAILABLE · ENABLE HARDWARE ACCELERATION</span>';
  loading.classList.add('done');
  throw error;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.17;

scene.add(new THREE.HemisphereLight(0xe4f6ff, 0x7d7770, 2.05));
const sun = new THREE.DirectionalLight(0xffedcf, 3.2);
sun.position.set(-14, 24, 10); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -34; sun.shadow.camera.right = 34; sun.shadow.camera.top = 34; sun.shadow.camera.bottom = -34;
sun.shadow.bias = -.0003; scene.add(sun);
const fill = new THREE.DirectionalLight(0xbde9ff, .75); fill.position.set(12, 9, -18); scene.add(fill);

const mat = (color, roughness = .82, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
const concrete = mat('#b8b8ae');
const paleConcrete = mat('#d1cec0');
const darkConcrete = mat('#898c88');
const metal = mat('#536268', .32, { metalness: .7 });
const yellow = mat('#e8e34e', .62);
const green = mat('#416454');
const deckMats = ['#fa7253', '#d2f33e', '#53b5ae', '#a38be8', '#ffbc3f'];
const world = new THREE.Group(); scene.add(world);

function box(parent, name, size, pos, material, cast = true, receive = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.name = name; mesh.position.set(...pos); mesh.castShadow = cast; mesh.receiveShadow = receive; parent.add(mesh); return mesh;
}
function cylinder(parent, radiusTop, radiusBottom, height, pos, material, radial = 12, cast = true) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, radial), material);
  mesh.position.set(...pos); mesh.castShadow = cast; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}
function makeRamp(x,z,width,depth,height,rotation=0) {
  const shape = new THREE.Shape(); shape.moveTo(0,0); shape.lineTo(depth,0); shape.lineTo(depth,height*.75); shape.quadraticCurveTo(depth*.7,height,depth*.34,height); shape.quadraticCurveTo(depth*.1,height*.96,0,0);
  const geometry = new THREE.ExtrudeGeometry(shape,{depth:width,bevelEnabled:false,steps:1});
  geometry.rotateY(Math.PI/2); geometry.translate(-width/2,0,-depth/2);
  const mesh = new THREE.Mesh(geometry,paleConcrete); mesh.position.set(x,0,z); mesh.rotation.y=rotation; mesh.castShadow=true; mesh.receiveShadow=true; world.add(mesh);
  box(world,'ramp-side-base',[width+.06,.16,.13],[x,.08,z+depth*.45],darkConcrete,false);
  return mesh;
}

// A wide, sunlit plaza with colored concrete lanes.
const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), mat('#b8b9af', .95));
ground.rotation.x = -Math.PI/2; ground.position.y = -.08; ground.receiveShadow = true; world.add(ground);
box(world,'plaza-slab',[70,.18,100],[0,-.16,-21],concrete,false,true);
// slab seams and painted court lines
for (let x=-32; x<=32; x+=8) box(world,'pavement-seam',[.035,.012,91],[x,-.061,-20],mat('#969a94'),false,false);
for (let z=20; z>=-64; z-=8) box(world,'pavement-seam',[67,.012,.035],[0,-.061,z],mat('#969a94'),false,false);
box(world,'paint-line',[.11,.018,27],[-11,-.045,-16],yellow,false,false);
box(world,'paint-line',[17,.018,.11],[-2,-.045,-27],yellow,false,false);
box(world,'paint-line',[.11,.018,17],[12,-.044,-4],mat('#e2e1d3'),false,false);

// Raised ledges and stair sets.
function ledge(x,z,w,d,h,color=darkConcrete){
  box(world,'ledge-base',[w,h,d],[x,h/2,z],paleConcrete);
  box(world,'ledge-top',[w+.08,.075,d+.08],[x,h+.035,z],color);
  box(world,'ledge-edge',[w+.09,.045,.045],[x,h*.72,z+d/2],yellow,false);
}
ledge(-7,-12,7,1.05,.72); ledge(8,-21,6,.9,.52); ledge(-14,-29,5,1.0,.42);
function stairs(x,z,dir=1){
  for(let i=0;i<5;i++){const h=.16*(i+1);box(world,'stair',[3.8,h,.58],[x,h/2,z+dir*i*.58],paleConcrete);}
  const rail=cylinder(world,.045,.045,3.8,[x+2.25,.84,z+dir*1.1],metal,10); rail.rotation.x=Math.PI/2; rail.rotation.z=dir*.03;
  cylinder(world,.055,.055,.8,[x+2.25,.4,z+dir*.1],metal,10); cylinder(world,.055,.055,.8,[x+2.25,.4,z+dir*2.15],metal,10);
}
stairs(11,-12,-1);

// Grind rails, with invisible gameplay metadata at the height of the bar.
const rails=[];
function rail(x,z,length,axis='z',height=1.12){
  const group=new THREE.Group(); group.position.set(x,height,z); world.add(group);
  const bar=cylinder(group,.055,.055,length,[0,0,0],metal,12); if(axis==='z') bar.rotation.x=Math.PI/2; else bar.rotation.z=Math.PI/2;
  const n=Math.max(2,Math.floor(length/2.8));
  for(let i=0;i<=n;i++){const t=-length/2+length*i/n; const support=box(group,'rail-foot',[.12,.13,.12],[axis==='z'?0:t,-.53,axis==='z'?t:0],yellow,false); const post=cylinder(group,.045,.045,.55,[axis==='z'?0:t,-.28,axis==='z'?t:0],metal,10);}
  rails.push({x,z,length,axis,height});
}
rail(-1,-18,8,'z',1.05); rail(5,-35,7,'x',.93); rail(-12,-43,8,'z',.98);

makeRamp(-12,-17,5,5,1.9,Math.PI/2);
makeRamp(14,-31,5,6,2.1,-Math.PI/2);
// Quarter pipe curved face, built from a subdivided profile.
function quarterPipe(x,z,w,depth,h){
  const vertices=[], indices=[]; const rows=12, cols=1;
  for(let i=0;i<=rows;i++){const t=i/rows, yy=h*t, zz=depth*(1-Math.sqrt(Math.max(0,1-t*t))); for(let j=0;j<=cols;j++){vertices.push(x-w/2+w*j/cols,yy,z+zz);}}
  for(let i=0;i<rows;i++){const a=i*2,b=a+2;indices.push(a,a+1,b,b,a+1,b+1);}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();
  const face=new THREE.Mesh(geo,mat('#c5c2b5',.7,{side:THREE.DoubleSide}));face.castShadow=true;face.receiveShadow=true;world.add(face);
  box(world,'quarter-base',[w,.12,.18],[x,h-.02,z+depth-.06],yellow,false);
  box(world,'quarter-top',[w+.05,.07,.2],[x,h,z+depth-.1],metal,false);
}
quarterPipe(0,-48,11,4.2,2.7);

// Planters, trees, and loose plaza details.
function planter(x,z,w=3,d=2){
  box(world,'planter',[w,.62,d],[x,.31,z],mat('#92968d'));
  box(world,'planter-rim',[w+.12,.13,d+.12],[x,.65,z],paleConcrete);
  for(let i=0;i<5;i++){
    const px=x+(Math.random()-.5)*w*.72, pz=z+(Math.random()-.5)*d*.65;
    cylinder(world,.07,.12,.8,[px,1.03,pz],mat('#725d45'),7,false);
    const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(.55+Math.random()*.25,1),mat(i%2?'#63836b':'#789177'));
    crown.position.set(px,1.65+Math.random()*.23,pz);crown.castShadow=true;world.add(crown);
  }
}
planter(-23,-10,3.5,2.4); planter(22,-23,3.5,2.4); planter(-22,-40,4,2.8); planter(20,-4,3,2.4);
// Far skyline blocks, intentionally simplified and softened by distance fog.
for(let i=0;i<13;i++){
  const x=-42+i*7, h=5+Math.random()*12, z=-67-Math.random()*8;
  const b=box(world,'city-block',[5.5,h,5],[x,h/2,z],mat(['#b2b8b2','#c9bfb0','#8c9d9c','#d2cabe'][i%4],.94),false);
  for(let j=0;j<4;j++) box(world,'window',[.55,.65,.025],[x-1.6+(j%2)*2.1,1.6+Math.floor(j/2)*2.2,z+2.51],mat('#778f8e',.4,{emissive:'#435859',emissiveIntensity:.3}),false,false);
}
for(let i=0;i<7;i++){
  const x=-37+i*12,z=5-(i%3)*7;
  cylinder(world,.12,.18,5,[x,2.5,z],mat('#8c7157'),8,false);
  const leaves=new THREE.Mesh(new THREE.IcosahedronGeometry(2.1,1),mat('#587a65'));leaves.position.set(x,5.3,z);leaves.castShadow=true;world.add(leaves);
}

// Skater and custom graphic deck.
const skater = new THREE.Group(); scene.add(skater);
const board = new THREE.Group(); skater.add(board);
const deck = new THREE.Mesh(new THREE.BoxGeometry(.72,.12,1.52),mat(deckMats[0],.35));
deck.castShadow=true; deck.receiveShadow=true; board.add(deck);
const grip=new THREE.Mesh(new THREE.BoxGeometry(.62,.018,1.37),mat('#252a2d',.88));grip.position.y=.068;board.add(grip);
// Deck graphic peeks around the grip on the underside.
const graphic=new THREE.Mesh(new THREE.BoxGeometry(.68,.015,1.47),mat(deckMats[0],.36));graphic.position.y=-.068;board.add(graphic);
const graphicMark=new THREE.Mesh(new THREE.BoxGeometry(.18,.018,.42),mat('#f2e7cb',.45));graphicMark.position.set(0,-.08,-.05);board.add(graphicMark);
for(const x of [-.29,.29])for(const z of [-.48,.48]){
  const truck=new THREE.Mesh(new THREE.BoxGeometry(.08,.07,.25),metal);truck.position.set(x,-.13,z);board.add(truck);
  const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.12,16),mat('#e7e2d5',.5));wheel.rotation.z=Math.PI/2;wheel.position.set(x*1.22,-.21,z);wheel.castShadow=true;board.add(wheel);
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(.047,.047,.125,12),mat(deckMats[0],.34));hub.rotation.z=Math.PI/2;hub.position.copy(wheel.position);board.add(hub);
}
function capsule(parent,r,len,material,pos){
  const m=new THREE.Mesh(new THREE.CapsuleGeometry(r,len,3,7),material);m.position.set(...pos);m.castShadow=true;parent.add(m);return m;
}
const hoodie=mat('#e75f49'), pants=mat('#27323b'), skin=mat('#ca9070'), shoe=mat('#f1eee3'), capmat=mat('#283a43');
const body=new THREE.Group();body.position.y=.95;skater.add(body);
const torso=capsule(body,.24,.46,hoodie,[0,.12,0]);torso.rotation.z=-.08;
const head=new THREE.Mesh(new THREE.SphereGeometry(.19,16,12),skin);head.position.set(0,.61,-.015);head.castShadow=true;body.add(head);
const cap=new THREE.Mesh(new THREE.SphereGeometry(.2,16,8,0,Math.PI*2,0,Math.PI/2),capmat);cap.position.set(0,.72,0);cap.scale.set(1,.58,1);body.add(cap);
const brim=box(body,'cap-brim',[.3,.035,.15],[0,.66,-.14],capmat);brim.rotation.x=-.12;
// Hood/backpack silhouette.
const pack=new THREE.Mesh(new THREE.BoxGeometry(.36,.42,.18),mat('#b94c3e'));pack.position.set(0,.12,.22);body.add(pack);
function limbBetween(parent,a,b,r,material){
  const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),dir=end.clone().sub(start);
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r*.78,r,dir.length(),8),material);mesh.position.copy(start).add(end).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());mesh.castShadow=true;parent.add(mesh);return mesh;
}
const limbs=new THREE.Group();body.add(limbs);
function updatePose(t,air,turn){
  limbs.clear();
  const sway=Math.sin(t*7)*.035;
  const kneeBend=air?.18:.08+Math.abs(turn)*.05;
  // legs have a compact bent stance above the deck
  limbBetween(limbs,[-.12,-.23,0],[-.2,-.51-kneeBend,.04],.085,pants);
  limbBetween(limbs,[-.2,-.5-kneeBend,.04],[-.29,-.72,.1],.072,pants);
  limbBetween(limbs,[.12,-.23,0],[.2,-.5-kneeBend,-.02],.085,pants);
  limbBetween(limbs,[.2,-.5-kneeBend,-.02],[.3,-.72,.06],.072,pants);
  for(const x of [-.29,.3]){
    const foot=new THREE.Mesh(new THREE.BoxGeometry(.25,.105,.36),shoe);foot.position.set(x,-.77,.02);foot.castShadow=true;limbs.add(foot);
  }
  const armLift=air?.26:0;
  limbBetween(limbs,[-.22,.31,0],[-.43,.13+armLift+sway,.02],.075,hoodie);
  limbBetween(limbs,[-.43,.13+armLift+sway,.02],[-.55,.25+armLift,0],.06,skin);
  limbBetween(limbs,[.22,.31,0],[.43,.13+armLift-sway,.02],.075,hoodie);
  limbBetween(limbs,[.43,.13+armLift-sway,.02],[.55,.27+armLift,0],.06,skin);
}
updatePose(0,false,0);

const keys=new Set();
let x=0,z=8,y=.42,angle=0,vx=0,vz=0,vy=0,grounded=true,airTime=0,ollieHeld=false,score=0,rep=Number(localStorage.getItem('sb-rep')||0),bestStreak=0,combo=0,comboText='',trickTime=0,lastTrick=0,grinding=false,grindClock=0,manual=false,manualBalance=0,activeDeck=Number(localStorage.getItem('sb-deck')||0),soundOn=false,audioCtx=null,lastToast=0;
const boards=[
 {name:'SUNSET RIPPER',style:'THE STARTER · ALWAYS READY',color:'#fa7253',unlock:0},
 {name:'LIME LIGHT',style:'BRIGHT DECK · 1,200 REP',color:'#d2f33e',unlock:1200},
 {name:'TIDAL WAVE',style:'COASTLINE CRUISER · 3,500 REP',color:'#53b5ae',unlock:3500},
 {name:'NIGHT SHIFT',style:'AFTER DARK · 7,000 REP',color:'#a38be8',unlock:7000},
 {name:'GOLDEN HOUR',style:'THE LEGEND · 12,000 REP',color:'#ffbc3f',unlock:12000}
];
let jumpAvailable=true;
function setDeck(index){
  activeDeck=index;localStorage.setItem('sb-deck',String(index));const c=boards[index].color;
  deck.material.color.set(c);graphic.material.color.set(c);graphicMark.material.color.set(index===1?'#27352d':'#f3eddf');
  board.children.forEach(o=>{if(o.geometry?.type==='CylinderGeometry'&&o.position.y<-.18)o.material.color.set(c)});
  document.documentElement.style.setProperty('--board',c);
  document.querySelector('#active-board').textContent=boards[index].name;
  document.querySelector('#board-chip-art').style.setProperty('--board',c);
  drawShop();
}
function drawShop(){
  const list=document.querySelector('#board-list');list.innerHTML='';
  boards.forEach((b,i)=>{
    const owned=rep>=b.unlock,selected=i===activeDeck;
    const item=document.createElement('div');item.className='board-item'+(selected?' selected':'');
    item.innerHTML=`<div class="deck-art" style="--deck:${b.color}"><span class="deck-mark">SB</span></div><div class="board-info"><strong>${b.name}</strong><small>${b.style}</small></div><button class="board-action ${selected?'equipped':''} ${owned?'':'locked'}" ${owned?'':'disabled'}>${selected?'EQUIPPED':owned?'EQUIP':`${b.unlock.toLocaleString()} REP`}</button>`;
    const btn=item.querySelector('button');if(owned)btn.addEventListener('click',()=>setDeck(i));list.appendChild(item);
  });
  document.querySelector('#shop-count').textContent=`${boards.filter(b=>rep>=b.unlock).length}/5`;
  document.querySelector('#shop-rep').textContent=rep.toLocaleString();
}
function setScoreUI(){
  document.querySelector('#score').textContent=String(score).padStart(6,'0');
  document.querySelector('#rep').textContent=rep<2500?'ROOKIE':rep<7000?'LOCAL':rep<14000?'PRO':'LEGEND';
  const thresholds=[2500,7000,14000,24000];const next=thresholds.find(n=>rep<n);
  document.querySelector('#next-rep').textContent=next?`NEXT ${next.toLocaleString()}`:'MAX REP';
  const base=thresholds[thresholds.indexOf(next)-1]||0;
  document.querySelector('#score-progress').style.width=`${next?Math.max(0,Math.min(100,(rep-base)/(next-base)*100)):100}%`;
}
function addRep(points){
  if(points<=0)return;score+=points;rep+=points;localStorage.setItem('sb-rep',String(rep));
  const pop=document.querySelector('#score-pop');pop.textContent=`+${points}`;pop.classList.add('show');setTimeout(()=>pop.classList.remove('show'),900);
  setScoreUI();drawShop();
}
function playTone(freq=520,duration=.08,type='sine'){
  if(!soundOn)return;
  try{audioCtx ||= new AudioContext();const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(.055,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+duration);o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+duration);}catch{}
}
function showToast(text='PUSH TO GET MOVING'){
  const el=document.querySelector('#toast');el.innerHTML=`${text} <span>↑</span>`;el.classList.add('visible');lastToast=performance.now();
}
function displayTrick(name,sub,points=''){
  const card=document.querySelector('#trick-card');document.querySelector('#trick-name').textContent=name;document.querySelector('#trick-sub').textContent=sub;document.querySelector('#trick-points').textContent=points;card.classList.add('active');
}
function doTrick(kind){
  if(!grounded){
    const names=kind==='kickflip'?['KICKFLIP','DOUBLE KICKFLIP']:['360 FLIP','LASER FLIP'];
    const name=airTime>1.05?names[1]:names[0];const pts=kind==='kickflip'?320:450;
    combo+=pts;comboText=name;trickTime=.58;displayTrick(name,`${combo} × COMBO`,`+${pts}`);playTone(kind==='kickflip'?660:820,.14,'triangle');
    board.userData.spin=(board.userData.spin||0)+(kind==='kickflip'?Math.PI*2:Math.PI*2);board.userData.flipAxis=kind==='kickflip'?'z':'y';return;
  }
  if(Math.abs(vx)+Math.abs(vz)>.6){manual=true;manualBalance=0;displayTrick('MANUAL','HOLD YOUR LINE','+');playTone(480,.12);}
}
function ollie(){
  if(grounded&&jumpAvailable){grounded=false;jumpAvailable=false;vy=6.4+Math.min(1.7,Math.abs(vz)*.12);airTime=0;combo=110;comboText='OLLIE';manual=false;board.rotation.x=-.12;playTone(370,.09,'triangle');displayTrick('OLLIE','GET UP THERE','+110');setTimeout(()=>jumpAvailable=true,220);}
}
function reset(){x=0;z=8;y=.42;vx=0;vz=0;vy=0;angle=0;grounded=true;grinding=false;combo=0;manual=false;skater.rotation.y=0;}
function currentSpeed(){return Math.hypot(vx,vz)}

window.addEventListener('keydown',e=>{
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','Shift'].includes(e.key))e.preventDefault();
  const key=e.key.toLowerCase();keys.add(key);
  if(e.repeat)return;
  if(e.code==='Space'){ollieHeld=true;ollie();}
  if(key==='q')doTrick('kickflip');if(key==='e')doTrick('treflip');
  if(key==='r')reset();
});
window.addEventListener('keyup',e=>{keys.delete(e.key.toLowerCase());if(e.code==='Space')ollieHeld=false;});
window.addEventListener('blur',()=>keys.clear());
const touchButtons={};
document.querySelectorAll('[data-control]').forEach(btn=>{
  const c=btn.dataset.control;
  const down=e=>{e.preventDefault();touchButtons[c]=true;if(c==='ollie')ollie();if(c==='trick')doTrick('kickflip');};
  const up=e=>{e.preventDefault();touchButtons[c]=false;};
  btn.addEventListener('pointerdown',down);btn.addEventListener('pointerup',up);btn.addEventListener('pointercancel',up);btn.addEventListener('pointerleave',up);
});
const shopPanel=document.querySelector('#shop-panel');
document.querySelector('#shop-toggle').onclick=()=>{shopPanel.classList.add('open');shopPanel.setAttribute('aria-hidden','false');};
document.querySelector('#shop-close').onclick=()=>{shopPanel.classList.remove('open');shopPanel.setAttribute('aria-hidden','true');};
const helpPanel=document.querySelector('#help-panel');document.querySelector('#help-btn').onclick=()=>helpPanel.classList.add('open');document.querySelector('#help-close').onclick=()=>helpPanel.classList.remove('open');
document.querySelector('#reset-btn').onclick=reset;
document.querySelector('#sound-btn').onclick=e=>{soundOn=!soundOn;e.currentTarget.classList.toggle('active',soundOn);e.currentTarget.textContent=soundOn?'♫':'♩';if(soundOn)playTone(520,.08);};
setDeck(Math.max(0,Math.min(boards.length-1,activeDeck)));setScoreUI();drawShop();

let prev=performance.now();
const cameraLook=new THREE.Vector3();
function frame(now){
  requestAnimationFrame(frame);const dt=Math.min(.035,(now-prev)/1000);prev=now;const t=now/1000;
  const forward=keys.has('w')||keys.has('arrowup'),back=keys.has('s')||keys.has('arrowdown'),left=keys.has('a')||keys.has('arrowleft')||touchButtons.left,right=keys.has('d')||keys.has('arrowright')||touchButtons.right;
  const pushing=keys.has('shift')||touchButtons.push;
  if(left)angle+=dt*(1.15+currentSpeed()*.035);if(right)angle-=dt*(1.15+currentSpeed()*.035);
  const topSpeed=pushing?13:8.1;
  if(forward||pushing){const power=(pushing?8.2:3.3)*dt;vx+=Math.sin(angle)*power;vz-=Math.cos(angle)*power;}
  if(back){vx*=Math.max(0,1-2.6*dt);vz*=Math.max(0,1-2.6*dt);}
  const v=currentSpeed();if(v>topSpeed){vx*=Math.max(.92,1-(v-topSpeed)*.06);vz*=Math.max(.92,1-(v-topSpeed)*.06);}
  const friction=grounded?(forward||pushing ? .992 : .978):.998;vx*=Math.pow(friction,dt*60);vz*=Math.pow(friction,dt*60);
  x+=vx*dt;z+=vz*dt;
  // Keep the playable plaza broad; beyond the edge gently send the rider back.
  if(x>30){x=30;vx*=-.35;}if(x< -30){x=-30;vx*=-.35;}if(z>22){z=22;vz*=-.25;}if(z< -57){z=-57;vz*=-.3;}
  // Gravity, ollies, and the landing moment that banks a line.
  if(!grounded){vy-=15.5*dt;y+=vy*dt;airTime+=dt;}
  let railNear=null;
  for(const r of rails){
    const along=r.axis==='z'?Math.abs(z-r.z):Math.abs(x-r.x), cross=r.axis==='z'?Math.abs(x-r.x):Math.abs(z-r.z);
    if(along<r.length/2-.2&&cross<.43&&currentSpeed()>2.2&&((!grounded&&Math.abs(y-r.height)<.65)||grinding)){railNear=r;break;}
  }
  if(railNear&&!grounded&&vy<1.6){
    grinding=true;y=THREE.MathUtils.lerp(y,railNear.height,.18);vy=0;grounded=false;grindClock+=dt;
    if(grindClock>.4){const points=Math.floor(grindClock*68);combo=110+points;displayTrick('50-50 GRIND','STAY ON THE RAIL',`+${points}`);}
  }else if(grinding&&(!railNear||Math.abs(y-railNear.height)>.9)){grinding=false;grindClock=0;}
  if(y<=.42){
    y=.42;
    if(!grounded){
      const clean=Math.abs(vy)<10;const bank=Math.floor(combo*(clean?1:0.55));
      if(bank>0){addRep(bank);bestStreak=Math.max(bestStreak,bank);document.querySelector('#best-streak').textContent=bestStreak.toLocaleString();document.querySelector('#combo-value').textContent=`+${bank}`;const toast=document.querySelector('#combo-toast');toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),1150);displayTrick(clean?'CLEAN LANDING':'SKETCHY LANDING',`${comboText} · ${clean?'LANDED CLEAN':'HELD ON'}`,`+${bank}`);playTone(clean?740:340,.18,'triangle');}
      if(airTime>.34&&!bank){displayTrick('BAIL','TRY THAT LINE AGAIN','');}
      setTimeout(()=>document.querySelector('#trick-card').classList.remove('active'),1050);
    }
    grounded=true;vy=0;airTime=0;grinding=false;grindClock=0;combo=manual?Math.floor(combo*.82):0;
  }
  // Manual scoring ticks while the nose is balanced.
  if(manual&&grounded){manualBalance+=dt;if(manualBalance>.42){manualBalance=0;combo+=40;displayTrick('MANUAL','BALANCED','+40');}}
  if(trickTime>0){trickTime-=dt;}
  // Board spin settles back on landing; body leans into the carve.
  const spin=board.userData.spin||0;
  if(!grounded&&spin){const axis=board.userData.flipAxis;if(axis==='z')board.rotation.z+=dt*13;else board.rotation.y+=dt*12;board.userData.spin=Math.max(0,spin-dt*13);}
  else if(grounded){board.rotation.x=THREE.MathUtils.lerp(board.rotation.x,0,dt*9);board.rotation.z=THREE.MathUtils.lerp(board.rotation.z,0,dt*9);board.rotation.y=THREE.MathUtils.lerp(board.rotation.y,0,dt*7);board.userData.spin=0;}
  skater.position.set(x,y,z);skater.rotation.y=angle;
  board.position.y=Math.sin(t*12)*.012*(grounded?1:0);
  board.rotation.z+=grounded?THREE.MathUtils.clamp(-vx*.008,-.11,.11)*dt*4:0;
  body.rotation.z=THREE.MathUtils.lerp(body.rotation.z, (left?.13:0)-(right?.13:0),dt*4);
  body.rotation.x=THREE.MathUtils.lerp(body.rotation.x,grounded?-.04:Math.sin(airTime*5)*.11,dt*5);
  const targetCam=new THREE.Vector3(x+Math.sin(angle)*.7, y+5.25, z+Math.cos(angle)*9.1);
  camera.position.lerp(targetCam,1-Math.pow(.001,dt));
  cameraLook.set(x,y+1.15,z-2.5);camera.lookAt(cameraLook);
  const kmh=Math.round(currentSpeed()*5.4);document.querySelector('#speed').textContent=kmh;document.querySelector('#speed-meter').style.width=`${Math.min(100,kmh/70*100)}%`;
  if(!forward&&!pushing&&!back&&v<.35&&now-lastToast>6500&&now>6000){showToast();}
  if(now-lastToast>2200)document.querySelector('#toast').classList.remove('visible');
  renderer.render(scene,camera);
}
requestAnimationFrame(frame);
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));});
setTimeout(()=>loading.classList.add('done'),650);
