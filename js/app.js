/* ===================== 巡天星眸 · 交互逻辑 ===================== */

const SECTIONS = ['s1','s2','s3','s4'];
let currentIdx = 0;

/* ---------- 导航：点击跳转式分页（非连续滚动） ---------- */
function activateSlide(idx){
  idx = Math.max(0, Math.min(SECTIONS.length-1, idx));
  currentIdx = idx;
  SECTIONS.forEach((id,i)=>{
    const el = document.getElementById(id);
    el.classList.toggle('active', i===idx);
    if(i===idx) el.scrollTop = 0;
  });
  document.getElementById('progress-bar').style.width = ((idx+1)/SECTIONS.length*100)+'%';
  updateNavActive(idx);
  if(typeof window.onAiChapterChange === 'function') window.onAiChapterChange(idx);
  requestAnimationFrame(()=>{
    revealCheck();
    // 以下组件在被隐藏（display:none）时尺寸为 0，切换到对应页面时需重新计算尺寸
    if(idx===0 && typeof window.__starResize==='function') window.__starResize();
    if(idx===1 && typeof mainChart!=='undefined' && mainChart) mainChart.resize();
    if(idx===2 && typeof switchSubpage==='function') switchSubpage(currentSub);
  });
}
function goTo(idx){ activateSlide(idx); }
window.goTo = goTo;

function updateNavActive(idx){
  document.querySelectorAll('#topnav li a').forEach(a=>a.classList.toggle('active', +a.dataset.idx===idx));
  document.querySelectorAll('#dotnav button').forEach(b=>b.classList.toggle('active', +b.dataset.idx===idx));
  document.getElementById('topnav').classList.toggle('cover-mode', idx===0);
  document.getElementById('topcounter').textContent = String(idx+1).padStart(2,'0')+' / 04';
  document.getElementById('prevBtn').disabled = idx===0;
  document.getElementById('nextBtn').disabled = idx===SECTIONS.length-1;
}

/* ---------- 全屏切换 ---------- */
const fsBtn = document.getElementById('fsBtn');
if(fsBtn){
  fsBtn.addEventListener('click', ()=>{
    if(document.fullscreenElement){ document.exitFullscreen().catch(()=>{}); }
    else { document.documentElement.requestFullscreen().catch(()=>{}); }
  });
  document.addEventListener('fullscreenchange', ()=>{
    fsBtn.textContent = document.fullscreenElement ? '⛶ 退出全屏' : '⛶ 全屏';
  });
}

document.querySelectorAll('#topnav li a').forEach(a=>{
  a.addEventListener('click', e=>{ e.preventDefault(); goTo(+a.dataset.idx); });
});
document.querySelectorAll('#dotnav button').forEach(b=>{
  b.addEventListener('click', ()=> goTo(+b.dataset.idx));
});
document.getElementById('prevBtn').addEventListener('click', ()=>goTo(currentIdx-1));
document.getElementById('nextBtn').addEventListener('click', ()=>goTo(currentIdx+1));

