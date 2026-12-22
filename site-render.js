// Public pages: render the managed content without changing their layout or CSS.
(() => {
  const D = window.SITE_DATA;
  if (!D) return;
  const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const safeUrl = value => {
    try { const u = new URL(value); return ['http:','https:'].includes(u.protocol) ? u.href : ''; }
    catch { return ''; }
  };
  window.safePaperUrl = safeUrl;
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const sorted = [...D.publications].sort((a,b)=>(Number(b.year)-Number(a.year))||(months.indexOf(b.month)-months.indexOf(a.month)));
  window.PUBLICATIONS = sorted;
  window.renderManagedSite = lang => {
    const $ = s=>document.querySelector(s), all = s=>[...document.querySelectorAll(s)];
    const set = (s,t)=>all(s).forEach(el=>el.textContent=t??'');
    const inner=(s,t)=>{const node=$(s);if(node)node.innerHTML=t;};
    const field=(obj,key)=>obj[key+(lang==='en'?'En':'Zh')]||obj[key+'Zh']||obj[key+'En']||'';
    const f=(obj,key)=>esc(field(obj,key));
    const p=D.profile;
    if ($('.hero')) {
      set('.cn-name',p.nameZh);set('.en-name',p.nameEn);set('.hero .role',field(p,'role'));set('.hero-statement',field(p,'statement'));
      set('.eyebrow',p.eyebrow);set('.about-lead p',field(p,'about'));set('.about-notes div:nth-child(1) span',field(p,'position'));
      set('.about-notes div:nth-child(2) span',p.focus);set('.about-notes div:nth-child(3) span',p.email);
      set('.portrait-wrap figcaption b',p.portraitCaption);set('.portrait-wrap figcaption span',p.location);
      set('.signal-grid>div:nth-child(1) strong',D.publications.length);
      set('.signal-grid>div:nth-child(2) strong',field(p,'lead'));
      set('.signal-grid>div:nth-child(3) strong',D.projects.length);
      set('.signal-grid>div:nth-child(4) strong',D.research.length);
      set('footer .footer-inner>div:first-child>p',p.nameEn.toUpperCase()+' / '+p.nameZh);
      set('footer h2',field(p,'quote'));
      document.title=p.nameEn+' / '+p.nameZh;
      const portrait=$('.portrait-wrap img');if(portrait)portrait.alt=p.nameEn+' / '+p.nameZh;
      inner('.timeline',D.journey.map(a=>'<article><time>'+esc(a.period)+'</time><div><h3>'+f(a,'title')+'</h3><p>'+f(a,'description')+'</p></div></article>').join(''));
      inner('.pillar-grid',D.research.map((a,i)=>'<article class="pillar reveal visible"><span>'+String(i+1).padStart(2,'0')+'</span><h3>'+f(a,'title')+'</h3><p>'+f(a,'description')+'</p><div class="mini-tags">'+(a.tags||[]).map(tag=>'<i>'+esc(tag)+'</i>').join('')+'</div></article>').join(''));
      inner('.project-list',D.projects.map(a=>'<article class="project reveal visible'+(a.featured?' featured':'')+'"><div class="project-year">'+esc(a.period)+'</div><div><div class="project-agency">'+f(a,'agency')+'</div><h3>'+f(a,'title')+'</h3><p>'+esc(a.description)+'</p></div><b class="project-mark">'+esc(a.mark)+'</b></article>').join(''));
      const selected=sorted.filter(p=>Number(p.selectedOrder)>0).sort((a,b)=>Number(a.selectedOrder)-Number(b.selectedOrder));
      inner('.selected-grid',selected.map((a,i)=>{const url=safeUrl(a.url)||safeUrl(a.doi?'https://doi.org/'+a.doi:'');return '<article class="selected reveal visible'+(i===0?' featured':'')+'"><div class="selected-top"><span>'+esc(a.selectedVenue||a.venue).toUpperCase()+' · '+esc(a.year)+'</span><div><b>CAS '+esc(a.cas||'N/A')+'</b><b>5Y MAX IF '+esc(a.peakIF||'N/A')+'</b></div></div>'+(a.code?'<p class="paper-code">'+esc(a.code)+'</p>':'')+'<h3>'+esc(a.title)+'</h3><p class="authors">'+(a.authors||[]).map(b=>b===p.nameEn?'<strong>'+esc(b)+'</strong>':esc(b)).join(', ')+'</p>'+(url?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">DOI ↗</a>':'')+'</article>';}).join(''));
      const courses=all('.course-list');['undergraduate','graduate'].forEach((level,i)=>{if(courses[i])courses[i].innerHTML=D.courses.filter(c=>c.level===level).map(a=>'<li><div><strong>'+f(a,'title')+'</strong><small>'+f(a,'description')+'</small></div></li>').join('');});
      inner('.beyond-list',D.achievements.map(a=>'<li>'+f(a,'title')+'</li>').join(''));
      inner('.service-grid',D.service.map(a=>'<article class="service-item reveal visible"><span>'+esc(a.period)+'</span><h3>'+f(a,'title')+'</h3><p>'+esc(a.label)+'</p></article>').join(''));
      inner('.patent-list',D.patents.map(a=>'<article class="patent-feature reveal visible"><div class="patent-kicker"><span>'+esc(a.year)+'</span><b>'+f(a,'kind')+'</b></div><div class="patent-body"><h3>'+f(a,'title')+'</h3><p>'+f(a,'description')+'</p></div><div class="patent-status"><span>'+f(a,'status')+'</span></div></article>').join(''));
      inner('.talk-list',D.talks.map(a=>'<article class="talk-item reveal visible"><div class="talk-year">'+esc(a.year)+'</div><div class="talk-main"><h3>'+f(a,'title')+'</h3></div><div class="talk-type">'+f(a,'type')+'</div></article>').join(''));
    } else {
      set('footer .footer-inner>div:first-child>p',p.nameEn.toUpperCase()+' / '+p.nameZh);
      document.title='Publications — '+p.nameEn;
    }
    all('a').forEach(a=>{
      const txt=a.textContent.trim();
      const key=({ORCID:'orcid',RESEARCHGATE:'researchgate',GITHUB:'github'})[txt];
      if(key){const href=safeUrl(p[key]);if(href)a.href=href;else a.removeAttribute('href');}
      if(txt.startsWith('EMAIL')&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email))a.href='mailto:'+p.email;
    });
  };
})();
