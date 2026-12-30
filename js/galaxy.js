/* Universo vivo: uma representação visual somente-leitura dos resultados existentes. */
(function (global) {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const MAX_STARS = 24;

  // Cada estrela é uma atividade; trilhas longas são agrupadas sem arredondar o progresso.
  // A posição do grupo não depende de acertos, tentativas ou da atividade selecionada.
  function model(entries, current = -1) {
    const total = entries.length, count = Math.min(total, MAX_STARS);
    const done = entries.filter(Boolean).length;
    const stars = Array.from({ length: count }, (_, i) => {
      const start = Math.floor(i * total / count), end = Math.floor((i + 1) * total / count);
      const completed = entries.slice(start, end).filter(Boolean).length;
      return {
        start, end, completed, size: end - start,
        active: current >= start && current < end,
        state: completed === end - start ? 'done' : completed ? 'partial' : 'pending',
        x: count === 1 ? 160 : 15 + 290 * i / (count - 1),
        y: 26 + Math.sin(i * 1.41 + .4) * 10 + Math.cos(i * .5) * 4,
      };
    });
    return { total, done, stars };
  }

  function svg(tag, attrs) {
    const node = document.createElementNS(NS, tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
    return node;
  }
  function node(tag, cls, text) {
    const el = document.createElement(tag); el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }

  function paint(host, entries, options = {}) {
    const data = model(entries, options.current);
    host.hidden = data.total === 0;
    if (!data.total) return;
    const label = options.label || 'Constelação de aprendizagem';
    const countText = data.done + ' de ' + data.total + ' ' + (options.unit || 'concluídas');
    const map = svg('svg', { viewBox: '0 0 320 54', class: 'galaxy-map', 'aria-hidden': 'true', focusable: 'false' });
    const stars = data.stars;
    // Poeira estelar decorativa: não representa itens, pontos ou acertos.
    const dust = svg('g', { class: 'galaxy-dust' });
    for (let i = 0; i < 26; i++) dust.append(svg('circle', {
      cx: 7 + ((i * 113 + 19) % 306), cy: 4 + ((i * 31 + 7) % 46), r: i % 7 === 0 ? .8 : .45,
    }));
    map.append(dust);
    for (let i = 1; i < stars.length; i++) {
      const a = stars[i - 1], b = stars[i];
      // A linha representa a sequência da trilha, não uma dependência pedagógica ou domínio.
      const cls = a.state === 'done' && b.state === 'done' ? 'galaxy-link is-lit' : 'galaxy-link';
      map.append(svg('path', { d: 'M ' + a.x + ' ' + a.y + ' Q ' + ((a.x + b.x) / 2) + ' ' + ((a.y + b.y) / 2 - 5) + ' ' + b.x + ' ' + b.y, class: cls }));
    }
    stars.forEach(s => {
      const g = svg('g', { class: 'galaxy-star ' + s.state + (s.active ? ' is-current' : '') });
      if (s.active) g.append(svg('circle', { cx: s.x, cy: s.y, r: 6.3, class: 'galaxy-ring' }));
      g.append(svg('circle', { cx: s.x, cy: s.y, r: stars.length > 16 ? 2.7 : 3.6, class: 'galaxy-point' }));
      map.append(g);
    });
    const summary = node('div', 'galaxy-summary');
    summary.append(node('span', 'galaxy-label', label), node('span', 'galaxy-count', countText));
    const old = host.dataset.completed;
    const sameSequence = host.dataset.sequence === String(options.sequence || '');
    host.dataset.completed = String(data.done);
    host.dataset.sequence = String(options.sequence || '');
    host.setAttribute('aria-label', label + '. ' + countText + (data.total > MAX_STARS ? '. As estrelas agrupam itens.' : '. Cada estrela representa um item da sequência.'));
    host.replaceChildren(summary, map);
    host.classList.toggle('galaxy-reveal', sameSequence && old != null && data.done > Number(old));
  }

  // A camada visual é opcional e não interfere com a atividade ou com o salvamento.
  function after(anchor, entries, options) {
    if (!anchor || !anchor.parentNode) return;
    try {
      let host = anchor.nextElementSibling;
      if (!host || !host.classList.contains('activity-galaxy')) {
        host = node('div', 'activity-galaxy');
        host.setAttribute('role', 'group');
        anchor.after(host);
      }
      paint(host, entries, options);
    } catch (error) { /* Se o recurso visual falhar, a atividade permanece disponível. */ }
  }

  // Seis regiões fixas, correspondentes às métricas que já alimentam o radar.
  // Um brilho de satélite é uma representação aproximada; a legenda é a fração exata.
  function overviewModel(metrics) {
    const centers = [[116,65],[384,53],[488,138],[390,231],[142,231],[72,151]];
    const colors = ['#a7d9ff','#7ce3ed','#beaafe','#8ecbf8','#8ce5bf','#d8bbf9'];
    return metrics.slice(0,6).map(( metric, i) => {
      const value = Number(metric.progress);
      const ratio = Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
      const [x,y] = centers[i];
      const satellites = Array.from({ length: 7 }, (_, j) => {
        const a = j * 2.39996 + i * .66, r = 20 + (j % 3) * 8;
        return { x:x + Math.cos(a)*r, y:y + Math.sin(a)*r*.8, lit:j < Math.floor(ratio*7) };
      });
      return { label: String(metric.label), ratio, percent:Math.round(ratio*100), x,y,color:colors[i],satellites };
    });
  }

  function overview(metrics) {
    try {
      const regions = overviewModel(metrics);
      const shell = node('section','universe-card');
      shell.setAttribute('aria-label','Meu universo de aprendizagem');
      const intro = node('div','universe-intro');
      intro.append(node('h2','universe-title','Meu universo'),
        node('p','universe-subtitle','Cada aprendizado revela uma nova conexão.'));
      const legend = node('ul','universe-legend');
      regions.forEach(region => {
        const li = document.createElement('li');
        const key = node('span','universe-key' + (region.ratio === 0 ? ' is-pending' : ''));
        key.style.setProperty('--node',region.color); key.setAttribute('aria-hidden','true');
        li.append(key,node('span','universe-skill',region.label),node('span','universe-value',region.percent+'%'));
        legend.append(li);
      });
      intro.append(legend);
      const map = svg('svg',{viewBox:'0 0 560 286',class:'universe-viz','aria-hidden':'true',focusable:'false'});
      const cx=280,cy=146;
      // Campo de estrelas fixo, sem alterar ou simular o progresso.
      for (let i=0;i<113;i++) {
        const x=8+((i*173+41)%544),y=7+((i*83+11)%272);
        map.append(svg('circle',{cx:x,cy:y,r:i%13===0?1.05:.45,class:'universe-dust',opacity:i%13===0?.65:.22}));
      }
      map.append(svg('ellipse',{cx,cy,rx:196,ry:91,transform:'rotate(-22 280 146)',class:'universe-arc'}),
        svg('ellipse',{cx,cy,rx:168,ry:113,transform:'rotate(27 280 146)',class:'universe-arc'}));
      regions.forEach(region => {
        const group = svg('g',{style:'--node:'+region.color});
        const dx=region.x-cx,dy=region.y-cy;
        group.append(svg('path',{d:'M '+cx+' '+cy+' Q '+(cx+dx*.48-dy*.19)+' '+(cy+dy*.48+dx*.19)+' '+region.x+' '+region.y,
          class:'universe-edge'+(region.ratio>0?' is-lit':'')}));
        region.satellites.forEach((star,index) => {
          group.append(svg('line',{x1:region.x,y1:region.y,x2:star.x,y2:star.y,class:'universe-edge'+(star.lit?' is-lit':'')}),
            svg('circle',{cx:star.x,cy:star.y,r:index%3===0?2.2:1.65,class:'universe-star'+(star.lit?' is-lit':'')}));
        });
        group.append(svg('circle',{cx:region.x,cy:region.y,r:10,class:'universe-anchor-ring'}),
          svg('circle',{cx:region.x,cy:region.y,r:5.2,class:'universe-anchor'+(region.ratio>0?' is-lit':'')}));
        const label = svg('text',{x:region.x,y:region.y+43,class:'universe-svg-label'});
        label.textContent=region.label; group.append(label); map.append(group);
      });
      map.append(svg('circle',{cx,cy,r:23,class:'universe-arc'}),svg('circle',{cx,cy,r:13,class:'universe-anchor-ring',style:'--node:#b2e5ff'}),
        svg('circle',{cx,cy,r:6.5,class:'universe-center'}));
      const center = svg('text',{x:cx,y:cy+34,class:'universe-center-label'});
      center.textContent='Você';map.append(center);
      shell.append(intro,map);
      return shell;
    } catch (error) { return null; }
  }

  // Céu do portal de entrada, somente decorativo e desenhado uma vez por tamanho.
  // Não há áudio, animação contínua ou chamadas de rede.
  function portal(canvas) {
    if (!canvas || typeof ResizeObserver === 'undefined') return;
    try {
      const ctx=canvas.getContext('2d'); if (!ctx) return;
      const paint=()=>{
        const box=canvas.getBoundingClientRect(), W=box.width,H=box.height;
        if (!W || !H) return;
        const dpr=Math.min(window.devicePixelRatio||1,2);
        canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
        ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
        let seed=63217;
        const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
        const glow=(x,y,r,rgba)=>{
          const g=ctx.createRadialGradient(x,y,0,x,y,r);
          g.addColorStop(0,rgba);g.addColorStop(1,'rgba(30,53,110,0)');ctx.fillStyle=g;
          ctx.fillRect(x-r,y-r,r*2,r*2);
        };
        glow(W*.17,H*.40,Math.min(W*.4,H*.65),'rgba(95,103,217,.22)');
        glow(W*.82,H*.64,Math.min(W*.4,H*.65),'rgba(64,145,197,.20)');
        const count=Math.min(650,Math.max(150,Math.round(W*H/1700)));
        for(let i=0;i<count;i++){
          const x=random()*W,y=random()*H,r=.25+Math.pow(random(),4)*1.2,a=.12+random()*.48;
          ctx.fillStyle='rgba(193,218,255,'+a+')';ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
        }
        const clusters=[[.10,.22],[.26,.55],[.10,.79],[.88,.21],[.75,.49],[.91,.81]];
        clusters.forEach(([x,y],i)=>{
          const c={x:x*W,y:y*H}; const points=[c];
          for(let j=0;j<8;j++){
            const a=j*2.39996+i*.9,r=(.025+random()*.12)*Math.min(W,H);
            points.push({x:c.x+Math.cos(a)*r,y:c.y+Math.sin(a)*r});
          }
          points.slice(1).forEach(p=>{
            ctx.beginPath();ctx.moveTo(c.x,c.y);ctx.lineTo(p.x,p.y);ctx.strokeStyle='rgba(143,183,237,.29)';ctx.lineWidth=1;ctx.stroke();
          });
          points.forEach((p,j)=>{glow(p.x,p.y,j?9:25,'rgba(111,181,249,.30)'); ctx.beginPath();
            ctx.arc(p.x,p.y,j?1.4:2.6,0,Math.PI*2);ctx.fillStyle=j?'#b5d9f4':'#d8f7ff';ctx.fill();});
        });
      };
      new ResizeObserver(paint).observe(canvas);paint();
    } catch (error) { /* O fundo CSS continua disponível. */ }
  }

  const api = { model, after, overviewModel, overview, portal };
  global.EAGalaxy = api;
  if (typeof document !== 'undefined') portal(document.querySelector('.galaxy-portal'));
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