window.addEventListener('keydown', e=>{
  const t = e.target;
  if(t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
  if(['ArrowDown','PageDown'].includes(e.key)){ e.preventDefault(); goTo(currentIdx+1); }
  if(['ArrowUp','PageUp'].includes(e.key)){ e.preventDefault(); goTo(currentIdx-1); }
  if(currentIdx===2 && (e.key==='ArrowLeft' || e.key==='ArrowRight')){
    if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    e.preventDefault();
    switchSubpage(currentSub + (e.key==='ArrowRight' ? 1 : -1));
  }
});

/* ---------- 当前页内容淡入 ---------- */
const revealEls = ()=>document.querySelectorAll('.reveal, .flow-step, .flow-arrow');
function revealCheck(){
  const h = window.innerHeight;
  revealEls().forEach(el=>{
    const r = el.getBoundingClientRect();
    if(r.top < h*0.88 && r.bottom > 0) el.classList.add('in');
  });
}
window.addEventListener('resize', revealCheck);

/* ---------- 数字滚动统计 ---------- */
function animateCount(el){
  const target = +el.dataset.count;
  const span = el.querySelector('.cnum');
  const dur = 1200, start = performance.now();
  function step(now){
    const p = Math.min(1,(now-start)/dur);
    const eased = 1-Math.pow(1-p,3);
    span.textContent = Math.round(target*eased).toLocaleString('zh-CN');
    if(p<1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}
const statObserver = new IntersectionObserver(entries=>{
  entries.forEach(en=>{
    if(en.isIntersecting){ animateCount(en.target); statObserver.unobserve(en.target); }
  });
},{threshold:.4});
document.querySelectorAll('.stat-card[data-count]').forEach(c=>statObserver.observe(c));

/* ---------- 动态星空背景（封面）：闪烁 + 缓慢上浮 + 偶发流星 ---------- */
(function starfield(){
  const canvas = document.getElementById('starCanvas');
  if(!canvas) return;
  const ctx = canvas.getContext('2d');
  const COLORS = ['255,255,255','255,255,255','255,255,255','180,210,255','255,226,170'];
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w=0,h=0,stars=[],shooting=null,nextShoot=performance.now()+1500;
  function resize(){
    const rect = canvas.parentElement.getBoundingClientRect();
    if(rect.width<2 || rect.height<2) return; // 封面隐藏时尺寸为 0，跳过
    w = Math.round(rect.width); h = Math.round(rect.height);
    const dpr = Math.min(window.devicePixelRatio||1, 2);
    canvas.width = Math.round(w*dpr); canvas.height = Math.round(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const count = Math.min(320, Math.max(90, Math.round(w*h/9000)));
    stars = Array.from({length:count},()=>({
      x:Math.random()*w, y:Math.random()*h,
      r:Math.random()*1.3+.25,
      tw:Math.random()*Math.PI*2, speed:Math.random()*.025+.006,
      vy:Math.random()*.12+.02,
      c:COLORS[Math.floor(Math.random()*COLORS.length)],
      bright:.35+Math.random()*.65
    }));
  }
  window.__starResize = resize;
  function spawnShoot(){
    const fromLeft = Math.random()<.5;
    shooting = {
      x: fromLeft ? Math.random()*w*.3 : w*.4+Math.random()*w*.6,
      y: Math.random()*h*.45,
      vx: (fromLeft?1:-1)*(4+Math.random()*3),
      vy: 2+Math.random()*1.8,
      life: 1
    };
  }
  function draw(t){
    requestAnimationFrame(draw);
    if(w<2 || h<2) return;
    ctx.clearRect(0,0,w,h);
    stars.forEach(s=>{
      if(!reduce){
        s.y -= s.vy;
        if(s.y < -2){ s.y = h+2; s.x = Math.random()*w; }
      }
      const a = s.bright*(.35+.65*Math.abs(Math.sin(s.tw + t*s.speed)));
      ctx.beginPath();
      ctx.fillStyle = `rgba(${s.c},${a})`;
      ctx.arc(s.x,s.y,s.r,0,Math.PI*2);
      ctx.fill();
    });
    if(!reduce){
      if(!shooting && t > nextShoot){ spawnShoot(); nextShoot = t + 3500 + Math.random()*6000; }
      if(shooting){
        const sh = shooting;
        sh.x += sh.vx; sh.y += sh.vy; sh.life -= .018;
        if(sh.life<=0 || sh.y>h+40 || sh.x<-40 || sh.x>w+40) shooting = null;
        else{
          const tailX = sh.x - sh.vx*14, tailY = sh.y - sh.vy*14;
          const g = ctx.createLinearGradient(sh.x,sh.y,tailX,tailY);
          g.addColorStop(0,`rgba(255,255,255,${.9*sh.life})`);
          g.addColorStop(1,'rgba(255,255,255,0)');
          ctx.strokeStyle = g; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(sh.x,sh.y); ctx.lineTo(tailX,tailY); ctx.stroke();
        }
      }
    }
  }
  window.addEventListener('resize', resize);
  resize(); requestAnimationFrame(draw);
})();

/* ---------- 封面背景轻微鼠标视差（仅封面页，静止动效偏好下关闭） ---------- */
(function coverParallax(){
  const bg = document.querySelector('#s1 .cover-bg');
  if(!bg || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  let raf = 0, tx = 0, ty = 0;
  window.addEventListener('mousemove', e=>{
    if(typeof currentIdx !== 'undefined' && currentIdx !== 0) return;
    tx = (e.clientX / window.innerWidth - .5) * -12;
    ty = (e.clientY / window.innerHeight - .5) * -8;
    if(!raf) raf = requestAnimationFrame(()=>{
      raf = 0;
      bg.style.setProperty('--px', tx.toFixed(1) + 'px');
      bg.style.setProperty('--py', ty.toFixed(1) + 'px');
    });
  });
})();

/* ---------- 真实 SDSS DR18 光谱（观测帧，来自 js/spectrum-data.js） ----------
   Plate 1678 / Fiber 425 / MJD 53433，z=0.04027193，GALAXY / STARBURST。
   曲线是真实观测像素，未做任何随机合成；滑块只做红移坐标变换
   x = λ_obs × (1+z)/(1+z_obs)，流量保持观测值。 */
const SDSS_SPEC = window.SDSS_SPECTRUM || null;
const SDSS_Z = SDSS_SPEC ? SDSS_SPEC.z : 0.04027193;
let currentZ = SDSS_Z;

/* 该光谱中实测到的主要发射线（静止波长 Å，物理常数） */
const LINES = [
  {name:'OII',   rest:3727, color:'#2563EB'},
  {name:'NeIII', rest:3869, color:'#64748B'},
  {name:'Hδ',    rest:4102, color:'#64748B'},
  {name:'Hγ',    rest:4340, color:'#3B82F6'},
  {name:'Hβ',    rest:4861, color:'#3B82F6'},
  {name:'OIII',  rest:4959, color:'#8B5CF6'},
  {name:'OIII',  rest:5007, color:'#8B5CF6'},
  {name:'OI',    rest:6300, color:'#64748B'},
  {name:'Hα',    rest:6563, color:'#EF4444'},
  {name:'NII',   rest:6548, color:'#F59E0B'},
  {name:'SII',   rest:6717, color:'#FF9500'}
];
function buildSpectrum(z){
  z = z===undefined ? currentZ : z;
  if(!SDSS_SPEC) return [];
  const scale = (1+z)/(1+SDSS_SPEC.z);
  return SDSS_SPEC.points.map(p=>({x:p[0]*scale, y:p[1]}));
}
let SPECTRUM_DATA = buildSpectrum();

function peakMarkers(z, data){
  z = z===undefined ? currentZ : z;
  data = data || SPECTRUM_DATA;
  return LINES.map(l=>{
    const obs = l.rest*(1+z);
    const win = 6*(1+z);
    let peak = null;
    for(const p of data){
      if(Math.abs(p.x-obs)>win) continue;
      if(!peak || p.y>peak.y) peak = p;
    }
    if(!peak) peak = data.reduce((a,b)=>Math.abs(b.x-obs)<Math.abs(a.x-obs)?b:a);
    return {x:peak.x, y:peak.y, name:l.name, color:l.color};
  });
}

let mainChart, linkChart;
function initSpectrumChart(){
  const ctx = document.getElementById('spectrumChart');
  if(!ctx || !window.Chart) return;
  const markers = peakMarkers();
  mainChart = new Chart(ctx, {
    type:'line',
    data:{
      datasets:[
        {label:'流量 Flux', data:SPECTRUM_DATA, borderColor:'rgba(125,170,245,.85)', backgroundColor:'rgba(59,130,246,.10)',
         fill:true, borderWidth:1.6, pointRadius:0, pointHitRadius:0, tension:.15, parsing:false},
        {label:'发射线峰值', data:markers, type:'scatter', showLine:false,
         pointRadius:4, pointHoverRadius:6,
         backgroundColor:'#F59E0B', borderColor:'#F59E0B',
         pointBackgroundColor: markers.map(m=>m.color),
         pointBorderColor:'#fff', pointBorderWidth:1, parsing:false}
      ]
    },
    options:{
      responsive:true, maintainAspectRatio:false,
      interaction:{mode:'nearest', intersect:true},
      plugins:{
        legend:{display:true, position:'bottom', labels:{boxWidth:10, font:{size:10}}},
        tooltip:{callbacks:{
          title:(items)=> items.length ? `λ = ${Number(items[0].parsed.x).toFixed(1)} Å` : '',
          label:(c)=>{
          if(c.dataset.label==='发射线峰值'){
            const m = mainChart.data.datasets[1].data[c.dataIndex];
            return `${m.name}  λ=${m.x.toFixed(0)}Å`;
          }
          return `流量 ${c.parsed.y.toFixed(1)} ×10⁻¹⁷`;
        }}}
      },
      scales:{
        x:{type:'linear', title:{display:true,text:'观测波长 Wavelength (Å)',font:{size:11}}, ticks:{font:{size:10}, maxTicksLimit:8}},
        /* 纵轴用对数刻度：Hα 峰值约为连续谱的 25 倍，线性刻度下弱发射线全部贴在底部；
           数据本身仍是 SDSS 真实观测流量，未做任何缩放 */
        y:{type:'logarithmic', min:45, max:2200,
           /* 标题只放刻度名；完整单位 10⁻¹⁷ erg s⁻¹ cm⁻² Å⁻¹ 放在图表下方说明里，避免小屏被裁 */
           title:{display:true,text:'流量 Flux（对数）',font:{size:10}},
           ticks:{font:{size:10}, callback:v=>[50,100,200,500,1000,2000].includes(v)?v:null}}
      }
    }
  });
}

function updateSpectrumZ(z){
  currentZ = z;
  SPECTRUM_DATA = buildSpectrum(z);
  const markers = peakMarkers(z, SPECTRUM_DATA);
  if(mainChart){
    mainChart.data.datasets[0].data = SPECTRUM_DATA;
    mainChart.data.datasets[1].data = markers;
    mainChart.data.datasets[1].pointBackgroundColor = markers.map(m=>m.color);
    mainChart.update('none');
  }
  const zValEl = document.getElementById('zVal');
  const zSpeedEl = document.getElementById('zSpeed');
  if(zValEl) zValEl.textContent = z.toFixed(4);
  const isOrig = Math.abs(z - SDSS_Z) < 1e-6;
  if(zSpeedEl) zSpeedEl.textContent = isOrig
    ? `SDSS 实测红移 z = ${SDSS_Z.toFixed(5)}（原始观测）`
    : `假设红移 z=${z.toFixed(4)}，v≈${Math.round(z*299792).toLocaleString('zh-CN')} km/s（v=cz）`;
}
function initZSlider(){
  const slider = document.getElementById('zSlider');
  if(!slider){
    updateSpectrumZ(currentZ);
    return;
  }
  slider.value = String(SDSS_Z);
  let raf = 0;
  const paint = ()=>{
    raf = 0;
    updateSpectrumZ(parseFloat(slider.value));
  };
  slider.addEventListener('input', ()=>{
    if(!raf) raf = requestAnimationFrame(paint);
  });
  updateSpectrumZ(SDSS_Z);
}


/* ---------- 多模态联动：第二张光谱 + 图像区域高亮 ---------- */
const REGION_MAP = {
  'OII (外盘)':   {left:8, top:8,  width:84, height:84, cap:'OII 3727Å · 外侧旋臂电离气体，恒星形成活跃区'},
  'Hβ/OIII (中盘)':{left:26, top:22, width:48, height:48, cap:'Hβ/OIII · 核球周边区域，年轻星团与电离气体'},
  'Hα/NII/SII (核区)':{left:40, top:36, width:20, height:20, cap:'Hα / NII / SII · 星系核区，强电离气体示踪核活动'}
};
const LINK_GROUPS = [
  {label:'OII (外盘)',       rest:[3727]},
  {label:'Hβ/OIII (中盘)',    rest:[4861, 4959, 5007]},
  {label:'Hα/NII/SII (核区)', rest:[6563, 6548, 6717]}
];
/* 在每条线的观测波长窗口内取实测最强像素，圆圈直接落在峰顶 */
function linkGroupPoints(){
  return LINK_GROUPS.map(g=>{
    const win = 6*(1+currentZ);
    let best = null;
    for(const rest of g.rest){
      const obs = rest*(1+currentZ);
      for(const p of SPECTRUM_DATA){
        if(Math.abs(p.x-obs) > win) continue;
        if(!best || p.y > best.y) best = p;
      }
    }
    if(!best){
      const obs = g.rest[0]*(1+currentZ);
      best = SPECTRUM_DATA.reduce((a,b)=>Math.abs(b.x-obs)<Math.abs(a.x-obs)?b:a);
    }
    return {x:best.x, y:best.y, label:g.label};
  });
}
function initLinkChart(){
  const ctx = document.getElementById('linkSpectrum');
  if(!ctx || !window.Chart) return;
  const groupPoints = linkGroupPoints();
  linkChart = new Chart(ctx, {
    type:'line',
    data:{datasets:[
      {label:'流量', data:SPECTRUM_DATA, borderColor:'#1A2332', backgroundColor:'rgba(139,92,246,.06)',
       fill:true, borderWidth:1.2, pointRadius:0, pointHitRadius:0, tension:.15, parsing:false},
      {label:'可点击波峰', data:groupPoints, type:'scatter', showLine:false,
       pointRadius:7, pointHoverRadius:10, pointBackgroundColor:'#F59E0B', pointBorderColor:'#fff', pointBorderWidth:2, parsing:false}
    ]},
    options:{
      responsive:true, maintainAspectRatio:false,
      plugins:{legend:{display:false}, tooltip:{callbacks:{label:c=> c.dataset.label==='可点击波峰' ? groupPoints[c.dataIndex].label : ''}}},
      scales:{x:{type:'linear', ticks:{font:{size:10}}}, y:{display:false}},
      onClick:(evt, elements)=>{
        const pts = linkChart.getElementsAtEventForMode(evt,'nearest',{intersect:true},true);
        if(!pts.length) return;
        const p = pts[0];
        if(p.datasetIndex!==1) return;
        const label = groupPoints[p.index].label;
        showRegion(label);
      }
    }
  });
}
function showRegion(label){
  const r = REGION_MAP[label];
  const box = document.getElementById('regionBox');
  const cap = document.getElementById('regionCaption');
  box.style.left = r.left+'%'; box.style.top = r.top+'%';
  box.style.width = r.width+'%'; box.style.height = r.height+'%';
  box.classList.add('show');
  cap.textContent = r.cap; cap.style.display='block';
  document.getElementById('peakHint').textContent = '当前联动：'+label+' → '+r.cap;
}

/* ---------- 技术架构：点击展开 ---------- */
document.querySelectorAll('.arch-step').forEach(step=>{
  step.querySelector('.body').addEventListener('click', ()=>{
    step.classList.toggle('open');
  });
});

/* ---------- 科学产出卡片展开 ---------- */
function toggleCard(el){
  const wasOpen = el.classList.contains('open');
  document.querySelectorAll('.output-card').forEach(c=>c.classList.remove('open'));
  if(!wasOpen) el.classList.add('open');
}
window.toggleCard = toggleCard;

/* ---------- 科学产出：页内子页签 ---------- */
let currentSub = 0;
function switchSubpage(n){
  n = Math.max(0, Math.min(3, n));
  currentSub = n;
  document.querySelectorAll('#s3Subnav .subnav-btn').forEach(b=>b.classList.toggle('active', +b.dataset.sub===n));
  document.querySelectorAll('#s3 .subpage').forEach(p=>p.classList.toggle('active', +p.dataset.sub===n));
  const slide = document.getElementById('s3');
  if(slide) slide.scrollTop = 0;
  requestAnimationFrame(()=>{
    // 隐藏容器中初始化的图表 / 3D / 天空图尺寸为 0，显示后需重新计算
    if(typeof linkChart!=='undefined' && linkChart) linkChart.resize();
    if(n===3){
      if(typeof requestAladinInit==='function') requestAladinInit();
      if(typeof aladinInstance!=='undefined' && aladinInstance && typeof aladinInstance.handleResize==='function'){
        try{ aladinInstance.handleResize(); }catch(e){}
      }
      if(typeof initLCChart==='function'){ if(lcChart) lcChart.resize(); else setTimeout(initLCChart, 60); }
      if(typeof replayLC==='function') replayLC();
    }
    if(n!==3 && typeof stopLCAnim==='function') stopLCAnim();
    window.dispatchEvent(new Event('resize'));
  });
}
window.switchSubpage = switchSubpage;
document.querySelectorAll('#s3Subnav .subnav-btn').forEach(b=>{
  b.addEventListener('click', ()=>switchSubpage(+b.dataset.sub));
});
document.querySelectorAll('#s3 .exp-card.jump').forEach(c=>{
  c.addEventListener('click', ()=>switchSubpage(+c.dataset.sub));
});

/* ---------- 异常检测：光变曲线（模拟示意，可交互） ---------- */
let lcChart = null;
function lcSeries(kind){
  const xs = [], ys = [], anomaly = [];
  for(let i=0;i<60;i++){
    xs.push(i);
    let v = 1;
    if(kind==='normal')      v = 1 + 0.12*Math.sin(i*2*Math.PI/20) + 0.02*Math.sin(i*7.3);
    else if(kind==='steady') v = 1 + 0.03*Math.sin(i*13.7) + 0.02*Math.cos(i*5.1);
    else {
      v = 1 + 0.025*Math.sin(i*11.1) + 0.02*Math.cos(i*4.7);
      if(i>=38 && i<=43){ v += 0.9*Math.exp(-Math.abs(i-39.6)/1.6); }
      if(i>=38 && i<=41) anomaly.push(i);
    }
    ys.push(+v.toFixed(3));
  }
  return {xs, ys, anomaly};
}
const LC_VERDICT = {
  normal:'聚类结果：光变形态与同组变星一致（周期约 20 个历元），判定为<b>普通脉动变星</b>，非离群。',
  steady:'聚类结果：亮度长期平稳、仅在测量误差范围内波动，判定为<b>普通稳定源</b>，非离群。',
  anomaly:'检测结果：亮度在约 4 个历元内突增并快速衰减，与同类样本形态偏离显著，判定为<b>离群异常天体</b>（新星 / 耀发候选），自动预警。'
};
function initLCChart(){
  if(lcChart) return;
  const ctx = document.getElementById('anomalyLC');
  if(!ctx || !window.Chart) return;
  const initial = lcSeries('normal');
  lcChart = new Chart(ctx, {
    type:'line',
    data:{
      datasets:[
        {label:'相对亮度', data:initial.xs.map((x,i)=>({x, y:initial.ys[i]})),
         borderColor:'#3B82F6', backgroundColor:'rgba(59,130,246,.08)', fill:true,
         borderWidth:1.6, tension:.25, pointRadius:initial.xs.map(()=>2.5),
         pointHoverRadius:5, pointBackgroundColor:'#3B82F6', pointBorderColor:'#fff', pointBorderWidth:1}
      ]
    },
    options:{
      responsive:true, maintainAspectRatio:false,
      onClick:ev=>ev.stopPropagation(),
      interaction:{mode:'nearest', intersect:false},
      plugins:{
        legend:{display:false},
        tooltip:{callbacks:{label:c=>`历元 ${c.parsed.x} · 相对亮度 ${(+c.parsed.y).toFixed(3)}`}}
      },
      scales:{
        x:{type:'linear', title:{display:true, text:'观测历元（示意）', font:{size:10}}, ticks:{font:{size:9}, maxTicksLimit:8}},
        y:{title:{display:true, text:'相对亮度', font:{size:10}}, ticks:{font:{size:9}}, suggestedMin:0.8, suggestedMax:2.0}
      }
    }
  });
  ctx.parentElement.addEventListener('click', ev=>ev.stopPropagation());
  document.querySelectorAll('.lc-tab').forEach(btn=>{
    btn.addEventListener('click', ev=>{
      ev.stopPropagation();
      setLC(btn.dataset.lc, btn);
    });
  });
  setLC('normal', document.querySelector('.lc-tab.active'));
}
function setLC(kind, btn){
  if(!lcChart) return;
  lcKind = kind;
  const s = lcSeries(kind);
  document.querySelectorAll('.lc-tab').forEach(b=>b.classList.toggle('active', b===btn));
  const ds = lcChart.data.datasets[0];
  ds.borderColor = kind==='anomaly' ? '#8B5CF6' : '#3B82F6';
  ds.backgroundColor = kind==='anomaly' ? 'rgba(139,92,246,.08)' : 'rgba(59,130,246,.08)';
  stopLCAnim();
  const v = document.getElementById('lcVerdict');
  if(v) v.innerHTML = '<span style="color:var(--text-mute)">📡 增量接收观测数据中…（逐历元绘制光变曲线）</span>';
  const total = s.xs.length;
  const t0 = performance.now();
  const DUR = 1600;
  const paint = n=>{
    ds.data = s.xs.slice(0,n).map((x,i)=>({x, y:s.ys[i]}));
    ds.pointRadius = s.xs.slice(0,n).map(i=> s.anomaly.includes(i) ? 6 : 2.5);
    ds.pointBackgroundColor = s.xs.slice(0,n).map(i=> s.anomaly.includes(i) ? '#EF4444' : (kind==='anomaly' ? '#A78BFA' : '#60A5FA'));
    lcChart.update('none');
  };
  const step = now=>{
    const p = Math.min(1, (now - t0)/DUR);
    paint(Math.max(2, Math.round(total*p)));
    if(p < 1){ lcAnimRaf = requestAnimationFrame(step); }
    else {
      lcAnimRaf = 0;
      if(v) v.innerHTML = LC_VERDICT[kind];
      if(kind==='anomaly') startLCPulse(s);
    }
  };
  paint(2);
  lcAnimRaf = requestAnimationFrame(step);
}
let lcAnimRaf = 0, lcPulseTimer = 0, lcKind = 'normal';
function stopLCAnim(){
  if(lcAnimRaf){ cancelAnimationFrame(lcAnimRaf); lcAnimRaf = 0; }
  if(lcPulseTimer){ clearInterval(lcPulseTimer); lcPulseTimer = 0; }
}
function replayLC(){
  if(!lcChart) return;
  setLC(lcKind, document.querySelector('.lc-tab.active'));
}
function startLCPulse(s){
  let on = false;
  lcPulseTimer = setInterval(()=>{
    if(!lcChart || !document.getElementById('anomalyLC').offsetParent) return;
    on = !on;
    const ds = lcChart.data.datasets[0];
    ds.pointRadius = s.xs.map(i=> s.anomaly.includes(i) ? (on ? 9 : 5) : 2.5);
    lcChart.update('none');
  }, 620);
}
window.stopLCAnim = stopLCAnim;
window.replayLC = replayLC;
function exportLCCsv(){
  const s = lcSeries(lcKind);
  const kindName = {normal:'普通脉动变星', steady:'普通稳定源', anomaly:'离群异常天体'}[lcKind] || lcKind;
  const lines = [`# 巡天星眸 · 光变曲线（${kindName}）· 模拟示意数据，非真实观测`, '观测历元,相对亮度,异常标记'];
  s.xs.forEach((x,i)=>lines.push(`${x},${s.ys[i]},${s.anomaly.includes(x)?'异常点':''}`));
  const blob = new Blob(['﻿'+lines.join('\n')], {type:'text/csv;charset=utf-8'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `巡天星眸_光变曲线_${kindName}.csv`;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href), 800);
}
window.exportLCCsv = exportLCCsv;

/* ---------- 跨波段匹配 ---------- */
const XBAND_OBJECTS = {
  cena:{
    name:'半人马座 A（NGC 5128）',
    a:{band:'光学', label:'光学 · ESO VLT / FORS2', cap:'恒星与尘埃带剪影', src:'assets/img/optical_cena.jpg'},
    b:{band:'射电', label:'射电 · NRAO VLA', cap:'同步辐射喷流与射电瓣', src:'assets/img/radio_cena.jpg'},
    note:'半人马座 A 的射电喷流沿垂直于尘埃盘的方向延伸，在光学影像里几乎不可见——同一片天区，两个波段记录的是完全不同的物理过程。'
  },
  orion:{
    name:'猎户座大星云（M42）',
    a:{band:'光学', label:'光学 · NASA / ESA Hubble', cap:'Hα 发射与尘埃暗带', src:'assets/img/archive/orion_nebula.jpg'},
    b:{band:'红外', label:'红外 · ESO VISTA', cap:'穿透尘埃的年轻恒星', src:'assets/img/infrared_orion.jpg'},
    note:'光学影像中被尘埃遮住的恒星形成区，在红外波段被穿透显现——跨波段匹配让被遮挡的年轻恒星"现形"。'
  }
};
const XBAND_S = 240;          // 特征图分辨率
const XBAND_PATCH = 32;       // NCC 切片边长
const xbandFeatCache = {};
let xbandActive = null;

function xbandLoadGray(url){
  return new Promise(resolve=>{
    const img = new Image();
    img.onload = ()=>{
      const S = XBAND_S;
      const cv = document.createElement('canvas'); cv.width = S; cv.height = S;
      const ctx = cv.getContext('2d', {willReadFrequently:true});
      // 与面板 object-fit:cover 一致：取原图中心正方形
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      const sx = (img.naturalWidth - side) / 2, sy = (img.naturalHeight - side) / 2;
      ctx.drawImage(img, sx, sy, side, side, 0, 0, S, S);
      let px;
      try{ px = ctx.getImageData(0, 0, S, S).data; }
      catch(e){ resolve(null); return; }
      const gray = new Float32Array(S * S);
      let max = 0;
      for(let i=0;i<S*S;i++){
        const v = 0.299*px[i*4] + 0.587*px[i*4+1] + 0.114*px[i*4+2];
        gray[i] = v;
        if(v > max) max = v;
      }
      // 最亮 10% 以内的像素质心 ≈ 天体核心亮斑
      const thr = Math.max(12, max * 0.9);
      let cx = 0, cy = 0, n = 0;
      for(let y=0;y<S;y++)for(let x=0;x<S;x++){
        if(gray[y*S+x] >= thr){ cx += x; cy += y; n++; }
      }
      const cen = n ? {x:(cx/n + 0.5)/S, y:(cy/n + 0.5)/S} : {x:0.5, y:0.5};
      resolve({gray, cen});
    };
    img.onerror = ()=>resolve(null);
    img.src = url;
  });
}

function xbandPatch(gray, nx, ny, size){
  const S = XBAND_S, half = size/2;
  const cx = Math.min(S-half-1, Math.max(half, nx*S));
  const cy = Math.min(S-half-1, Math.max(half, ny*S));
  const out = new Float32Array(size*size);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const px = Math.min(S-1, Math.round(cx-half+x));
    const py = Math.min(S-1, Math.round(cy-half+y));
    out[y*size+x] = gray[py*S+px];
  }
  return out;
}

function xbandNCC(p, q){
  const n = p.length;
  let mp = 0, mq = 0;
  for(let i=0;i<n;i++){ mp += p[i]; mq += q[i]; }
  mp /= n; mq /= n;
  let num = 0, dp = 0, dq = 0;
  for(let i=0;i<n;i++){
    const a = p[i]-mp, b = q[i]-mq;
    num += a*b; dp += a*a; dq += b*b;
  }
  if(dp < 1e-6 || dq < 1e-6) return 0;
  return num / Math.sqrt(dp*dq);
}

function xbandMean(arr){
  let s = 0;
  for(let i=0;i<arr.length;i++) s += arr[i];
  return s / arr.length;
}

function xbandPlace(boxId, nx, ny, tag){
  const box = document.getElementById(boxId);
  const w = 0.2;
  box.style.left = ((nx-w/2)*100).toFixed(2) + '%';
  box.style.top = ((ny-w/2)*100).toFixed(2) + '%';
  box.style.width = (w*100) + '%';
  box.style.height = (w*100) + '%';
  let tagEl = box.querySelector('span');
  if(!tagEl){ tagEl = document.createElement('span'); box.appendChild(tagEl); }
  tagEl.textContent = tag;
  box.classList.add('show');
}

async function xbandSelect(key){
  const o = XBAND_OBJECTS[key];
  document.querySelectorAll('.xband-obj').forEach(b=>b.classList.toggle('active', b.dataset.obj === key));
  document.getElementById('xbandImgA').src = o.a.src;
  document.getElementById('xbandImgB').src = o.b.src;
  document.getElementById('xbandLblA').textContent = o.a.label;
  document.getElementById('xbandLblB').textContent = o.b.label;
  document.getElementById('xbandCapA').textContent = o.a.cap;
  document.getElementById('xbandCapB').textContent = o.b.cap;
  document.getElementById('xbandBoxA').classList.remove('show');
  document.getElementById('xbandBoxB').classList.remove('show');
  document.getElementById('xbandResult').innerHTML =
    '<span class="xr-idle">👆 点击任意一张图像中的区域，开始跨波段匹配</span>';
  xbandActive = null;
  if(!xbandFeatCache[key]){
    xbandFeatCache[key] = Promise.all([xbandLoadGray(o.a.src), xbandLoadGray(o.b.src)])
      .then(([a, b])=>({a, b}));
  }
  const feats = await xbandFeatCache[key];
  if(document.querySelector('.xband-obj.active').dataset.obj !== key) return;
  if(!feats.a || !feats.b){
    document.getElementById('xbandResult').innerHTML =
      '<span class="xr-idle">图像像素读取失败（可能受浏览器跨域限制），请刷新重试</span>';
    return;
  }
  xbandActive = {key, a:feats.a, b:feats.b};
}
window.xbandSelect = xbandSelect;

document.querySelectorAll('.xband-obj').forEach(btn=>{
  btn.addEventListener('click', ()=>xbandSelect(btn.dataset.obj));
});

function xbandClick(which, ev){
  if(!xbandActive) return;
  const r = ev.currentTarget.getBoundingClientRect();
  const nx = Math.max(0.1, Math.min(0.9, (ev.clientX - r.left) / r.width));
  const ny = Math.max(0.1, Math.min(0.9, (ev.clientY - r.top) / r.height));
  const other = which === 'a' ? 'b' : 'a';
  const fFrom = xbandActive[which], fTo = xbandActive[other];
  if(!fFrom || !fTo) return;
  // 以各自核心亮斑质心对齐后做相对位移映射
  const qx = Math.max(0.1, Math.min(0.9, fTo.cen.x + (nx - fFrom.cen.x)));
  const qy = Math.max(0.1, Math.min(0.9, fTo.cen.y + (ny - fFrom.cen.y)));
  xbandPlace(which === 'a' ? 'xbandBoxA' : 'xbandBoxB', nx, ny, '查询');
  xbandPlace(other === 'a' ? 'xbandBoxA' : 'xbandBoxB', qx, qy, '对应');
  const pFrom = xbandPatch(fFrom.gray, nx, ny, XBAND_PATCH);
  const pTo = xbandPatch(fTo.gray, qx, qy, XBAND_PATCH);
  const ncc = xbandNCC(pFrom, pTo);
  const bFrom = xbandMean(pFrom), bTo = xbandMean(pTo);
  const o = XBAND_OBJECTS[xbandActive.key];
  const bandFrom = which === 'a' ? o.a.band : o.b.band;
  const bandTo = which === 'a' ? o.b.band : o.a.band;
  let verdict, cls;
  if(ncc >= 0.7){ verdict = '结构高度一致：两波段在此区域呈现相似的亮度分布。'; cls = 'good'; }
  else if(ncc >= 0.4){ verdict = '中等对应：区域轮廓部分重合，但两波段的发光机制不同。'; cls = 'mid'; }
  else { verdict = '差异显著：同一片天区在两个波段呈现出非常不同的结构。'; cls = 'low'; }
  document.getElementById('xbandResult').innerHTML =
    `<div class="xr-head">🎯 ${o.name} · ${bandFrom} → ${bandTo}` +
    `<span class="xr-pos">点击 (${(nx*100).toFixed(0)}%, ${(ny*100).toFixed(0)}%) → 对应 (${(qx*100).toFixed(0)}%, ${(qy*100).toFixed(0)}%)</span></div>` +
    `<div class="xr-metrics"><span>切片平均亮度 <b>${bFrom.toFixed(0)}</b> → <b>${bTo.toFixed(0)}</b>（满值 255）</span>` +
    `<span>结构相关度 NCC <b class="xband-ncc ${cls}">${ncc.toFixed(2)}</b></span></div>` +
    `<p class="xr-verdict">${verdict}</p>` +
    `<p class="xr-note2">${o.note}</p>`;
}

document.getElementById('xbandWrapA').addEventListener('click', ev=>xbandClick('a', ev));
document.getElementById('xbandWrapB').addEventListener('click', ev=>xbandClick('b', ev));
xbandSelect('cena');

/* ---------- 以图搜图 gallery ---------- */
const GALLERY_ITEMS = [
  {src:'assets/img/spiral_ngc1365.jpg', tag:'棒旋星系', name:'NGC 1365'},
  {src:'assets/img/barred_ngc1300.jpg', tag:'棒旋星系', name:'NGC 1300'},
  {src:'assets/img/elliptical_ngc1316.jpg', tag:'椭圆星系', name:'NGC 1316'},
  {src:'assets/img/merging_antennae.jpg', tag:'并合星系', name:'触须星系'},
  {src:'assets/ppt/deepfield.jpeg', tag:'深场星系群', name:'Deep Field A'},
  {src:'assets/ppt/deepfield.jpeg', tag:'深场星系群', name:'Deep Field B'},
  {src:'assets/img/optical_cena.jpg', tag:'透镜星系', name:'半人马A'},
  {src:'assets/img/infrared_orion.jpg', tag:'恒星形成区', name:'猎户座大星云'}
];
const ZOOM_POS = ['20% 20%','70% 30%','30% 75%','65% 65%','50% 50%','10% 60%'];
let galleryFeatures = [];
let galleryFeaturesReady = false;
function buildGallery(){
  const wrap = document.getElementById('gallery');
  wrap.innerHTML='';
  GALLERY_ITEMS.forEach((it,i)=>{
    const div = document.createElement('div');
    div.className = 'gtile';
    div.dataset.idx = i;
    const isDeep = it.src.includes('deepfield');
    div.innerHTML = `<img src="${it.src}" style="${isDeep?`object-position:${ZOOM_POS[i%ZOOM_POS.length]};transform:scale(2.2)`:''}">
      <div class="tag">${it.tag}</div><div class="score"><span class="scoretext"></span><small>${it.name}</small></div>`;
    div.addEventListener('click', ()=>runImageSearch(i));
    wrap.appendChild(div);
  });
  // 预计算图库全部图像的真实颜色直方图特征（与形态相似检索同一算法）
  galleryFeatures = new Array(GALLERY_ITEMS.length).fill(null);
  let done = 0;
  GALLERY_ITEMS.forEach((it,i)=>{
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = ()=>{
      galleryFeatures[i] = getImageFeature(img);
      if(++done === GALLERY_ITEMS.length) galleryFeaturesReady = true;
    };
    img.onerror = ()=>{ if(++done === GALLERY_ITEMS.length) galleryFeaturesReady = true; };
    img.src = it.src;
  });
}
function runImageSearch(qIdx){
  const status = document.getElementById('searchStatus');
  const tiles = [...document.querySelectorAll('.gtile')];
  tiles.forEach(t=>{t.classList.remove('selected','show-score'); t.querySelector('.scoretext').textContent='';});
  const q = tiles.find(t=>+t.dataset.idx===qIdx);
  q.classList.add('selected');
  if(!galleryFeaturesReady || !galleryFeatures[qIdx]){
    status.textContent = '⏳ 正在计算查询图像的颜色直方图特征，请稍候…';
    const wait = setInterval(()=>{
      if(galleryFeaturesReady){ clearInterval(wait); runImageSearch(qIdx); }
    }, 150);
    return;
  }
  status.textContent = `查询图像：${GALLERY_ITEMS[qIdx].name} · 正在真实计算颜色直方图并比对图库…`;
  setTimeout(()=>{
    const t0 = performance.now();
    const scored = GALLERY_ITEMS.map((it,i)=>({
      i, score: i===qIdx ? 1 : (galleryFeatures[i] ? histIntersection(galleryFeatures[qIdx], galleryFeatures[i]) : 0)
    })).sort((a,b)=>b.score-a.score);
    const ms = Math.max(1, Math.round(performance.now()-t0));

    const wrap = document.getElementById('gallery');
    scored.forEach(s=>{
      const tile = tiles.find(t=>+t.dataset.idx===s.i);
      tile.querySelector('.scoretext').textContent = (s.score*100).toFixed(1)+'%';
      tile.classList.add('show-score');
      wrap.appendChild(tile);
    });
    status.textContent = `检索完成（真实颜色直方图）：以 ${GALLERY_ITEMS[qIdx].name} 为查询，按直方图交集相似度降序排列，耗时 ${ms}ms`;
  }, 150);
}

/* ---------- 全天空漫游：Aladin Lite ---------- */
let aladinInstance = null;
let AladinLib = null;
let aladinReady = false;
let aladinWantInit = false;
function createAladinInstance(){
  if(aladinInstance || !AladinLib) return;
  aladinInstance = AladinLib.aladin('#aladin-div', {survey:'P/DSS2/color', fov:30, target:'M 51', cooFrame:'ICRSd', showFullscreenControl:false, showProjectionControl:false, mode:'dark'});
  if(pendingSkyTarget){
    try{ aladinInstance.gotoObject(pendingSkyTarget); }catch(e){}
    pendingSkyTarget = null;
  }
}
function requestAladinInit(){
  aladinWantInit = true;
  if(aladinReady) createAladinInstance();
}
window.requestAladinInit = requestAladinInit;
function showSkyFallback(){
  const fallback = document.getElementById('skyFallback');
  const div = document.getElementById('aladin-div');
  const msg = document.getElementById('skyFallbackMsg');
  if(div) div.style.display='none';
  if(fallback) fallback.style.display='flex';
  if(msg && location.protocol === 'file:'){
    msg.textContent = '⚠️ 正在直接双击打开 HTML 文件，浏览器安全限制使实时星图组件无法加载。请双击「启动演示.bat」从本地服务启动后再看，实时星图即可正常显示。上图为真实 LAMOST Web 可视化终端截图作为参考';
  }
}
function initAladin(){
  const div = document.getElementById('aladin-div');
  const fallback = document.getElementById('skyFallback');
  let settled = false;
  if(location.protocol === 'file:'){
    showSkyFallback();
    return;
  }
  const timeout = setTimeout(()=>{
    if(!settled) showSkyFallback();
  }, 9000);
  /* 课堂电脑可能无外网：先做一次 3.5s 可达性探测，失败就直接用本地真实截图兜底，避免黑屏 */
  const reachable = new Promise(resolve=>{
    const ctrl = new AbortController();
    const t = setTimeout(()=>{ ctrl.abort(); resolve(false); }, 3500);
    fetch('https://alasky.cds.unistra.fr/', { mode:'no-cors', cache:'no-store', signal:ctrl.signal })
      .then(()=>{ clearTimeout(t); resolve(true); })
      .catch(()=>{ clearTimeout(t); resolve(false); });
  });
  reachable.then(ok=>{
    if(!ok){
      settled = true; clearTimeout(timeout);
      const msg = document.getElementById('skyFallbackMsg');
      if(msg) msg.textContent = '未检测到外网连接（或天文数据服务器不可达）— 上图为真实 LAMOST Web 可视化终端截图作为参考，不影响其他演示';
      showSkyFallback();
      return;
    }
    import('../assets/vendor/aladin/aladin.js?v=4')
      .then(mod=>{
        const A = mod.default || mod;
        return A.init.then(()=>{
          AladinLib = A;
          aladinReady = true;
          settled = true; clearTimeout(timeout);
          if(aladinWantInit) createAladinInstance();
        });
      })
      .catch(err=>{
        console.warn('Aladin Lite 加载失败，使用静态截图兜底', err);
        showSkyFallback();
      });
  });
}
/* 常见演示天体的真实 J2000 坐标（赤经/赤纬，单位：度），供 Sesame 联机解析不可用时直接定位 */
const SKY_CATALOG = {
  m1:[83.6331,22.0145], crab:[83.6331,22.0145],
  m31:[10.6847,41.2691], andromeda:[10.6847,41.2691],
  m33:[23.4621,30.6599],
  m42:[83.8221,-5.3911], orion:[83.8221,-5.3911],
  m45:[56.75,24.1167],
  m51:[202.4696,47.1952], whirlpool:[202.4696,47.1952],
  m87:[187.7059,12.3911], m104:[189.9976,-11.6231], m101:[210.8024,54.3490],
  m16:[274.7000,-13.8067], m17:[275.1963,-16.1715],
  ngc1365:[53.4015,-36.1404], ngc1300:[49.9208,-19.4111], ngc1316:[50.6740,-37.2083],
  ngc5128:[201.3651,-43.0191], ngc4038:[180.4709,-18.8675],
  sgra:[266.4168,-29.0078], 'sgr a*':[266.4168,-29.0078]
};
function skyGo(name){
  const q = (name || document.getElementById('skySearch').value || '').trim();
  if(!q) return;
  if(!aladinInstance){ pendingSkyTarget = q; requestAladinInit(); return; }
  const key = q.toLowerCase().replace(/[\s\-_]/g,'');
  const entry = SKY_CATALOG[key];
  if(entry){
    try{ aladinInstance.gotoRaDec(entry[0], entry[1]); return; }catch(e){ console.warn(e); }
  }
  try{
    const r = aladinInstance.gotoObject(q);
    if(r && r.catch) r.catch(()=>{});
  }catch(e){ console.warn(e); }
}
let pendingSkyTarget = null;
window.skyGo = skyGo;

/* ---------- 三维可视化（t-SNE 风格聚类，three.js） ---------- */
function initCluster3D(){
  const canvas = document.getElementById('cluster3d');
  if(!canvas || !window.THREE) return;
  const wrap = document.getElementById('cluster3d-wrap');
  const tooltip = document.getElementById('clusterTooltip');
  const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true});
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, wrap.clientWidth/380, 0.1, 100);
  camera.position.set(0,0,13);
  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = .07; controls.autoRotate = true; controls.autoRotateSpeed = .6;

  function resize(){
    const w = wrap.clientWidth, h = 380;
    renderer.setSize(w,h,false); camera.aspect = w/h; camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize); resize();

  const clusters = [
    {color:0x3B82F6, center:[-4,2,0], n:60, label:'旋涡星系聚类', desc:'点击的样本与同簇特征向量高度相似，形态上多表现为盘状旋臂结构。'},
    {color:0x8B5CF6, center:[4,1,-2], n:55, label:'椭圆星系聚类', desc:'点击的样本与同簇特征向量高度相似，形态上多表现为平滑的椭球状光度分布。'},
    {color:0xF59E0B, center:[0,-4,3], n:45, label:'并合/不规则星系聚类', desc:'点击的样本与同簇特征向量高度相似，形态不规则，多为星系并合或潮汐扰动产物。'},
  ];
  const group = new THREE.Group();
  clusters.forEach(c=>{
    const geo = new THREE.SphereGeometry(0.13,8,8);
    const mat = new THREE.MeshBasicMaterial({color:c.color});
    for(let i=0;i<c.n;i++){
      const m = new THREE.Mesh(geo, mat);
      m.position.set(
        c.center[0]+(Math.random()-.5)*3.2,
        c.center[1]+(Math.random()-.5)*3.2,
        c.center[2]+(Math.random()-.5)*3.2
      );
      m.userData = {label:c.label, desc:c.desc, isAnomaly:false};
      group.add(m);
    }
  });
  // 离群异常点
  const outlierGeo = new THREE.SphereGeometry(0.2,8,8);
  const outlierMat = new THREE.MeshBasicMaterial({color:0xEF4444});
  for(let i=0;i<6;i++){
    const m = new THREE.Mesh(outlierGeo, outlierMat);
    m.position.set((Math.random()-.5)*14,(Math.random()-.5)*14,(Math.random()-.5)*14);
    m.userData = {label:'⚠ 疑似异常天体', desc:'特征向量偏离最近聚类中心 > 3σ，建议人工复核：可能是罕见天体形态，也可能是观测伪影。', isAnomaly:true};
    group.add(m);
  }
  scene.add(group);
  scene.add(new THREE.AmbientLight(0xffffff,1));

  // 点击识别：区分"拖拽旋转"与"点选天体"
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downPos = null;
  canvas.addEventListener('pointerdown', (e)=>{ downPos = {x:e.clientX, y:e.clientY}; });
  canvas.addEventListener('pointerup', (e)=>{
    if(!downPos) return;
    const moved = Math.hypot(e.clientX-downPos.x, e.clientY-downPos.y);
    downPos = null;
    if(moved > 5) return;
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX-rect.left)/rect.width)*2-1;
    pointer.y = -((e.clientY-rect.top)/rect.height)*2+1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(group.children);
    if(!tooltip) return;
    if(!hits.length){ tooltip.classList.remove('show'); return; }
    const d = hits[0].object.userData;
    tooltip.innerHTML = `<b class="${d.isAnomaly?'anom':''}">${d.label}</b><p>${d.desc}</p>`;
    tooltip.style.left = (e.clientX-rect.left)+'px';
    tooltip.style.top = (e.clientY-rect.top)+'px';
    tooltip.classList.add('show');
  });
  // 悬停识别：鼠标划过光点即实时显示样本归属
  let hoverT = 0;
  canvas.addEventListener('pointermove', (e)=>{
    if(e.pointerType!=='mouse' || downPos) return;
    const now = performance.now();
    if(now-hoverT < 90) return;
    hoverT = now;
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX-rect.left)/rect.width)*2-1;
    pointer.y = -((e.clientY-rect.top)/rect.height)*2+1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(group.children);
    canvas.style.cursor = hits.length ? 'pointer' : 'grab';
    if(!tooltip) return;
    if(!hits.length){ tooltip.classList.remove('show'); return; }
    const d = hits[0].object.userData;
    tooltip.innerHTML = `<b class="${d.isAnomaly?'anom':''}">${d.label}</b><p>${d.desc}</p>`;
    tooltip.style.left = (e.clientX-rect.left)+'px';
    tooltip.style.top = (e.clientY-rect.top)+'px';
    tooltip.classList.add('show');
  });
  canvas.addEventListener('pointerleave', ()=>{
    if(downPos) return;
    canvas.style.cursor = 'grab';
    if(tooltip) tooltip.classList.remove('show');
  });

  function animate(){
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
  }
  animate();
}


