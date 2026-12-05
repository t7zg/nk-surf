(() => {
  const $ = id => document.getElementById(id);
  const STORE = 'nksurf_demo_v1';
  const defaults = {players:[{id:1,name:'Surfista',coins:0,best:0,runs:0}],settings:{title:'NK SURF',multiplier:1},currentPlayer:1};
  let data;
  try { data = JSON.parse(localStorage.getItem(STORE)) || defaults; } catch { data = defaults; }
  const save = () => localStorage.setItem(STORE, JSON.stringify(data));
  const player = () => data.players.find(p=>p.id===data.currentPlayer) || data.players[0];
  const updateHeader = () => { const p=player(); $('headerName').textContent=p?.name||'Visitante'; $('headerCoins').textContent=(p?.coins||0)+' 🪙'; $('bestScore').textContent=p?.best||0; $('totalRuns').textContent=p?.runs||0; $('totalCoins').textContent=p?.coins||0; };
  const views={game:$('gameView'),ranking:$('rankingView'),admin:$('adminView')};
  document.querySelectorAll('.nav-btn').forEach(btn=>btn.addEventListener('click',()=>showView(btn.dataset.view)));
  function showView(name){Object.entries(views).forEach(([k,v])=>v.classList.toggle('active',k===name));document.querySelectorAll('.nav-btn').forEach(b=>b.classList.toggle('active',b.dataset.view===name));if(name==='ranking')renderRanking();if(name==='admin')renderAdmin();}
  $('howBtn').onclick=()=>$('howDialog').showModal();$('closeHow').onclick=$('gotIt').onclick=()=>$('howDialog').close();

  // Canvas endless-runner prototype
  const canvas=$('gameCanvas'),ctx=canvas.getContext('2d');
  let running=false,score=0,coins=0,speed=4,frame=0,lane=1,obstacles=[],coinItems=[],raf=0;
  const lanes=[330,450,570], playerY=410;
  function drawScene(){
    const w=900,h=520;ctx.clearRect(0,0,w,h);
    const sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#1a8ca5');sky.addColorStop(.52,'#79d6c4');sky.addColorStop(.53,'#d7c58c');sky.addColorStop(1,'#755b42');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
    // distant palms and sun
    ctx.fillStyle='#ffe49b';ctx.beginPath();ctx.arc(730,95,42,0,Math.PI*2);ctx.fill();
    for(let i=0;i<8;i++){let x=i*135-20;ctx.fillStyle='#185d58';ctx.beginPath();ctx.moveTo(x,250);ctx.lineTo(x-16,150);ctx.lineTo(x+15,150);ctx.fill();ctx.fillStyle='#17634f';for(let a=-2;a<=2;a++){ctx.beginPath();ctx.ellipse(x+a*19,150-Math.abs(a)*4,30,9,a*.3,0,Math.PI*2);ctx.fill();}}
    // road perspective
    ctx.fillStyle='#344d53';ctx.beginPath();ctx.moveTo(290,205);ctx.lineTo(610,205);ctx.lineTo(850,520);ctx.lineTo(50,520);ctx.closePath();ctx.fill();
    ctx.strokeStyle='#c9d4c3';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(290,205);ctx.lineTo(50,520);ctx.moveTo(610,205);ctx.lineTo(850,520);ctx.stroke();
    ctx.strokeStyle='#a5b7a7';ctx.lineWidth=3;for(let j=1;j<=2;j++){let x=290+(320/3)*j;ctx.beginPath();ctx.moveTo(x,205);ctx.lineTo(50+(800/3)*j,520);ctx.stroke();}
    // road dashes
    ctx.strokeStyle='#f6e8b6';ctx.lineWidth=5;for(let i=0;i<7;i++){let y=220+((i*70+frame*speed)%300);let t=(y-205)/315;let x1=290+320/3, x2=290+640/3;ctx.beginPath();ctx.moveTo(x1+(50+800/3-x1)*t,y);ctx.lineTo(x2+(50+1600/3-x2)*t,y);ctx.stroke();}
    // entities
    obstacles.forEach(o=>{const y=o.y,s=.35+(y/520)*.75,x=lanes[o.lane];ctx.fillStyle='#f06443';ctx.fillRect(x-25*s,y-27*s,50*s,48*s);ctx.fillStyle='#ffd2a5';ctx.fillRect(x-17*s,y-20*s,34*s,8*s);ctx.fillStyle='#9b382e';ctx.fillRect(x-25*s,y+12*s,50*s,9*s);});
    coinItems.forEach(c=>{let s=.35+c.y/520*.55;ctx.fillStyle='#ffd34e';ctx.beginPath();ctx.arc(lanes[c.lane],c.y,13*s,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#fff0a0';ctx.lineWidth=3*s;ctx.stroke();});
    // surfer
    const px=lanes[lane];ctx.save();ctx.translate(px,playerY);ctx.fillStyle='#0a2638';ctx.beginPath();ctx.ellipse(0,21,34,8,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#f3a56e';ctx.beginPath();ctx.arc(0,-26,15,0,Math.PI*2);ctx.fill();ctx.fillStyle='#142d43';ctx.fillRect(-13,-12,26,34);ctx.fillStyle='#ffcb48';ctx.fillRect(-24,-8,12,25);ctx.fillRect(12,-8,12,25);ctx.fillStyle='#162d3d';ctx.fillRect(-12,20,9,16);ctx.fillRect(4,20,9,16);ctx.fillStyle='#22d7cb';ctx.beginPath();ctx.arc(0,-29,16,Math.PI,Math.PI*2);ctx.fill();ctx.restore();
  }
  function overlay(show){$('gameOverlay').style.display=show?'grid':'none';}
  function startGame(){cancelAnimationFrame(raf);running=true;score=0;coins=0;speed=4;frame=0;lane=1;obstacles=[];coinItems=[];$('gameStatus').textContent='JOGANDO';$('scoreHud').textContent='0';$('coinHud').textContent='0';overlay(false);loop();}
  function endGame(){running=false;cancelAnimationFrame(raf);$('gameStatus').textContent='FIM DE JOGO';const p=player();if(p){p.runs++;p.best=Math.max(p.best,score);p.coins+=coins;save();}updateHeader();$('gameOverlay').innerHTML=`<div class="overlay-card"><div class="big-emoji">🏁</div><h2>FIM DE PARTIDA</h2><p>Pontuação: <b>${score}</b> • Moedas: <b>${coins}</b></p><button class="primary" id="againBtn">JOGAR NOVAMENTE</button></div>`;overlay(true);$('againBtn').onclick=startGame;}
  function loop(){if(!running)return;frame++;score+=1;speed=4+Math.min(5,score/500);if(frame%58===0)obstacles.push({lane:Math.floor(Math.random()*3),y:190});if(frame%42===0)coinItems.push({lane:Math.floor(Math.random()*3),y:190});obstacles.forEach(o=>o.y+=speed);coinItems.forEach(c=>c.y+=speed);
    obstacles=obstacles.filter(o=>{if(o.y>playerY-18&&o.y<playerY+25&&o.lane===lane){endGame();return false;}return o.y<560;});
    coinItems=coinItems.filter(c=>{if(c.y>playerY-14&&c.y<playerY+14&&c.lane===lane){coins+=Math.max(1,Number(data.settings.multiplier)||1);$('coinHud').textContent=coins;return false;}return c.y<560;});
    $('scoreHud').textContent=score;drawScene();raf=requestAnimationFrame(loop);}
  function move(dir){if(!running)return;lane=Math.max(0,Math.min(2,lane+dir));}
  document.addEventListener('keydown',e=>{if(['ArrowLeft','a','A'].includes(e.key)){e.preventDefault();move(-1);}if(['ArrowRight','d','D'].includes(e.key)){e.preventDefault();move(1);}if(e.key===' '&&!running)startGame();});
  canvas.addEventListener('pointerdown',e=>{const r=canvas.getBoundingClientRect();move(e.clientX<r.left+r.width/2?-1:1);});
  $('startBtn').onclick=$('overlayStart').onclick=startGame;drawScene();updateHeader();

  function renderRanking(){const list=[...data.players].sort((a,b)=>b.best-a.best);$('rankingList').innerHTML=list.length?list.map((p,i)=>`<div class="rank-row"><div class="rank-num">#${i+1}</div><div><b>${esc(p.name)}</b><small>${p.runs||0} partidas</small></div><div class="rank-score">${p.best||0} pts</div></div>`).join(''):'<p class="muted">Ainda não há resultados.</p>';}
  function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  $('loginBtn').onclick=()=>{if($('adminUser').value==='admin'&&$('adminPass').value==='nksurf123'){$('adminLogin').hidden=true;$('adminPanel').hidden=false;renderAdmin();}else $('loginError').textContent='Usuário ou senha incorretos.';};
  $('logoutBtn').onclick=()=>{$('adminPanel').hidden=true;$('adminLogin').hidden=false;$('adminPass').value='';};
  function renderAdmin(){if($('adminPanel').hidden)return;const runs=data.players.reduce((n,p)=>n+(p.runs||0),0),coins=data.players.reduce((n,p)=>n+(p.coins||0),0),best=Math.max(0,...data.players.map(p=>p.best||0));$('adminPlayers').textContent=data.players.length;$('adminRuns').textContent=runs;$('adminCoins').textContent=coins;$('adminBest').textContent=best;
    $('playersTable').innerHTML=data.players.map(p=>`<tr><td><b>${esc(p.name)}</b></td><td>${p.coins||0}</td><td>${p.best||0}</td><td><button data-edit="${p.id}">Editar</button> <button data-del="${p.id}">Excluir</button></td></tr>`).join('');
    $('playersTable').querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{const p=data.players.find(x=>x.id===Number(b.dataset.edit));const name=prompt('Nome do jogador:',p.name);if(name===null)return;const coins=prompt('Saldo de moedas:',p.coins);if(coins===null)return;p.name=name.trim()||p.name;p.coins=Math.max(0,Number(coins)||0);save();updateHeader();renderAdmin();});
    $('playersTable').querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{if(data.players.length===1){alert('Mantenha pelo menos um jogador.');return;}if(confirm('Excluir este jogador?')){data.players=data.players.filter(p=>p.id!==Number(b.dataset.del));if(data.currentPlayer===Number(b.dataset.del))data.currentPlayer=data.players[0].id;save();updateHeader();renderAdmin();}});
    $('gameTitle').value=data.settings.title;$('coinMultiplier').value=data.settings.multiplier;}
  $('addPlayerBtn').onclick=()=>{const name=prompt('Nome do novo jogador:');if(!name?.trim())return;data.players.push({id:Date.now(),name:name.trim(),coins:0,best:0,runs:0});save();renderAdmin();};
  $('saveSettings').onclick=()=>{data.settings.title=$('gameTitle').value.trim()||'NK SURF';data.settings.multiplier=Math.max(1,Math.min(10,Number($('coinMultiplier').value)||1));save();alert('Configurações salvas neste dispositivo.');};
})();