/* ---------- 天体档案库 ---------- */
const ARCHIVE_TYPES = {
  galaxy:'星系', nebula:'星云', cluster:'星团', exoplanet:'系外行星/原行星盘', blackhole:'黑洞',
  supernova:'超新星遗迹', star:'恒星/变星', solarsystem:'太阳系天体'
};
const ARCHIVE_ITEMS = [
  {id:'ngc1365', name:'NGC 1365（棒旋星系）', type:'galaxy', constellation:'天炉座', dist:'约 5600 万光年',
   img:'assets/img/spiral_ngc1365.jpg', desc:'一座典型的巨型棒旋星系，中央棒状结构贯穿整个核球，是研究棒旋星系形成机制的经典样本。',
   src:'https://en.wikipedia.org/wiki/NGC_1365'},
  {id:'ngc1300', name:'NGC 1300（棒旋星系）', type:'galaxy', constellation:'波江座', dist:'约 6100 万光年',
   img:'assets/img/barred_ngc1300.jpg', desc:'哈勃望远镜拍摄的标志性棒旋星系，棒状结构两端连接着对称的旋臂，结构极为规整。',
   src:'https://en.wikipedia.org/wiki/NGC_1300'},
  {id:'ngc1316', name:'NGC 1316（椭圆星系 / Fornax A）', type:'galaxy', constellation:'天炉座', dist:'约 6200 万光年',
   img:'assets/img/elliptical_ngc1316.jpg', desc:'一座经历过星系并合的透镜状/椭圆星系，是强射电源 Fornax A 的宿主星系。',
   src:'https://en.wikipedia.org/wiki/NGC_1316'},
  {id:'antennae', name:'触须星系（NGC 4038/4039）', type:'galaxy', constellation:'乌鸦座', dist:'约 4500 万光年',
   img:'assets/img/merging_antennae.jpg', desc:'两个星系正在剧烈并合，潮汐力拉出两条长长的"触须"状恒星流，是星系并合研究的经典样本。',
   src:'https://en.wikipedia.org/wiki/Antennae_Galaxies'},
  {id:'cena_opt', name:'半人马座A（光学波段）', type:'galaxy', constellation:'半人马座', dist:'约 1200 万光年',
   img:'assets/img/optical_cena.jpg', desc:'离地球最近的活动星系核之一，光学波段可见恒星与贯穿星系的尘埃带。',
   src:'https://en.wikipedia.org/wiki/Centaurus_A'},
  {id:'cena_radio', name:'半人马座A（射电波段）', type:'galaxy', constellation:'半人马座', dist:'约 1200 万光年',
   img:'assets/img/radio_cena.jpg', desc:'NRAO VLA 射电观测揭示出光学波段完全不可见的巨大射电喷流结构，源自中心超大质量黑洞。',
   src:'https://en.wikipedia.org/wiki/Centaurus_A'},
  {id:'m42_ir', name:'猎户座大星云（红外波段）', type:'nebula', constellation:'猎户座', dist:'约 1344 光年',
   img:'assets/img/infrared_orion.jpg', desc:'红外波段穿透尘埃，揭示出被遮挡的大量年轻恒星，是距地球最近的大型恒星形成区之一。',
   src:'https://en.wikipedia.org/wiki/Orion_Nebula'},
  {id:'m31', name:'仙女座星系（M31）', type:'galaxy', constellation:'仙女座', dist:'约 254 万光年',
   img:'assets/img/archive/andromeda.jpg', desc:'距银河系最近的大型旋涡星系，肉眼可见，预计约 45 亿年后将与银河系并合。',
   src:'https://en.wikipedia.org/wiki/Andromeda_Galaxy'},
  {id:'crab', name:'蟹状星云（M1）', type:'nebula', constellation:'金牛座', dist:'约 6500 光年',
   img:'assets/img/archive/crab_nebula.jpg', desc:'公元 1054 年中国天文学家记录的"天关客星"超新星爆炸遗迹，中心是一颗高速自转的脉冲星。',
   src:'https://en.wikipedia.org/wiki/Crab_Nebula'},
  {id:'eagle', name:'鹰状星云（M16）', type:'nebula', constellation:'巨蛇座', dist:'约 6500 光年',
   img:'assets/img/archive/eagle_nebula.jpg', desc:'著名的"创生之柱"所在地，气体尘埃柱中正在孕育新生恒星，是哈勃最具代表性的影像之一。',
   src:'https://en.wikipedia.org/wiki/Eagle_Nebula'},
  {id:'2m1207b', name:'2M1207b（系外行星）', type:'exoplanet', constellation:'半人马座', dist:'约 173 光年',
   img:'assets/img/archive/exoplanet_2m1207b.jpg', desc:'人类历史上第一颗被直接拍摄到影像的系外行星（2004年，ESO VLT），围绕一颗棕矮星运转。',
   src:'https://en.wikipedia.org/wiki/2M1207b'},
  {id:'helix', name:'螺旋星云（NGC 7293）', type:'nebula', constellation:'宝瓶座', dist:'约 650 光年',
   img:'assets/img/archive/helix_nebula.jpg', desc:'离地球最近的行星状星云之一，形似巨大的眼睛，是类太阳恒星生命末期抛出外层气体形成的。',
   src:'https://en.wikipedia.org/wiki/Helix_Nebula'},
  {id:'hltau', name:'HL Tauri 原行星盘', type:'exoplanet', constellation:'金牛座', dist:'约 450 光年',
   img:'assets/img/archive/hl_tau_disk.jpg', desc:'ALMA 阵列拍摄的年轻恒星周围原行星盘，清晰可见多条同心环状结构，是行星形成的直接证据。',
   src:'https://en.wikipedia.org/wiki/HL_Tauri'},
  {id:'horsehead', name:'马头星云（Barnard 33）', type:'nebula', constellation:'猎户座', dist:'约 1375 光年',
   img:'assets/img/archive/horsehead_nebula.jpg', desc:'猎户座腰带附近的暗星云，因其形似马头轮廓而得名，是最容易辨认的天体之一。',
   src:'https://en.wikipedia.org/wiki/Horsehead_Nebula'},
  {id:'m87', name:'M87* 超大质量黑洞', type:'blackhole', constellation:'室女座', dist:'约 5500 万光年',
   img:'assets/img/archive/m87_blackhole.jpg', desc:'事件视界望远镜（EHT）于2019年发布的人类历史上第一张黑洞影像，黑洞质量约为太阳的65亿倍。',
   src:'https://en.wikipedia.org/wiki/M87*'},
  {id:'omegacen', name:'欧米伽星团（NGC 5139）', type:'cluster', constellation:'半人马座', dist:'约 1.7 万光年',
   img:'assets/img/archive/omega_centauri.jpg', desc:'银河系中已知最大、最亮的球状星团，包含约千万颗恒星，核心区域恒星密度极高。',
   src:'https://en.wikipedia.org/wiki/Omega_Centauri'},
  {id:'m42_opt', name:'猎户座大星云（可见光波段）', type:'nebula', constellation:'猎户座', dist:'约 1344 光年',
   img:'assets/img/archive/orion_nebula.jpg', desc:'肉眼可见的明亮弥漫星云，内部的猎户座四边形星团正在形成大量新生恒星。',
   src:'https://en.wikipedia.org/wiki/Orion_Nebula'},
  {id:'pleiades', name:'昴星团 / 七姐妹星团（M45）', type:'cluster', constellation:'金牛座', dist:'约 444 光年',
   img:'assets/img/archive/pleiades.jpg', desc:'肉眼可辨的明亮疏散星团，年轻的高温蓝色恒星被残留的反射星云尘埃包裹，呈蓝色辉光。',
   src:'https://en.wikipedia.org/wiki/Pleiades'},
  {id:'ring', name:'环状星云（M57）', type:'nebula', constellation:'天琴座', dist:'约 2283 光年',
   img:'assets/img/archive/ring_nebula.jpg', desc:'经典的行星状星云，呈现出中心恒星抛射气体壳层形成的环状结构，是业余观测者最爱的目标之一。',
   src:'https://en.wikipedia.org/wiki/Ring_Nebula'},
  {id:'sombrero', name:'草帽星系（M104）', type:'galaxy', constellation:'室女座', dist:'约 3100 万光年',
   img:'assets/img/archive/sombrero_galaxy.jpg', desc:'因明亮核球与边缘厚重尘埃带形似草帽而得名，拥有异常庞大的中央超大质量黑洞。',
   src:'https://en.wikipedia.org/wiki/Sombrero_Galaxy'},

  /* ===== 扩容：星系 ===== */
  {id:'whirlpool', name:'涡状星系（M51）', type:'galaxy', constellation:'猎犬座', dist:'约 2300 万光年',
   img:'assets/img/archive/whirlpool_galaxy.jpg', desc:'与伴星系 NGC 5195 正处于引力撕扯中的经典旋涡星系，两条旋臂上密布恒星形成区，是研究旋臂结构的标准样本。',
   src:'https://en.wikipedia.org/wiki/Whirlpool_Galaxy'},
  {id:'black_eye', name:'黑眼星系（M64）', type:'galaxy', constellation:'后发座', dist:'约 1700 万光年',
   img:'assets/img/archive/black_eye_galaxy.jpg', desc:'核心前方横亘着一道浓密暗尘埃带，形似一只"黑眼"；其内外盘反向旋转，被认为是古代星系并合的遗迹。',
   src:'https://en.wikipedia.org/wiki/Black_Eye_Galaxy'},
  {id:'pinwheel', name:'风车星系（M101）', type:'galaxy', constellation:'大熊座', dist:'约 2100 万光年',
   img:'assets/img/archive/pinwheel_galaxy.jpg', desc:'正面朝向地球的大型旋涡星系，直径约为银河系两倍，恒星形成区异常密集，哈勃曾用 51 幅影像拼出它的全貌。',
   src:'https://en.wikipedia.org/wiki/Pinwheel_Galaxy'},
  {id:'cigar', name:'雪茄星系（M82）', type:'galaxy', constellation:'大熊座', dist:'约 1200 万光年',
   img:'assets/img/archive/cigar_galaxy.jpg', desc:'因侧面外形像一根雪茄而得名，受邻近 M81 引力扰动正经历剧烈星暴，中心喷出垂直盘面的气体喷流。',
   src:'https://en.wikipedia.org/wiki/Messier_82'},
  {id:'triangulum', name:'三角座星系（M33）', type:'galaxy', constellation:'三角座', dist:'约 273 万光年',
   img:'assets/img/archive/triangulum_galaxy.jpg', desc:'本星系群第三大成员，正面朝向地球，旋臂松散、恒星形成活跃，是研究变星与星际介质的理想目标。',
   src:'https://en.wikipedia.org/wiki/Triangulum_Galaxy'},
  {id:'spindle', name:'纺锤星系（NGC 5866）', type:'galaxy', constellation:'天龙座', dist:'约 4400 万光年',
   img:'assets/img/archive/spindle_galaxy.jpg', desc:'侧向朝向我们、形如纺锤的透镜状星系，一条清晰尘埃带贯穿盘面，常被当作梅西耶星表中 M102 的候选天体。',
   src:'https://en.wikipedia.org/wiki/NGC_5866'},

  /* ===== 扩容：星云 ===== */
  {id:'carina', name:'船底座星云（NGC 3372）', type:'nebula', constellation:'船底座', dist:'约 7500 光年',
   img:'assets/img/archive/carina_nebula.jpg', desc:'银河系中最大最亮的恒星形成区之一，内含极不稳定的超巨星海山二（Eta Carinae），哈勃著名的"宇宙悬崖"正在这里。',
   src:'https://en.wikipedia.org/wiki/Carina_Nebula'},
  {id:'lagoon', name:'礁湖星云（M8）', type:'nebula', constellation:'人马座', dist:'约 4100 光年',
   img:'assets/img/archive/lagoon_nebula.jpg', desc:'人马座方向的大型发射星云，一道暗尘埃带将其切开形成"礁湖"，内部年轻星团正用紫外光点亮四周氢气。',
   src:'https://en.wikipedia.org/wiki/Lagoon_Nebula'},
  {id:'trifid', name:'三叶星云（M20）', type:'nebula', constellation:'人马座', dist:'约 5200 光年',
   img:'assets/img/archive/trifid_nebula.jpg', desc:'同时包含红色的发射星云、蓝色的反射星云与暗星云三种成分，暗尘埃把发光气体切成三瓣，因此得名"三叶"。',
   src:'https://en.wikipedia.org/wiki/Trifid_Nebula'},
  {id:'butterfly_nebula', name:'蝴蝶星云（NGC 6302）', type:'nebula', constellation:'天蝎座', dist:'约 4000 光年',
   img:'assets/img/archive/butterfly_nebula.jpg', desc:'濒死类太阳恒星抛出的高温气体展开成一双"翅膀"，中心恒星表面温度高达约 25 万开尔文，是已知最热的中心星之一。',
   src:'https://en.wikipedia.org/wiki/Butterfly_Nebula'},
  {id:'cats_eye', name:'猫眼星云（NGC 6543）', type:'nebula', constellation:'天龙座', dist:'约 3300 光年',
   img:'assets/img/archive/cats_eye_nebula.jpg', desc:'结构极其复杂的行星状星云，同心壳层与高速喷流交织出"猫眼"般的几何图案，是哈勃最早拍摄的行星状星云之一。',
   src:"https://en.wikipedia.org/wiki/Cat's_Eye_Nebula"},
  {id:'rosette', name:'玫瑰星云（NGC 2237）', type:'nebula', constellation:'麒麟座', dist:'约 5200 光年',
   img:'assets/img/archive/rosette_nebula.jpg', desc:'形似一朵盛放的玫瑰，中心疏散星团 NGC 2244 的年轻热星发出强紫外辐射，把周围的氢气激发成玫瑰红色的发光云。',
   src:'https://en.wikipedia.org/wiki/Rosette_Nebula'},

  /* ===== 扩容：星团 ===== */
  {id:'hercules_cluster', name:'武仙座球状星团（M13）', type:'cluster', constellation:'武仙座', dist:'约 2.22 万光年',
   img:'assets/img/archive/hercules_cluster.jpg', desc:'北天最亮的球状星团之一，由约 30 万颗恒星组成；1974 年阿雷西博射电望远镜曾向它发送著名的"阿雷西博信息"。',
   src:'https://en.wikipedia.org/wiki/Messier_13'},
  {id:'double_cluster', name:'英仙座双星团（NGC 869/884）', type:'cluster', constellation:'英仙座', dist:'约 7500 光年',
   img:'assets/img/archive/double_cluster.jpg', desc:'一对年龄仅数百万年的年轻疏散星团，蓝白色亮星密集堆叠，是双筒望远镜里最壮观的目标之一。',
   src:'https://en.wikipedia.org/wiki/Double_Cluster'},
  {id:'47_tucanae', name:'杜鹃座 47（NGC 104）', type:'cluster', constellation:'杜鹃座', dist:'约 1.67 万光年',
   img:'assets/img/archive/47_tucanae.jpg', desc:'全天第二亮的球状星团，核心恒星密度极高，其中已发现大量毫秒脉冲星，是检验星团动力学的天然实验室。',
   src:'https://en.wikipedia.org/wiki/47_Tucanae'},
  {id:'hyades', name:'毕星团（Hyades）', type:'cluster', constellation:'金牛座', dist:'约 153 光年',
   img:'assets/img/archive/hyades.jpg', desc:'距地球最近的疏散星团，构成金牛座"V"字形的牛头；其成员星的运动曾被用来首次校准宇宙距离尺度。',
   src:'https://en.wikipedia.org/wiki/Hyades_(star_cluster)'},

  /* ===== 扩容：系外行星 / 原行星盘 ===== */
  {id:'fomalhaut_b', name:'北落师门 b', type:'exoplanet', constellation:'南鱼座', dist:'约 25 光年',
   img:'assets/img/archive/fomalhaut_b.jpg', desc:'2008 年哈勃宣布在恒星尘埃环中直接成像的系外行星，是首批被拍到的系外行星之一；后续研究提示它也可能是一团膨胀的尘埃云。',
   src:'https://en.wikipedia.org/wiki/Fomalhaut_b'},
  {id:'pds70', name:'PDS 70 原行星盘', type:'exoplanet', constellation:'半人马座', dist:'约 370 光年',
   img:'assets/img/archive/pds70_disk.jpg', desc:'ALMA 与 VLT 拍到的年轻原行星盘，盘中被两颗正在形成的行星（PDS 70b、c）清出明显环缝，是"行星正在诞生"的直接影像证据。',
   src:'https://en.wikipedia.org/wiki/PDS_70'},
  {id:'beta_pictoris_b', name:'绘架座 β b', type:'exoplanet', constellation:'绘架座', dist:'约 63 光年',
   img:'assets/img/archive/beta_pictoris_b.jpg', desc:'2008 年由 ESO 甚大望远镜直接成像的系外行星，围绕一颗年轻的尘埃盘恒星运行，是研究行星系统早期演化的关键样本。',
   src:'https://en.wikipedia.org/wiki/Beta_Pictoris_b'},

  /* ===== 扩容：黑洞 ===== */
  {id:'sgr_a', name:'人马座 A*（银心黑洞）', type:'blackhole', constellation:'人马座', dist:'约 2.6 万光年',
   img:'assets/img/archive/sagittarius_a_star.jpg', desc:'银河系中心的超大质量黑洞，质量约为太阳的 400 万倍；事件视界望远镜于 2022 年发布它的首张影像，2024 年又给出偏振光版本。',
   src:'https://en.wikipedia.org/wiki/Sagittarius_A*'},
  {id:'cygnus_x1', name:'天鹅座 X-1（黑洞双星）', type:'blackhole', constellation:'天鹅座', dist:'约 7200 光年',
   img:'assets/img/archive/cygnus_x1.jpg', desc:'人类首个被广泛接受的黑洞候选体：蓝超巨星的气体被黑洞吸积并发出强烈 X 射线；1974 年霍金曾就它是否含黑洞与基普·索恩打赌。',
   src:'https://en.wikipedia.org/wiki/Cygnus_X-1'},
  {id:'ngc1277', name:'NGC 1277', type:'blackhole', constellation:'英仙座', dist:'约 2.2 亿光年',
   img:'assets/img/archive/ngc1277.jpg', desc:'一座致密透镜状星系，其中心黑洞质量约占整个星系恒星质量的 14%，远超常规比例，对星系—黑洞共同演化理论构成挑战。',
   src:'https://en.wikipedia.org/wiki/NGC_1277'},

  /* ===== 扩容：超新星遗迹 ===== */
  {id:'veil', name:'面纱星云（NGC 6960/6992）', type:'supernova', constellation:'天鹅座', dist:'约 2400 光年',
   img:'assets/img/archive/veil_nebula.jpg', desc:'约一万年前一颗大质量恒星爆炸留下的超新星遗迹，纤细的气体丝在天鹅座高空铺开如轻纱，是研究激波与星际介质的经典目标。',
   src:'https://en.wikipedia.org/wiki/Veil_Nebula'},
  {id:'cassiopeia_a', name:'仙后座 A', type:'supernova', constellation:'仙后座', dist:'约 1.1 万光年',
   img:'assets/img/archive/cassiopeia_a.jpg', desc:'银河系中最年轻的已知超新星遗迹（约 340 年前爆发），钱德拉 X 射线天文台记录下其中仍在膨胀的高温气体与重元素。',
   src:'https://en.wikipedia.org/wiki/Cassiopeia_A'},
  {id:'tycho', name:'第谷超新星遗迹（SN 1572）', type:'supernova', constellation:'仙后座', dist:'约 8000 光年',
   img:'assets/img/archive/tycho_supernova_remnant.jpg', desc:'丹麦天文学家第谷于 1572 年记录的"新星"残骸，它的出现动摇了"天界永恒不变"的亚里士多德宇宙观。',
   src:'https://en.wikipedia.org/wiki/SN_1572'},

  /* ===== 扩容：恒星 / 变星 ===== */
  {id:'betelgeuse', name:'参宿四（Betelgeuse）', type:'star', constellation:'猎户座', dist:'约 640 光年',
   img:'assets/img/archive/betelgeuse.jpg', desc:'猎户座肩部的红超巨星，半径约为太阳的 700 倍，已接近生命终点；2019–2020 年那次著名"大变暗"由喷出的尘埃遮蔽所致。',
   src:'https://en.wikipedia.org/wiki/Betelgeuse'},
  {id:'sirius', name:'天狼星（Sirius A/B）', type:'star', constellation:'大犬座', dist:'约 8.6 光年',
   img:'assets/img/archive/sirius.jpg', desc:'地球夜空中最亮的恒星，实为一对双星：明亮的主序星天狼星 A 与人类发现的第一颗白矮星伴星天狼星 B。',
   src:'https://en.wikipedia.org/wiki/Sirius'},
  {id:'v838', name:'麒麟座 V838', type:'star', constellation:'麒麟座', dist:'约 2 万光年',
   img:'assets/img/archive/v838_monocerotis.jpg', desc:'2002 年突然增亮上万倍并抛出尘埃壳，照亮周围星际尘埃形成不断膨胀的"光回声"，哈勃连续拍摄记录了这场罕见的爆发。',
   src:'https://en.wikipedia.org/wiki/V838_Monocerotis'},

  /* ===== 扩容：太阳系天体 ===== */
  {id:'saturn', name:'土星（环系）', type:'solarsystem', constellation:'太阳系', dist:'距太阳约 14.3 亿公里',
   img:'assets/img/archive/saturn.jpg', desc:'太阳系第二大行星，拥有最壮观的环系，主体由水冰颗粒构成；卡西尼号在其轨道工作 13 年，2017 年主动坠入土星大气结束任务。',
   src:'https://en.wikipedia.org/wiki/Saturn'},
  {id:'mars', name:'火星', type:'solarsystem', constellation:'太阳系', dist:'距太阳约 2.28 亿公里',
   img:'assets/img/archive/mars.jpg', desc:'太阳系第四颗行星，表面富含铁氧化物而呈红色；拥有太阳系最高的火山奥林帕斯山和最大的峡谷水手号峡谷，是载人探测的首要目标。',
   src:'https://en.wikipedia.org/wiki/Mars'},

  /* ===== 再补充：星系 / 星云 / 太阳系 / 超新星遗迹 ===== */
  {id:'tadpole', name:'蝌蚪星系（Arp 188）', type:'galaxy', constellation:'天龙座', dist:'约 4.2 亿光年',
   img:'assets/img/archive/tadpole_galaxy.jpg', desc:'一个被引力扰动撕扯出长约 28 万光年"尾巴"的旋涡星系，尾巴上正孕育出新的恒星，是星系近距离交会的痕迹。',
   src:'https://en.wikipedia.org/wiki/Tadpole_Galaxy'},
  {id:'cartwheel', name:'车轮星系（ESO 350-40）', type:'galaxy', constellation:'玉夫座', dist:'约 5 亿光年',
   img:'assets/img/archive/cartwheel_galaxy.jpg', desc:'一场星系正面碰撞激起的环状恒星形成波，形似车轮；韦布红外影像揭示出轮辐般的尘埃与气体结构，是研究星系碰撞的教科书样本。',
   src:'https://en.wikipedia.org/wiki/Cartwheel_Galaxy'},
  {id:'dumbbell', name:'哑铃星云（M27）', type:'nebula', constellation:'狐狸座', dist:'约 1360 光年',
   img:'assets/img/archive/dumbbell_nebula.jpg', desc:'人类发现的第一颗行星状星云（1764 年），中心恒星抛出的发光气体壳层形似哑铃，是类太阳恒星走向白矮星阶段的典型样本。',
   src:'https://en.wikipedia.org/wiki/Dumbbell_Nebula'},
  {id:'north_america_nebula', name:'北美洲星云（NGC 7000）', type:'nebula', constellation:'天鹅座', dist:'约 2600 光年',
   img:'assets/img/archive/north_america_nebula.jpg', desc:'天鹅座方向的巨大发射星云，电离氢云的亮边轮廓酷似北美洲大陆，与相邻的鹈鹕星云同属一片恒星形成区。',
   src:'https://en.wikipedia.org/wiki/North_America_Nebula'},
  {id:'jupiter', name:'木星（大红斑）', type:'solarsystem', constellation:'太阳系', dist:'距太阳约 7.78 亿公里',
   img:'assets/img/archive/jupiter_hubble.jpg', desc:'太阳系最大的行星，大红斑是持续数百年的巨型反气旋风暴；哈勃年复一年的影像记录了大气条纹与大红斑的缓慢变化。',
   src:'https://en.wikipedia.org/wiki/Jupiter'},
  {id:'sn1987a', name:'SN 1987A 超新星遗迹', type:'supernova', constellation:'剑鱼座', dist:'约 16.8 万光年',
   img:'assets/img/archive/sn1987a.jpg', desc:'1987 年在大麦哲伦云中爆发的近四百年来最近超新星，哈勃持续记录了抛射物与外层环状气体碰撞形成的明亮光环。',
   src:'https://en.wikipedia.org/wiki/SN_1987A'}
];
let archiveFilterType = 'all';
let archiveKeyword = '';
function buildArchiveChips(){
  const wrap = document.getElementById('archiveChips');
  if(!wrap) return;
  const types = ['all', ...Object.keys(ARCHIVE_TYPES)];
  wrap.innerHTML = types.map(t=>`<button class="archive-chip${t==='all'?' active':''}" data-type="${t}">${t==='all'?'全部':ARCHIVE_TYPES[t]}</button>`).join('');
  wrap.querySelectorAll('.archive-chip').forEach(chip=>{
    chip.addEventListener('click', ()=>{
      wrap.querySelectorAll('.archive-chip').forEach(c=>c.classList.remove('active'));
      chip.classList.add('active');
      archiveFilterType = chip.dataset.type;
      renderArchive();
    });
  });
}
function renderArchive(){
  const grid = document.getElementById('archiveGrid');
  const empty = document.getElementById('archiveEmpty');
  if(!grid) return;
  const kw = archiveKeyword.trim().toLowerCase();
  const filtered = ARCHIVE_ITEMS.filter(it=>{
    const typeOk = archiveFilterType==='all' || it.type===archiveFilterType;
    const text = (it.name+it.constellation+ARCHIVE_TYPES[it.type]).toLowerCase();
    const kwOk = !kw || text.includes(kw);
    return typeOk && kwOk;
  });
  grid.innerHTML = filtered.map(it=>`
    <div class="archive-card" data-id="${it.id}">
      <div class="thumb"><img src="${it.img}" loading="lazy"></div>
      <div class="abody">
        <span class="type-tag">${ARCHIVE_TYPES[it.type]}</span>
        <h5>${it.name}</h5>
        <p>${it.desc}</p>
      </div>
    </div>`).join('');
  grid.querySelectorAll('.archive-card').forEach(card=>{
    card.addEventListener('click', ()=>openArchiveDetail(card.dataset.id));
  });
  document.getElementById('archiveShown').textContent = filtered.length;
  empty.style.display = filtered.length===0 ? 'block' : 'none';
}
let currentArchiveId = null;
function openArchiveDetail(id){
  const it = ARCHIVE_ITEMS.find(x=>x.id===id);
  if(!it) return;
  currentArchiveId = id;
  document.getElementById('archiveDetailImg').src = it.img;
  document.getElementById('archiveDetailName').textContent = it.name;
  document.getElementById('archiveDetailType').textContent = ARCHIVE_TYPES[it.type];
  document.getElementById('archiveDetailConst').textContent = it.constellation;
  document.getElementById('archiveDetailDist').textContent = it.dist;
  document.getElementById('archiveDetailDesc').textContent = it.desc;
  document.getElementById('archiveDetailSrc').href = it.src;
  document.getElementById('archiveOverlay').classList.add('show');
}
function closeArchiveDetail(e){
  if(e.target.id==='archiveOverlay' || e.target.classList.contains('aclose')){
    document.getElementById('archiveOverlay').classList.remove('show');
  }
}
/* 档案详情 → 一键跳到形态相似检索（真实颜色直方图），形成"发现 → 找相似"闭环 */
function findSimilarFromArchive(){
  if(currentArchiveId==null) return;
  const i = ARCHIVE_ITEMS.findIndex(x=>x.id===currentArchiveId);
  if(i<0) return;
  document.getElementById('archiveOverlay').classList.remove('show');
  switchSubpage(1);
  let tries = 0;
  const attempt = ()=>{
    if(!archiveFeaturesReady || !archiveFeatures[i]){
      if(++tries > 30){
        const panel = document.getElementById('morphPanel');
        if(panel) panel.innerHTML = '<div class="morph-empty">特征库尚未就绪，请稍后再试</div>';
        return;
      }
      setTimeout(attempt, 150);
      return;
    }
    runMorphSearch({feature:archiveFeatures[i], queryIdx:i, name:ARCHIVE_ITEMS[i].name,
      meta:`${ARCHIVE_TYPES[ARCHIVE_ITEMS[i].type]} · ${ARCHIVE_ITEMS[i].constellation}`, img:ARCHIVE_ITEMS[i].img});
    const grid = document.getElementById('morphGrid');
    const block = grid && grid.closest('.demo-block');
    if(block) setTimeout(()=>block.scrollIntoView({behavior:'smooth', block:'start'}), 80);
  };
  attempt();
}
window.findSimilarFromArchive = findSimilarFromArchive;

/* 档案库搜索历史（localStorage 持久化） */
const ARCHIVE_HISTORY_KEY = 'skygazer_archive_history';
let archiveHistory = [];
function escHtml(s){
  return String(s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function renderArchiveHistory(){
  const wrap = document.getElementById('archiveHistory');
  if(!wrap) return;
  if(!archiveHistory.length){ wrap.innerHTML=''; return; }
  wrap.innerHTML = `<span class="hlabel">最近搜索：</span>` +
    archiveHistory.map(k=>`<button type="button" class="hchip" data-kw="${escHtml(k)}">${escHtml(k)}</button>`).join('') +
    `<button type="button" class="hclear" id="archiveHistoryClear">清空</button>`;
  wrap.querySelectorAll('.hchip').forEach(ch=>ch.addEventListener('click', ()=>{
    const kw = ch.dataset.kw;
    document.getElementById('archiveSearch').value = kw;
    archiveKeyword = kw;
    renderArchive();
    saveArchiveHistory(kw);
  }));
  const clr = document.getElementById('archiveHistoryClear');
  if(clr) clr.addEventListener('click', ()=>{
    archiveHistory = [];
    try{ localStorage.removeItem(ARCHIVE_HISTORY_KEY); }catch(e){}
    renderArchiveHistory();
  });
}
function saveArchiveHistory(kw){
  kw = (kw||'').trim();
  if(!kw) return;
  archiveHistory = [kw, ...archiveHistory.filter(k=>k!==kw)].slice(0,6);
  try{ localStorage.setItem(ARCHIVE_HISTORY_KEY, JSON.stringify(archiveHistory)); }catch(e){}
  renderArchiveHistory();
}
function loadArchiveHistory(){
  try{ archiveHistory = JSON.parse(localStorage.getItem(ARCHIVE_HISTORY_KEY) || '[]').slice(0,6); }catch(e){ archiveHistory = []; }
  renderArchiveHistory();
}

/* ---------- 形态相似检索 Demo（对标 ALMA Image Morphology Similarity Search，复用天体档案库真实图像）---------- */
/* 真实颜色直方图特征：24x24 离屏 canvas + RGB 各通道 4 档量化 = 4*4*4=64 维直方图，归一化为概率分布 */
const HIST_BINS = 4;
const HIST_DIM = HIST_BINS*HIST_BINS*HIST_BINS;
function getImageFeature(imgEl){
  const size = 24;
  const cv = document.createElement('canvas');
  cv.width = size; cv.height = size;
  const ctx = cv.getContext('2d');
  ctx.drawImage(imgEl, 0, 0, size, size);
  let data;
  try{ data = ctx.getImageData(0,0,size,size).data; }
  catch(e){ console.warn('读取图像像素失败（可能跨域受限）', e); return null; }
  const hist = new Float32Array(HIST_DIM);
  for(let p=0;p<data.length;p+=4){
    const r = Math.min(HIST_BINS-1, data[p]>>6);
    const g = Math.min(HIST_BINS-1, data[p+1]>>6);
    const b = Math.min(HIST_BINS-1, data[p+2]>>6);
    hist[r*HIST_BINS*HIST_BINS + g*HIST_BINS + b] += 1;
  }
  const total = size*size;
  for(let i=0;i<hist.length;i++) hist[i] /= total;
  return hist;
}
function histIntersection(a,b){
  let s = 0;
  for(let i=0;i<a.length;i++) s += Math.min(a[i], b[i]);
  return s; // 两个归一化直方图的交集，天然落在 [0,1]
}
let archiveFeatures = [];
let archiveFeaturesReady = false;
function buildArchiveFeatures(){
  const wrap = document.getElementById('morphGrid');
  if(wrap) wrap.innerHTML = '<div class="morph-loading">⏳ 正在为天体档案库全部真实图像计算颜色直方图特征…</div>';
  let done = 0;
  const total = ARCHIVE_ITEMS.length;
  archiveFeatures = new Array(total).fill(null);
  ARCHIVE_ITEMS.forEach((it,i)=>{
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = ()=>{
      archiveFeatures[i] = getImageFeature(img);
      done++;
      if(done===total) onArchiveFeaturesReady();
    };
    img.onerror = ()=>{
      done++;
      if(done===total) onArchiveFeaturesReady();
    };
    img.src = it.img;
  });
}
function onArchiveFeaturesReady(){
  archiveFeaturesReady = true;
  window.archiveFeaturesReady = true;
  buildMorphGrid();
  updateArchivePrecision();
}
/* 留一法评估：以天体类型作为相关性判定（同类=相关），56 件档案逐一作为查询 */
function updateArchivePrecision(){
  const el = document.getElementById('morphMetric');
  const P = 8, N = ARCHIVE_ITEMS.length;
  let hitSum = 0, baseSum = 0, n = 0;
  ARCHIVE_ITEMS.forEach((it,i)=>{
    if(!archiveFeatures[i]) return;
    n++;
    const scored = ARCHIVE_ITEMS.map((o,j)=>{
      if(j===i || !archiveFeatures[j]) return null;
      return {j, score:histIntersection(archiveFeatures[i], archiveFeatures[j])};
    }).filter(Boolean).sort((a,b)=>b.score-a.score).slice(0,P);
    const rel = scored.filter(s=>ARCHIVE_ITEMS[s.j].type===it.type).length;
    hitSum += rel/P;
    const sameType = ARCHIVE_ITEMS.filter(o=>o.type===it.type).length;
    baseSum += (sameType-1)/(N-1);
  });
  if(!n) return;
  window.archivePrecisionAt8 = +(hitSum/n).toFixed(4);
  window.archivePrecisionBaseline = +(baseSum/n).toFixed(4);
  if(el){
    el.innerHTML = `📊 留一法评估（以天体类型为相关判定，${n} 件档案逐一查询）：` +
      `Precision@8 = <b>${(window.archivePrecisionAt8*100).toFixed(1)}%</b>` +
      ` · 随机基线 ${(window.archivePrecisionBaseline*100).toFixed(1)}%`;
  }
}
function buildMorphGrid(){
  const wrap = document.getElementById('morphGrid');
  if(!wrap) return;
  wrap.innerHTML = '';
  ARCHIVE_ITEMS.forEach((it,i)=>{
    const div = document.createElement('div');
    div.className = 'morph-tile';
    div.dataset.idx = i;
    div.title = it.name;
    div.innerHTML = `<img src="${it.img}" loading="lazy" alt="${it.name}">`;
    div.addEventListener('click', ()=>{
      if(!archiveFeaturesReady || !archiveFeatures[i]) return;
      runMorphSearch({feature:archiveFeatures[i], queryIdx:i, name:ARCHIVE_ITEMS[i].name,
        meta:`${ARCHIVE_TYPES[ARCHIVE_ITEMS[i].type]} · ${ARCHIVE_ITEMS[i].constellation}`, img:ARCHIVE_ITEMS[i].img});
    });
    wrap.appendChild(div);
  });
}
let lastMorphResult = null;
/* 统一检索入口：query = {feature, queryIdx(可为null), name, meta, img} */
function runMorphSearch(query){
  if(!archiveFeaturesReady){
    const panel = document.getElementById('morphPanel');
    if(panel) panel.innerHTML = '<div class="morph-loading">⏳ 特征库正在计算中，请稍候…</div>';
    return;
  }
  const t0 = performance.now();
  const scored = ARCHIVE_ITEMS.map((it,i)=>{
    if(i===query.queryIdx || !archiveFeatures[i]) return null;
    return {i, score:histIntersection(query.feature, archiveFeatures[i])};
  }).filter(Boolean).sort((a,b)=>b.score-a.score);
  const top = scored.slice(0,8);
  const ms = Math.max(1, Math.round(performance.now()-t0));

  const tiles = [...document.querySelectorAll('#morphGrid .morph-tile')];
  const topIdxSet = new Set(top.map(s=>s.i));
  tiles.forEach(t=>{
    const i = +t.dataset.idx;
    t.classList.remove('query','hit','dim');
    if(i===query.queryIdx) t.classList.add('query');
    else if(topIdxSet.has(i)) t.classList.add('hit');
    else t.classList.add('dim');
  });

  const panel = document.getElementById('morphPanel');
  if(!panel) return;
  const queryHeadHTML = query.queryIdx!==null
    ? `<div class="morph-query"><img src="${query.img}"><div><b>${query.name}</b><span>${query.meta}</span></div></div>`
    : `<div class="morph-query"><img src="${query.img}"><div><b>📤 上传图像</b><span>${query.name}</span></div></div>`;
  panel.innerHTML = `
    ${queryHeadHTML}
    <div class="morph-result-head">真实颜色直方图检索完成 · Top <b>${top.length}</b> 相似结果 · 耗时 ${ms}ms</div>
    <div class="morph-hit-list">
      ${top.length ? top.map(s=>{
          const h = ARCHIVE_ITEMS[s.i];
          const pct = (s.score*100).toFixed(1);
          return `<div class="morph-hit-item"><img src="${h.img}" alt="${h.name}"><span>${h.name}</span>
            <span class="morph-hit-bar"><i style="width:${pct}%"></i></span><span class="mscore">${pct}%</span>
            <a href="${h.src}" target="_blank" rel="noopener">来源↗</a></div>`;
        }).join('')
        : '<div class="morph-empty">暂无可比对样本</div>'}
    </div>
    <button type="button" class="morph-dl-btn" onclick="downloadMorphResult()">⬇ 下载检索结果</button>`;

  lastMorphResult = {
    queryName: query.queryIdx!==null ? query.name : ('上传图像：'+query.name),
    queryMeta: query.queryIdx!==null ? query.meta : '用户本地上传',
    algorithm: '4×4×4 RGB 颜色直方图 · histogram intersection 相似度',
    time: new Date().toISOString(),
    elapsedMs: ms,
    results: top.map(s=>{
      const h = ARCHIVE_ITEMS[s.i];
      return {name:h.name, type:ARCHIVE_TYPES[h.type], similarity:+(s.score*100).toFixed(2)+'%', source:h.src};
    })
  };
}
function downloadMorphResult(){
  if(!lastMorphResult) return;
  const blob = new Blob([JSON.stringify(lastMorphResult, null, 2)], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = lastMorphResult.time.replace(/[:.]/g,'-');
  a.href = url;
  a.download = `巡天星眸_检索结果_${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
window.downloadMorphResult = downloadMorphResult;

/* ---------- 上传图片检索 ---------- */
function handleMorphUploadFile(file){
  if(!file || !file.type.startsWith('image/')) return;
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = ()=>{
    const feature = getImageFeature(img);
    const preview = document.getElementById('morphUploadPreview');
    const clearBtn = document.getElementById('morphUploadClear');
    if(preview){ preview.src = url; preview.classList.add('show'); }
    if(clearBtn) clearBtn.classList.add('show');
    if(!feature){ URL.revokeObjectURL(url); return; }
    runMorphSearch({feature, queryIdx:null, name:file.name, meta:'用户本地上传', img:url});
  };
  img.onerror = ()=> URL.revokeObjectURL(url);
  img.src = url;
}
function clearMorphUpload(){
  const input = document.getElementById('morphFileInput');
  const preview = document.getElementById('morphUploadPreview');
  const clearBtn = document.getElementById('morphUploadClear');
  if(input) input.value = '';
  if(preview){ preview.classList.remove('show'); preview.src=''; }
  if(clearBtn) clearBtn.classList.remove('show');
  document.querySelectorAll('#morphGrid .morph-tile').forEach(t=>t.classList.remove('query','hit','dim'));
  document.querySelectorAll('#morphSamples .ms-item').forEach(b=>b.classList.remove('active'));
  const panel = document.getElementById('morphPanel');
  if(panel) panel.innerHTML = '<div class="morph-placeholder">👆 点击左侧任意缩略图，或上传本地图片<br>开始真实的颜色直方图相似检索</div>';
  lastMorphResult = null;
}
window.clearMorphUpload = clearMorphUpload;
function initMorphUpload(){
  const dz = document.getElementById('morphUpload');
  const input = document.getElementById('morphFileInput');
  if(!dz || !input) return;
  dz.addEventListener('click', ()=> input.click());
  input.addEventListener('change', ()=>{ if(input.files[0]) handleMorphUploadFile(input.files[0]); });
  ['dragover','dragenter'].forEach(ev=>dz.addEventListener(ev, e=>{ e.preventDefault(); dz.classList.add('drag'); }));
  ['dragleave','drop'].forEach(ev=>dz.addEventListener(ev, e=>{ e.preventDefault(); dz.classList.remove('drag'); }));
  dz.addEventListener('drop', e=>{
    const file = e.dataTransfer?.files?.[0];
    if(file) handleMorphUploadFile(file);
  });
}
function initMorphGrid(){
  const header = document.getElementById('morphHeaderCount');
  if(header) header.textContent = `（交互范式对标 ALMA Image Morphology Similarity Search，图像为天体档案库 ${ARCHIVE_ITEMS.length} 件真实天体）`;
  buildArchiveFeatures();
  buildMorphSamples();
  initMorphUpload();
}
const MORPH_SAMPLE_IDS = ['m31','crab','m42_opt','pleiades'];
function buildMorphSamples(){
  const wrap = document.getElementById('morphSamples');
  if(!wrap) return;
  const items = MORPH_SAMPLE_IDS
    .map(id => ({idx: ARCHIVE_ITEMS.findIndex(a=>a.id===id)}))
    .filter(x => x.idx >= 0);
  wrap.innerHTML = '<span class="ms-label">🖼️ 没有图片？点击示例图直接检索：</span>' + items.map(x=>{
    const it = ARCHIVE_ITEMS[x.idx];
    return `<button type="button" class="ms-item" data-idx="${x.idx}" title="以 ${it.name} 为查询图检索">
      <img src="${it.img}" alt="${it.name}" loading="lazy"><span>${it.name.replace(/（.*?）/g,'')}</span></button>`;
  }).join('');
  wrap.querySelectorAll('.ms-item').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const i = +btn.dataset.idx;
      if(!archiveFeaturesReady || !archiveFeatures[i]) return;
      wrap.querySelectorAll('.ms-item').forEach(b=>b.classList.toggle('active', b===btn));
      const it = ARCHIVE_ITEMS[i];
      runMorphSearch({feature:archiveFeatures[i], queryIdx:i, name:it.name,
        meta:`${ARCHIVE_TYPES[it.type]} · ${it.constellation}`, img:it.img});
    });
  });
}

window.closeArchiveDetail = closeArchiveDetail;
function initArchive(){
  document.getElementById('archiveTotal').textContent = ARCHIVE_ITEMS.length;
  buildArchiveChips();
  renderArchive();
  loadArchiveHistory();
  const search = document.getElementById('archiveSearch');
  if(search){
    search.addEventListener('input', ()=>{ archiveKeyword = search.value; renderArchive(); });
    search.addEventListener('keydown', e=>{
      if(e.key==='Enter'){ saveArchiveHistory(search.value); search.blur(); }
    });
  }
}


/* ---------- lightbox ---------- */
function openLightbox(src, cap){
  document.getElementById('lightboxImg').src = src;
  document.getElementById('lightboxCap').textContent = cap||'';
  document.getElementById('lightbox').classList.add('show');
}
function closeLightbox(e){
  if(e.target.id==='lightbox' || e.target.classList.contains('close')){
    document.getElementById('lightbox').classList.remove('show');
  }
}
window.openLightbox = openLightbox;
window.closeLightbox = closeLightbox;

/* ---------- 向量索引交互演示（s2 右栏） ---------- */
(function(){
  const N = 220, K = 6, GRID = 5;
  const COLORS = ['#6EA8FF','#B49CFF','#F0B54A','#4FD1B0','#E58FB0'];
  function mulberry32(a){
    return function(){
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  const rnd = mulberry32(0x5EED2026);
  const points = [];
  for(let c = 0; c < 5; c++){
    const ang = c * (Math.PI * 2 / 5) + 0.32;
    const cx = 0.5 + 0.27 * Math.cos(ang), cy = 0.5 + 0.27 * Math.sin(ang);
    for(let i = 0; i < N / 5; i++){
      const u = Math.max(1e-6, rnd()), v = rnd();
      const mag = Math.sqrt(-2 * Math.log(u));
      const g1 = mag * Math.cos(2 * Math.PI * v);
      const g2 = mag * Math.sin(2 * Math.PI * v);
      points.push({
        x: Math.min(0.985, Math.max(0.015, cx + g1 * 0.072)),
        y: Math.min(0.985, Math.max(0.015, cy + g2 * 0.072)),
        c
      });
    }
  }
  const cells = new Map();
  points.forEach(p => {
    const gx = Math.min(GRID - 1, Math.floor(p.x * GRID));
    const gy = Math.min(GRID - 1, Math.floor(p.y * GRID));
    const key = gx + ',' + gy;
    if(!cells.has(key)) cells.set(key, []);
    cells.get(key).push(p);
  });

  let mode = 'exact';
  let query = { x: 0.5 + 0.27 * Math.cos(0.32 + 2 * Math.PI / 5) + 0.02,
                y: 0.5 + 0.27 * Math.sin(0.32 + 2 * Math.PI / 5) + 0.01 };
  let hits = [], scanned = 0, probed = new Set(), lastTime = 0;
  let canvas, ctx, wrap, W = 0, H = 0, dragging = false;

  function d2(a, b){ const dx = a.x - b.x, dy = a.y - b.y; return dx * dx + dy * dy; }
  function exactTop(q){
    return points.map(p => ({ p, d: d2(p, q) })).sort((a, b) => a.d - b.d).slice(0, K);
  }
  function annTop(q){
    const [qx, qy] = cellKey(q);
    const seen = new Set();
    let cand = [];
    for(let ring = 0; ring < GRID && cand.length < K; ring++){
      for(let gx = qx - ring; gx <= qx + ring; gx++){
        for(let gy = qy - ring; gy <= qy + ring; gy++){
          if(Math.max(Math.abs(gx - qx), Math.abs(gy - qy)) !== ring) continue;
          if(gx < 0 || gy < 0 || gx >= GRID || gy >= GRID) continue;
          const key = gx + ',' + gy;
          if(seen.has(key)) continue;
          seen.add(key);
          const list = cells.get(key);
          if(!list) continue;
          list.forEach(p => cand.push({ p, d: d2(p, q) }));
        }
      }
    }
    return cand.sort((a, b) => a.d - b.d).slice(0, K);
  }
  function cellKey(p){
    const gx = Math.min(GRID - 1, Math.floor(p.x * GRID));
    const gy = Math.min(GRID - 1, Math.floor(p.y * GRID));
    return [gx, gy];
  }

  function runSearch(){
    const t0 = performance.now();
    scanned = 0; probed = new Set();
    let cand = [];
    if(mode === 'exact'){
      cand = points.map(p => ({ p, d: d2(p, query) }));
      scanned = points.length;
    }else{
      const [qx, qy] = cellKey(query);
      for(let ring = 0; ring < GRID && cand.length < K; ring++){
        for(let gx = qx - ring; gx <= qx + ring; gx++){
          for(let gy = qy - ring; gy <= qy + ring; gy++){
            if(Math.max(Math.abs(gx - qx), Math.abs(gy - qy)) !== ring) continue;
            if(gx < 0 || gy < 0 || gx >= GRID || gy >= GRID) continue;
            const key = gx + ',' + gy;
            if(probed.has(key)) continue;
            probed.add(key);
            const list = cells.get(key);
            if(!list) continue;
            scanned += list.length;
            list.forEach(p => cand.push({ p, d: d2(p, query) }));
          }
        }
      }
    }
    cand.sort((a, b) => a.d - b.d);
    hits = cand.slice(0, K);
    lastTime = performance.now() - t0;
  }

  /* ANN 平均召回率：固定种子 200 个查询点，比较分区索引 Top-K 与精确 KNN Top-K 的重合比例 */
  function computeAnnRecall(samples){
    const rand = mulberry32(0xA11CE2026);
    let hit = 0;
    for(let s = 0; s < samples; s++){
      const q = { x: rand(), y: rand() };
      const truth = new Set(exactTop(q).map(h => h.p));
      annTop(q).forEach(h => { if(truth.has(h.p)) hit++; });
    }
    return hit / (samples * K);
  }
  const ANN_RECALL = computeAnnRecall(200);

  function star(x, y, R, r){
    ctx.beginPath();
    for(let i = 0; i < 10; i++){
      const rad = i % 2 === 0 ? R : r;
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath();
  }

  function draw(){
    if(!canvas || !ctx || !wrap) return;
    const rect = wrap.getBoundingClientRect();
    if(rect.width < 10 || rect.height < 10) return;
    const dpr = window.devicePixelRatio || 1;
    if(canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)){
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    W = rect.width; H = rect.height;
    const pad = 16, iw = W - pad * 2, ih = H - pad * 2;
    const X = x => pad + x * iw, Y = y => pad + y * ih;

    ctx.clearRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(255,255,255,.055)';
    ctx.lineWidth = 1;
    for(let i = 1; i < GRID; i++){
      ctx.beginPath(); ctx.moveTo(X(i / GRID), pad); ctx.lineTo(X(i / GRID), H - pad); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(pad, Y(i / GRID)); ctx.lineTo(W - pad, Y(i / GRID)); ctx.stroke();
    }

    if(mode === 'ann'){
      probed.forEach(key => {
        const [gx, gy] = key.split(',').map(Number);
        ctx.fillStyle = 'rgba(240,181,74,.07)';
        ctx.fillRect(X(gx / GRID), Y(gy / GRID), iw / GRID, ih / GRID);
        ctx.strokeStyle = 'rgba(240,181,74,.32)';
        ctx.strokeRect(X(gx / GRID) + .5, Y(gy / GRID) + .5, iw / GRID - 1, ih / GRID - 1);
      });
    }

    const hitPts = new Set(hits.map(h => h.p));
    points.forEach(p => {
      const isHit = hitPts.has(p);
      let alpha = 0.82;
      if(mode === 'ann' && !isHit){
        const key = cellKey(p).join(',');
        alpha = probed.has(key) ? 0.55 : 0.14;
      }
      ctx.globalAlpha = alpha;
      ctx.fillStyle = COLORS[p.c];
      ctx.beginPath();
      ctx.arc(X(p.x), Y(p.y), isHit ? 2.8 : 2.1, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    hits.forEach(h => {
      ctx.strokeStyle = 'rgba(240,181,74,.55)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(X(query.x), Y(query.y)); ctx.lineTo(X(h.p.x), Y(h.p.y)); ctx.stroke();
    });
    hits.forEach(h => {
      ctx.strokeStyle = 'rgba(255,255,255,.85)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(X(h.p.x), Y(h.p.y), 5, 0, Math.PI * 2); ctx.stroke();
    });

    const qx = X(query.x), qy = Y(query.y);
    ctx.fillStyle = 'rgba(240,181,74,.16)';
    ctx.beginPath(); ctx.arc(qx, qy, 15, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(240,181,74,.6)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(qx, qy, 15, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#F0B54A';
    ctx.strokeStyle = 'rgba(0,0,0,.55)';
    ctx.lineWidth = 1;
    star(qx, qy, 8.5, 3.8);
    ctx.fill(); ctx.stroke();

    updateStats();
  }

  function updateStats(){
    const el = id => document.getElementById(id);
    if(el('vqScanned')) el('vqScanned').textContent = scanned;
    if(el('vqTotal')) el('vqTotal').textContent = points.length;
    if(el('vqOps')) el('vqOps').textContent = scanned;
    if(el('vqHits')) el('vqHits').textContent = hits.length;
    if(el('vqTime')) el('vqTime').textContent = lastTime < 0.01 ? '<0.01' : lastTime.toFixed(2);
    if(el('vqRecall')) el('vqRecall').textContent = (ANN_RECALL*100).toFixed(1) + '%';
  }

  function queryFromEvent(e){
    const r = canvas.getBoundingClientRect();
    const pad = 16;
    const nx = (e.clientX - r.left - pad) / Math.max(1, r.width - pad * 2);
    const ny = (e.clientY - r.top - pad) / Math.max(1, r.height - pad * 2);
    query.x = Math.min(1, Math.max(0, nx));
    query.y = Math.min(1, Math.max(0, ny));
    runSearch();
    draw();
  }

  window.initVectorQueryDemo = function(){
    canvas = document.getElementById('vqCanvas');
    if(!canvas || canvas.dataset.ready) return;
    canvas.dataset.ready = '1';
    wrap = canvas.parentElement;
    ctx = canvas.getContext('2d');

    canvas.addEventListener('pointerdown', e => {
      dragging = true;
      if(canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
      queryFromEvent(e);
    });
    canvas.addEventListener('pointermove', e => { if(dragging) queryFromEvent(e); });
    ['pointerup','pointercancel'].forEach(ev => canvas.addEventListener(ev, () => { dragging = false; }));

    document.querySelectorAll('.vq-mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        mode = btn.dataset.mode;
        document.querySelectorAll('.vq-mode-btn').forEach(b => b.classList.toggle('active', b === btn));
        runSearch();
        draw();
      });
    });

    if(window.ResizeObserver){
      new ResizeObserver(() => draw()).observe(wrap);
    }else{
      window.addEventListener('resize', draw);
    }
    runSearch();
    draw();
  };
})();

/* ---------- 小星眸 · AI 天文探索助手（悬浮角色 / 章节感知 / 在线 AI 优先 + 离线兜底） ---------- */
/* 纯前端静态站点，任何人打开都能直接提问，内嵌一个真实 DeepSeek Key（见下方 AI_EMBEDDED_KEY），失败/未配置时退回离线问答库 */
const AI_FAQ = [
  { kw:['黑洞','blackhole','black hole'], a:'黑洞是时空中引力极强、连光都无法逃逸的区域，边界称为"事件视界"。它通常由大质量恒星耗尽燃料后引力坍缩形成，2019 年 EHT 团队发布的 M87 黑洞影像是人类首张黑洞"照片"。' },
  { kw:['光年','ly','light year'], a:'光年是距离单位，指光在真空中沿直线传播一年所经过的距离，约 9.46 万亿公里，常被误认为时间单位，其实是不折不扣的"长度"单位。' },
  { kw:['红移','redshift'], a:'红移指天体发出的光谱线因天体远离观测者而向波长更长（红端）方向偏移的现象，是哈勃发现宇宙膨胀的关键证据，红移值越大通常意味着天体离我们越远、退行速度越快。' },
  { kw:['系外行星','exoplanet','太阳系外行星'], a:'系外行星指太阳系以外、围绕其他恒星公转的行星。常用凌星法（行星遮挡恒星光造成亮度轻微下降）和视向速度法（行星引力让恒星轻微摆动）探测，开普勒、TESS 等任务已发现数千颗。' },
  { kw:['超新星','supernova'], a:'超新星是大质量恒星演化末期的剧烈爆发（或白矮星吸积物质后失控热核反应），亮度可在短时间内暴增至整个星系的量级，残留物可能形成中子星或黑洞，也会把重元素抛散进星际空间。' },
  { kw:['宇宙年龄','宇宙多大','宇宙多老'], a:'根据普朗克卫星对宇宙微波背景辐射的观测，目前宇宙年龄的最佳估计约为 138 亿年。' },
  { kw:['星系','galaxy'], a:'星系是由恒星、气体、尘埃和暗物质通过引力束缚在一起的庞大天体系统，形态上常分为椭圆星系、旋涡星系（如银河系）和不规则星系。' },
  { kw:['银河系','milky way'], a:'银河系是太阳系所在的棒旋星系，直径约 10-18 万光年，包含约 1000-4000 亿颗恒星，太阳位于其中一条旋臂（猎户臂）上，距银心约 2.6 万光年。' },
  { kw:['中子星','neutron star'], a:'中子星是大质量恒星超新星爆发后留下的致密残骸，质量与太阳相当却只有城市大小，密度极高，快速自转的中子星会表现为脉冲星，周期性发出射电脉冲。' },
  { kw:['脉冲星','pulsar'], a:'脉冲星是高速自转、沿磁轴方向发射电磁波束的中子星，由于自转轴与磁轴不重合，电磁波束像灯塔一样周期性扫过地球，被观测为极其规律的脉冲信号。' },
  { kw:['大爆炸','宇宙起源','big bang'], a:'大爆炸理论认为宇宙起源于约 138 亿年前一个极高温高密度的状态，此后不断膨胀冷却，形成了今天的星系、恒星与元素；宇宙微波背景辐射是大爆炸遗留的"余晖"证据之一。' },
  { kw:['暗物质','dark matter'], a:'暗物质是一种不发光、不与电磁波明显相互作用、但通过引力效应（如星系旋转曲线异常）被推断存在的物质，目前估计占宇宙总质量-能量的约 27%，其本质仍是未解之谜。' },
  { kw:['暗能量','dark energy'], a:'暗能量是推动宇宙加速膨胀的一种假设性能量形式，占宇宙总质量-能量的约 68%，其物理本质尚不明确，是现代宇宙学最大的未解难题之一。' },
  { kw:['视差','parallax'], a:'视差法是测量恒星距离的基础方法：地球绕太阳公转时从不同位置观察同一颗恒星，它相对背景恒星会有微小位置偏移，利用这个偏移角三角计算出距离，适用于较近的恒星。' },
  { kw:['哈勃望远镜','hubble'], a:'哈勃空间望远镜于 1990 年发射，运行在约 540 公里高的近地轨道，不受大气扰动，拍摄了大量深空高清影像，是现代天文学最重要的观测设备之一。' },
  { kw:['韦伯望远镜','jwst','james webb'], a:'詹姆斯·韦伯空间望远镜（JWST）于 2021 年发射，主镜直径 6.5 米，主要在红外波段观测，位于日地 L2 拉格朗日点，能看到比哈勃更古老、更遥远的宇宙早期星系。' },
  { kw:['恒星','star','恒星演化'], a:'恒星是依靠核心核聚变发光发热的等离子体球，其一生取决于初始质量：类太阳恒星最终变为红巨星再演化为白矮星；大质量恒星则可能以超新星爆发收场，留下中子星或黑洞。' },
  { kw:['数据集','数据来源','多少天体','多少张','几件','56 件','56件'], a:'本演示的数据集是从 ESO / NASA / SDSS 等公开来源精选的 56 件真实天体档案（图像与光谱），并不存储完整巡天数据。页面提到的 LSST 370 亿天体、LAMOST DR13 3082 万条光谱是公开巡天项目的整体规模，用来说明天文数据的体量。' }
];
/* 章节配置：与 activateSlide 的 idx 一一对应（0=首页 1=01数据洪流 2=02科学产出 3=03智能升华）
   guide/questions 为各章引导语与推荐问题；facts 只描述页面中真实已实现的内容，供 AI 做上下文参考 */
const AI_CHAPTERS = [
  {
    name: '首页',
    guide: '你好呀，我是小星眸！准备好和我一起探索宇宙了吗？',
    questions: ['这个系统可以做什么？', '什么是天文向量检索？', '带我了解整个系统。'],
    facts: '系统是一个基于向量检索的海量天文多媒体交互探索平台，分为四章：首页封面、01 数据洪流、02 科学产出、03 智能升华。01 包含真实 SDSS 星系发射线光谱（可拖动红移）、向量检索技术架构、可交互的向量索引加速检索演示；02 包含四个子页：能力总览（相似天体查找、异常天体检测、跨波段匹配）、内容检索（形态相似检索 Demo、以图搜图 Demo、天体档案库）、跨模态融合（跨波段匹配 Demo、多模态联动 Demo）、数据可视化（CDS Aladin Lite 全天空漫游 Demo、t-SNE 三维可视化 Demo、光变曲线异常检测 Demo）；03 总结设计脉络与数据来源。'
  },
  {
    name: '01 数据洪流',
    guide: '面对海量天文数据，想知道如何快速找到相似天体吗？',
    questions: ['这个演示用了多少真实数据？', '向量检索是如何工作的？', 'KNN 和 ANN 有什么区别？', '光谱红移是什么意思？'],
    facts: '本章实际内容：真实 SDSS 星系发射线光谱（可拖动红移滑块观察谱线移动）、向量检索技术架构（Proxy 接入、Streaming 写入 + WAL 防丢、Data Node + 对象存储扩容、Query Node 向量索引）、可交互的向量索引加速检索演示。页面提到的 LSST、LAMOST 数字是公开巡天项目的整体规模；本演示数据集为 56 件精选真实天体档案，不存储完整巡天数据。'
  },
  {
    name: '02 科学产出',
    guide: '想体验以图搜图吗？我可以带你了解这些交互功能！',
    questions: ['如何使用以图搜图功能？', '什么是多模态联动？', '如何进行全天空漫游？', '如何操作三维可视化？'],
    facts: '本章是 02 科学产出，包含四个子页：能力总览（相似天体查找、异常天体检测、跨波段匹配）；内容检索（形态相似检索 Demo、以图搜图 Demo——基于真实 ESO 星系影像的颜色直方图做相似检索、天体档案库）；跨模态融合（跨波段匹配 Demo、多模态联动 Demo）；数据可视化（CDS Aladin Lite 全天空漫游 Demo、t-SNE 三维可视化 Demo 模拟示意、光变曲线异常检测 Demo 模拟示意）。其中 t-SNE 三维可视化与光变曲线异常检测为模拟示意数据，介绍时应如实说明。'
  },
  {
    name: '03 智能升华',
    guide: '从仰望星空到智能探索，想了解 AI 如何改变天文学吗？',
    questions: ['AI 如何帮助天文学家发现天体？', '这个系统有哪些创新点？', '系统使用了哪些数据来源？', '未来还可以如何改进？'],
    facts: '本章梳理从“寻美”到“智能”的设计脉络，并列出数据来源：SDSS、Milvus、ALMA Science Archive、SNAD、Aladin Lite、ESO、NRAO、EHT、Wikimedia Commons 等。'
  }
];
const AI_WELCOME_KEY = 'skygazer_xm_welcome_seen';
let aiChapterIdx = 0;
let aiChapterInitialized = false;
let aiRequestSeq = 0;
let aiComposing = false;
let aiWelcomeTimer = null, aiWelcomeHideTimer = null, aiWelcomeHideAt = 0, aiWelcomeRemain = 6000;
let aiGuideShowTimer = null, aiGuideHideTimer = null, aiNodTimer = null, aiFabPressTimer = null;

function findLocalFaq(text){
  const q = (text || '').toLowerCase();
  let best = null, bestScore = 0;
  AI_FAQ.forEach(item=>{
    let score = 0;
    item.kw.forEach(k=>{ if(q.includes(k.toLowerCase())) score++; });
    if(score > bestScore){ bestScore = score; best = item; }
  });
  return best;
}
function matchLocalFaq(text){
  const hit = findLocalFaq(text);
  return hit ? hit.a : '离线问答库里暂时没有覆盖这个问题，换个问法试试，或在联网环境下稍后重试。';
}
function aiEscapeHtml(s){
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function renderAiMarkdown(raw){
  const lines = String(raw).replace(/\r\n?/g,'\n').split('\n');
  const inline = s => aiEscapeHtml(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  let html = '', para = [], listType = null, inCode = false, codeBuf = [];
  const flushPara = ()=>{ if(para.length){ html += '<p>' + para.map(inline).join('<br>') + '</p>'; para = []; } };
  const closeList = ()=>{ if(listType){ html += '</' + listType + '>'; listType = null; } };
  for(const line of lines){
    if(/^```/.test(line.trim())){
      if(inCode){ html += '<pre><code>' + aiEscapeHtml(codeBuf.join('\n')) + '</code></pre>'; codeBuf = []; inCode = false; }
      else { flushPara(); closeList(); inCode = true; }
      continue;
    }
    if(inCode){ codeBuf.push(line); continue; }
    const t = line.trim();
    if(!t){ flushPara(); closeList(); continue; }
    const hd = t.match(/^#{1,6}\s+(.*)$/);
    const ul = t.match(/^[-*•]\s+(.*)$/);
    const ol = t.match(/^\d+[.)、]\s*(.*)$/);
    if(hd){ flushPara(); closeList(); html += '<p><strong>' + inline(hd[1]) + '</strong></p>'; continue; }
    if(ul){ flushPara(); if(listType !== 'ul'){ closeList(); html += '<ul>'; listType = 'ul'; } html += '<li>' + inline(ul[1]) + '</li>'; continue; }
    if(ol){ flushPara(); if(listType !== 'ol'){ closeList(); html += '<ol>'; listType = 'ol'; } html += '<li>' + inline(ol[1]) + '</li>'; continue; }
    closeList(); para.push(t);
  }
  if(inCode && codeBuf.length) html += '<pre><code>' + aiEscapeHtml(codeBuf.join('\n')) + '</code></pre>';
  flushPara(); closeList();
  return html || '<p>' + inline(String(raw)) + '</p>';
}
function hideAiEmptyState(){
  const empty = document.getElementById('aiEmpty');
  if(empty) empty.style.display = 'none';
}
function showAiEmptyState(){
  const empty = document.getElementById('aiEmpty');
  if(empty) empty.style.display = '';
}
function appendAiMsg(text, who, opts){
  const wrap = document.getElementById('aiMsgs');
  if(!wrap) return null;
  hideAiEmptyState();
  const div = document.createElement('div');
  div.className = 'ai-msg ' + who;
  if(who === 'bot'){
    const body = document.createElement('div');
    body.className = 'xm-msg-body';
    body.innerHTML = renderAiMarkdown(text);
    div.appendChild(body);
    if(opts && opts.note){
      const note = document.createElement('div');
      note.className = 'xm-msg-note';
      note.textContent = opts.note;
      div.appendChild(note);
    }
  }else{
    div.textContent = text;
  }
  wrap.appendChild(div);
  wrap.scrollTop = wrap.scrollHeight;
  return div;
}
function removeAiThinking(){
  const t = document.getElementById('aiThinking');
  if(t) t.remove();
}
function showAiThinking(){
  removeAiThinking();
  const wrap = document.getElementById('aiMsgs');
  if(!wrap) return;
  hideAiEmptyState();
  const div = document.createElement('div');
  div.className = 'ai-msg bot xm-thinking';
  div.id = 'aiThinking';
  div.innerHTML = '<span class="xm-dots" aria-hidden="true"><i></i><i></i><i></i></span><span>小星眸正在思考…</span>';
  wrap.appendChild(div);
  wrap.scrollTop = wrap.scrollHeight;
}
function aiErrorText(err){
  const msg = (err && err.message) || '';
  if(err && err.name === 'AbortError') return '请求超时（9 秒内未收到响应）';
  if(/^http \d+/.test(msg)) return 'AI 服务返回错误（' + msg.replace('http', 'HTTP') + '）';
  if(msg === 'empty response') return 'AI 服务返回了空内容';
  return '网络请求失败' + (msg ? '（' + msg + '）' : '');
}
function appendAiError(question, err){
  const wrap = document.getElementById('aiMsgs');
  if(!wrap) return;
  hideAiEmptyState();
  const div = document.createElement('div');
  div.className = 'ai-msg xm-error';
  const msg = document.createElement('div');
  msg.textContent = '小星眸暂时没能回答这个问题：' + aiErrorText(err) + '。';
  const retry = document.createElement('button');
  retry.type = 'button';
  retry.className = 'xm-retry-btn';
  retry.textContent = '重新发送';
  retry.addEventListener('click', ()=>{
    div.remove();
    aiRequestAnswer(question);
  });
  div.appendChild(msg);
  div.appendChild(retry);
  wrap.appendChild(div);
  wrap.scrollTop = wrap.scrollHeight;
}
function aiRequestAnswer(q){
  const key = AI_EMBEDDED_KEY;
  const seq = ++aiRequestSeq;
  const apply = fn => { if(seq === aiRequestSeq) fn(); };
  if(!key){
    apply(()=>appendAiMsg(matchLocalFaq(q), 'bot', { note: '离线问答库 · 关键词匹配，非 AI 生成' }));
    return;
  }
  showAiThinking();
  callOnlineAI(key, q, aiChapterIdx).then(text=>{
    apply(()=>{
      removeAiThinking();
      appendAiMsg(text, 'bot');
    });
  }).catch(err=>{
    apply(()=>{
      removeAiThinking();
      appendAiError(q, err);
      const hit = findLocalFaq(q);
      if(hit) appendAiMsg(hit.a, 'bot', { note: '离线问答库兜底 · 关键词匹配，非 AI 生成' });
    });
  });
}
function updateAiSendState(){
  const input = document.getElementById('aiInput');
  const btn = document.getElementById('aiSendBtn');
  if(btn) btn.disabled = !(input && input.value.trim());
}
function autoGrowAiInput(){
  const input = document.getElementById('aiInput');
  if(!input) return;
  input.style.height = 'auto';
  input.style.height = Math.min(input.scrollHeight, 104) + 'px';
}
/* 浏览器直连 DeepSeek Chat Completions API（OpenAI 兼容协议；DeepSeek 对跨域请求放行，纯前端静态站点可直接 fetch，无需自建后端代理）
   为了让任何打开本网页的人都能直接提问、无需各自填 Key，这里内嵌一个真实 DeepSeek Key——
   这意味着任何打开本页面源码/浏览器网络面板的人都能看到它。请务必在 DeepSeek 控制台给这个 Key 单独设置一个很低的消费额度上限，
   并在不再演示后随时可以删掉作废。留空字符串则相当于关闭在线功能，所有提问直接走离线问答库。 */
const AI_EMBEDDED_KEY = 'sk-b4e40452d585491a958b3166927649a2';
function aiSystemPrompt(chapterIdx){
  const ch = AI_CHAPTERS[chapterIdx] || AI_CHAPTERS[0];
  return '你是「巡天星眸」天文探索系统的 AI 助手「小星眸」。请用简洁清晰的中文回答天文学相关问题；如果问题与天文学无关，礼貌地引导对方回到天文话题。'
    + '用户当前正在浏览「' + ch.name + '」章节。'
    + '介绍本系统功能时只能依据以下真实内容，不要编造未实现的功能、数据或架构：' + ch.facts
    + '不确定的信息请如实说明不知道。';
}
function callOnlineAI(key, question, chapterIdx){
  const ctrl = new AbortController();
  const timeout = setTimeout(()=>ctrl.abort(), 9000);
  return fetch('https://api.deepseek.com/chat/completions', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'authorization': 'Bearer ' + key
    },
    signal: ctrl.signal,
    body: JSON.stringify({
      model: 'deepseek-flash',
      max_tokens: 400,
      messages: [
        { role: 'system', content: aiSystemPrompt(chapterIdx) },
        { role: 'user', content: question }
      ]
    })
  }).then(res=>{
    if(!res.ok) throw new Error('http ' + res.status);
    return res.json();
  }).then(data=>{
    const text = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if(!text) throw new Error('empty response');
    return text;
  }).finally(()=>clearTimeout(timeout));
}
function sendAiMessage(textOverride){
  const input = document.getElementById('aiInput');
  const fromOverride = typeof textOverride === 'string';
  const q = (fromOverride ? textOverride : (input && input.value) || '').trim();
  if(!q) return;
  if(!fromOverride && input){
    input.value = '';
    input.style.height = 'auto';
  }
  updateAiSendState();
  appendAiMsg(q, 'user');
  aiRequestAnswer(q);
}
window.sendAiMessage = sendAiMessage;

/* ---------- 欢迎气泡 / 章节引导气泡 ---------- */
function welcomeSeen(){
  try{ return sessionStorage.getItem(AI_WELCOME_KEY) === '1'; }catch(e){ return false; }
}
function markWelcomeSeen(){
  try{ sessionStorage.setItem(AI_WELCOME_KEY, '1'); }catch(e){}
}
function hideWelcomeBubble(){
  const b = document.getElementById('xmWelcome');
  if(b) b.classList.remove('show');
  if(aiWelcomeHideTimer){ clearTimeout(aiWelcomeHideTimer); aiWelcomeHideTimer = null; }
  markWelcomeSeen();
}
function showWelcomeBubble(){
  const b = document.getElementById('xmWelcome');
  if(!b || welcomeSeen()) return;
  hideGuideBubble();
  b.classList.add('show');
  markWelcomeSeen();
  aiWelcomeRemain = 6000;
  aiWelcomeHideAt = Date.now();
  aiWelcomeHideTimer = setTimeout(()=>hideWelcomeBubble(), aiWelcomeRemain);
}
function scheduleAiWelcome(){
  if(welcomeSeen()) return;
  if(aiWelcomeTimer) clearTimeout(aiWelcomeTimer);
  aiWelcomeTimer = setTimeout(()=>{
    aiWelcomeTimer = null;
    const panel = document.getElementById('aiChatPanel');
    if(panel && panel.classList.contains('show')){ markWelcomeSeen(); return; }
    showWelcomeBubble();
  }, 2000);
}
function pauseWelcomeTimer(){
  const b = document.getElementById('xmWelcome');
  if(!b || !b.classList.contains('show') || !aiWelcomeHideTimer) return;
  clearTimeout(aiWelcomeHideTimer);
  aiWelcomeHideTimer = null;
  aiWelcomeRemain = Math.max(0, aiWelcomeRemain - (Date.now() - aiWelcomeHideAt));
}
function resumeWelcomeTimer(){
  const b = document.getElementById('xmWelcome');
  if(!b || !b.classList.contains('show') || aiWelcomeHideTimer) return;
  aiWelcomeHideAt = Date.now();
  aiWelcomeHideTimer = setTimeout(()=>hideWelcomeBubble(), aiWelcomeRemain);
}
function cancelGuideShow(){
  if(aiGuideShowTimer){ clearTimeout(aiGuideShowTimer); aiGuideShowTimer = null; }
}
function cancelGuideHide(){
  if(aiGuideHideTimer){ clearTimeout(aiGuideHideTimer); aiGuideHideTimer = null; }
}
function hideGuideBubble(){
  cancelGuideShow();
  cancelGuideHide();
  const g = document.getElementById('xmGuide');
  if(g) g.classList.remove('show');
}
function scheduleGuideShow(){
  cancelGuideShow();
  aiGuideShowTimer = setTimeout(()=>{
    aiGuideShowTimer = null;
    const panel = document.getElementById('aiChatPanel');
    if(panel && panel.classList.contains('show')) return;
    const w = document.getElementById('xmWelcome');
    if(w && w.classList.contains('show')) return;
    const g = document.getElementById('xmGuide');
    if(g) g.classList.add('show');
  }, 300);
}
function scheduleGuideHide(){
  cancelGuideHide();
  aiGuideHideTimer = setTimeout(()=>{
    aiGuideHideTimer = null;
    const g = document.getElementById('xmGuide');
    if(g) g.classList.remove('show');
  }, 300);
}

/* ---------- 章节感知：引导语 / 上下文栏 / 推荐问题 ---------- */
function renderAiChapter(){
  const ch = AI_CHAPTERS[aiChapterIdx] || AI_CHAPTERS[0];
  const gt = document.getElementById('xmGuideText');
  if(gt) gt.textContent = ch.guide;
  const ctx = document.getElementById('aiContextText');
  if(ctx) ctx.textContent = '当前探索 · ' + ch.name;
  const eg = document.getElementById('aiEmptyGuide');
  if(eg) eg.textContent = ch.guide;
  const list = document.getElementById('aiRecList');
  if(!list) return;
  const STAR = '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><polygon points="12,2 14.4,9.6 22,12 14.4,14.4 12,22 9.6,14.4 2,12 9.6,9.6" fill="currentColor"/></svg>';
  const ARROW = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="M13 6l6 6-6 6"/></svg>';
  list.innerHTML = '';
  ch.questions.forEach(q=>{
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'xm-rec-btn';
    const star = document.createElement('span');
    star.className = 'xm-rec-star';
    star.innerHTML = STAR;
    const txt = document.createElement('span');
    txt.className = 'xm-rec-txt';
    txt.textContent = q;
    const arrow = document.createElement('span');
    arrow.className = 'xm-rec-arrow';
    arrow.innerHTML = ARROW;
    btn.appendChild(star);
    btn.appendChild(txt);
    btn.appendChild(arrow);
    btn.addEventListener('click', ()=>sendAiMessage(q));
    list.appendChild(btn);
  });
}
function nodAiFab(){
  const fab = document.getElementById('aiFab');
  if(!fab) return;
  fab.classList.remove('nod');
  void fab.offsetWidth;
  fab.classList.add('nod');
  if(aiNodTimer) clearTimeout(aiNodTimer);
  aiNodTimer = setTimeout(()=>{ fab.classList.remove('nod'); aiNodTimer = null; }, 660);
}
function onAiChapterChange(idx){
  const safe = Math.max(0, Math.min(AI_CHAPTERS.length - 1, idx));
  const changed = safe !== aiChapterIdx;
  aiChapterIdx = safe;
  renderAiChapter();
  if(aiChapterInitialized && changed) nodAiFab();
  aiChapterInitialized = true;
}
window.onAiChapterChange = onAiChapterChange;

/* ---------- 对话窗口开关 / 清空 / 最小化 ---------- */
function hideAiConfirm(){
  const c = document.getElementById('aiConfirm');
  if(c) c.classList.remove('show');
}
function updateMinBtn(){
  const btn = document.getElementById('aiMinBtn');
  const panel = document.getElementById('aiChatPanel');
  if(!btn || !panel) return;
  const min = panel.classList.contains('minimized');
  btn.title = min ? '展开' : '最小化';
  btn.setAttribute('aria-label', min ? '展开对话窗口' : '最小化对话窗口');
}
function clearAiConversation(){
  aiRequestSeq++;
  removeAiThinking();
  const wrap = document.getElementById('aiMsgs');
  if(wrap){
    wrap.querySelectorAll('.ai-msg').forEach(el=>el.remove());
  }
  showAiEmptyState();
  hideAiConfirm();
}
function openAiChat(){
  const el = document.getElementById('aiChatPanel');
  if(!el) return;
  if(aiWelcomeTimer){ clearTimeout(aiWelcomeTimer); aiWelcomeTimer = null; }
  hideWelcomeBubble();
  hideGuideBubble();
  el.classList.remove('minimized');
  updateMinBtn();
  hideAiConfirm();
  el.classList.add('show');
  el.setAttribute('aria-hidden', 'false');
  const root = document.getElementById('xmRoot');
  if(root) root.classList.add('chat-open');
  updateAiSendState();
  setTimeout(()=>{
    const input = document.getElementById('aiInput');
    if(input && el.classList.contains('show')) input.focus();
  }, 80);
}
function closeAiChat(){
  const el = document.getElementById('aiChatPanel');
  if(!el || !el.classList.contains('show')) return;
  el.classList.remove('show');
  el.setAttribute('aria-hidden', 'true');
  hideAiConfirm();
  const root = document.getElementById('xmRoot');
  if(root) root.classList.remove('chat-open');
  setTimeout(()=>{
    if(!el.classList.contains('show')){
      const fab = document.getElementById('aiFab');
      if(fab) fab.focus({ preventScroll: true });
    }
  }, 320);
}
function toggleAiChat(){
  const el = document.getElementById('aiChatPanel');
  if(!el) return;
  if(el.classList.contains('show')) closeAiChat(); else openAiChat();
}
window.openAiChat = openAiChat;
window.closeAiChat = closeAiChat;
window.toggleAiChat = toggleAiChat;

function initAiChat(){
  const fab = document.getElementById('aiFab');
  const panel = document.getElementById('aiChatPanel');
  const input = document.getElementById('aiInput');
  const sendBtn = document.getElementById('aiSendBtn');
  const welcome = document.getElementById('xmWelcome');
  const guide = document.getElementById('xmGuide');

  renderAiChapter();

  if(fab){
    fab.addEventListener('click', ()=>{
      fab.classList.add('pressing');
      if(aiFabPressTimer) clearTimeout(aiFabPressTimer);
      aiFabPressTimer = setTimeout(()=>{ fab.classList.remove('pressing'); aiFabPressTimer = null; }, 130);
      openAiChat();
    });
    fab.addEventListener('mouseenter', ()=>{
      pauseWelcomeTimer();
      cancelGuideHide();
      scheduleGuideShow();
    });
    fab.addEventListener('mouseleave', ()=>{
      resumeWelcomeTimer();
      scheduleGuideHide();
    });
  }
  if(welcome){
    welcome.addEventListener('click', e=>{
      if(e.target.closest('.xm-bubble-close')) return;
      hideWelcomeBubble();
      openAiChat();
    });
    welcome.addEventListener('mouseenter', ()=>{ pauseWelcomeTimer(); cancelGuideHide(); });
    welcome.addEventListener('mouseleave', ()=>{ resumeWelcomeTimer(); });
    const wc = document.getElementById('xmWelcomeClose');
    if(wc) wc.addEventListener('click', e=>{ e.stopPropagation(); hideWelcomeBubble(); });
  }
  if(guide){
    guide.addEventListener('click', e=>{
      if(e.target.closest('.xm-bubble-close')) return;
      hideGuideBubble();
      openAiChat();
    });
    guide.addEventListener('mouseenter', ()=>{ cancelGuideHide(); pauseWelcomeTimer(); });
    guide.addEventListener('mouseleave', ()=>{ scheduleGuideHide(); resumeWelcomeTimer(); });
    const gc = document.getElementById('xmGuideClose');
    if(gc) gc.addEventListener('click', e=>{ e.stopPropagation(); hideGuideBubble(); });
  }

  const clearBtn = document.getElementById('aiClearBtn');
  if(clearBtn) clearBtn.addEventListener('click', e=>{
    e.stopPropagation();
    const c = document.getElementById('aiConfirm');
    if(c) c.classList.toggle('show');
  });
  const okBtn = document.getElementById('aiConfirmOk');
  if(okBtn) okBtn.addEventListener('click', clearAiConversation);
  const cancelBtn = document.getElementById('aiConfirmCancel');
  if(cancelBtn) cancelBtn.addEventListener('click', hideAiConfirm);
  const minBtn = document.getElementById('aiMinBtn');
  if(minBtn) minBtn.addEventListener('click', ()=>{
    if(!panel) return;
    const min = panel.classList.toggle('minimized');
    updateMinBtn();
    if(!min && input) setTimeout(()=>input.focus(), 50);
  });
  const closeBtn = document.getElementById('aiCloseBtn');
  if(closeBtn) closeBtn.addEventListener('click', closeAiChat);
  document.addEventListener('click', e=>{
    const c = document.getElementById('aiConfirm');
    if(c && c.classList.contains('show') && !e.target.closest('#aiConfirm') && !e.target.closest('#aiClearBtn')) hideAiConfirm();
  });

  if(input){
    input.addEventListener('input', ()=>{ updateAiSendState(); autoGrowAiInput(); });
    input.addEventListener('compositionstart', ()=>{ aiComposing = true; });
    input.addEventListener('compositionend', ()=>{ aiComposing = false; });
    input.addEventListener('keydown', e=>{
      if(e.key === 'Enter' && !e.shiftKey){
        if(e.isComposing || aiComposing || e.keyCode === 229) return;
        e.preventDefault();
        sendAiMessage();
      }
    });
  }
  if(sendBtn) sendBtn.addEventListener('click', ()=>sendAiMessage());
  updateAiSendState();

  document.addEventListener('keydown', e=>{
    if(e.key !== 'Escape') return;
    const c = document.getElementById('aiConfirm');
    if(c && c.classList.contains('show')){ hideAiConfirm(); return; }
    if(panel && panel.classList.contains('show')) closeAiChat();
  });

  scheduleAiWelcome();
}

/* ---------- init ---------- */
document.addEventListener('DOMContentLoaded', ()=>{
  initSpectrumChart();
  initZSlider();
  initLinkChart();
  buildGallery();
  initArchive();
  initMorphGrid();
  initAladin();
  initCluster3D();
  initVectorQueryDemo();
  initAiChat();
  activateSlide(0);
});
