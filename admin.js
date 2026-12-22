(() => {
  'use strict';
  const $ = id=>document.getElementById(id);
  const text = (tag,content,cls)=>{const e=document.createElement(tag);e.textContent=content??'';if(cls)e.className=cls;return e;};
  const button=(name,fn,opts={})=>{const e=text('button',name,opts.className);e.type='button';e.disabled=!!opts.disabled;e.onclick=fn;return e;};
  const clone = value=>JSON.parse(JSON.stringify(value));
  const F=(key,label,type='text',opts={})=>({key,label,type,...opts});
  const bilingual=(key,label,type='text',req=false)=>[F(key+'Zh',label+'（中文）',type,{required:req}),F(key+'En',label+'（英文，可选）',type)];
  const categories={
    publications:{label:'论文成果',fields:[F('title','论文标题','textarea',{required:true}),F('authors','作者列表','list',{required:true,hint:'每行一位作者，也可用逗号分隔；请按正式发表顺序填写。'}),F('year','发表年份','number',{required:true,min:1900,max:2200}),F('month','发表月份','select',{choices:[['','未填写'],...['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].map((m,i)=>[m,(i+1)+' 月'])]}),F('venue','期刊 / 平台','text',{required:true}),F('type','成果类型','select',{choices:[['article','期刊论文'],['preprint','预印本']]}),F('doi','DOI','text',{hint:'仅填写 DOI 或 DOI 链接；可以留空。'}),F('url','论文网页','url',{hint:'若留空且填写 DOI，将自动生成 DOI 链接。'}),F('cas','中科院最高分区','text',{hint:'取大类及所有小类中最佳分区，例如 1区、2区 · TOP；无分区填写 N/A。'}),F('peakIF','近五年最高 IF（5Y Max IF）'),F('note','备注'),F('selectedOrder','代表性论文排序','number',{min:0,max:999,hint:'0 或留空：不在首页展示；1、2、3…：依次展示。'}),F('code','代表作方法简称'),F('selectedVenue','首页期刊简称')]},
    profile:{label:'个人信息',fields:[F('nameZh','中文姓名','text',{required:true}),F('nameEn','英文姓名','text',{required:true}),...bilingual('role','主页职称','text',true),...bilingual('statement','主页介绍语','textarea'),...bilingual('about','个人简介','textarea'),...bilingual('position','单位与职称','text'),F('focus','研究领域'),F('eyebrow','主页顶部学术关键词'),F('email','邮箱','email',{required:true}),F('orcid','ORCID 链接','url'),F('researchgate','ResearchGate 链接','url'),F('github','GitHub 链接','url'),...bilingual('lead','第一 / 通讯作者成果计数（手工确认）'),F('portraitCaption','照片下方姓名'),F('location','照片下方地点'),...bilingual('quote','页脚签名','textarea')]},
    journey:{label:'教育及工作经历',fields:[F('period','起止时间','text',{required:true}),...bilingual('title','单位','text',true),...bilingual('description','职务 / 学位','textarea')]},
    research:{label:'研究方向',fields:[...bilingual('title','研究方向','text',true),...bilingual('description','方向介绍','textarea'),F('tags','关键词','list',{hint:'每行一个关键词。'})]},
    projects:{label:'科研项目',fields:[F('period','起止时间','text',{required:true}),...bilingual('agency','资助机构','text',true),...bilingual('title','项目名称','textarea',true),F('description','项目类别 / 角色'),F('mark','项目简称'),F('featured','重点展示','checkbox')]},
    courses:{label:'教学课程',fields:[F('level','课程类别','select',{choices:[['undergraduate','本科生课程'],['graduate','研究生课程']]}),...bilingual('title','课程名称','text',true),...bilingual('description','学时及课程信息')]},
    achievements:{label:'教材及教学成果',fields:[...bilingual('title','成果名称','textarea',true)]},
    service:{label:'学术兼职',fields:[F('period','起止时间','text',{required:true}),...bilingual('title','任职机构及职务','textarea',true),F('label','英文职务标签')]},
    patents:{label:'专利与成果转化',fields:[F('year','年份','text',{required:true}),...bilingual('kind','成果类别'),...bilingual('title','成果名称','textarea',true),...bilingual('description','成果说明','textarea'),...bilingual('status','状态')]},
    talks:{label:'公开学术报告',fields:[F('year','年份','text',{required:true}),...bilingual('title','会议 / 报告名称','textarea',true),...bilingual('type','报告类型')]}
  };
  const endpoint='https://api.github.com/repos/hhoulei/hhoulei.github.io/contents/site-data.js';
  const branch='main';
  function validateData(d){
    if(!d||typeof d!=='object'||!d.profile||Array.isArray(d.profile))throw Error('数据格式无效。');
    for(const key of Object.keys(categories).filter(k=>k!=='profile'))
      if(!Array.isArray(d[key])||d[key].some(a=>!a||typeof a!=='object'||Array.isArray(a)))throw Error('栏目数据格式无效：'+key);
    return d;
  }
  function serialize(d){return 'window.SITE_DATA = '+JSON.stringify(d,null,2)+';\n';}
  function deserialize(s){const m=s.match(/^\s*window\.SITE_DATA\s*=\s*([\s\S]*);\s*$/);if(!m)throw Error('无法识别数据文件。');return validateData(JSON.parse(m[1]));}
  function b64decode(s){const bytes=Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0));return new TextDecoder().decode(bytes);}
  function b64encode(s){const bytes=new TextEncoder().encode(s);let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(binary);}
  let data=clone(validateData(window.SITE_DATA)),base=serialize(data),token='',sha='',busy=false;
  let category='publications',editing=null,formChanged=false;
  const dirty=()=>serialize(data)!==base;
  function notice(message,error=false){$('notice').textContent=message;$('notice').classList.toggle('error',error);}
  function updateStatus(){
    $('connection-state').textContent=token?'已连接 · 本次会话有效':'未连接 GitHub · 可先编辑并导出数据文件';
    $('draft-state').textContent=dirty()?'有未发布修改':'暂无未发布修改';
    $('publish').disabled=busy||!token||!dirty()||formChanged;
    $('export').disabled=busy||formChanged;$('connect').disabled=busy||!!token;$('disconnect').disabled=busy;
    $('token').hidden=!!token;$('connect').hidden=!!token;$('disconnect').hidden=!token;
  }
  function abandonForm(){if(formChanged&&!confirm('当前表单尚未保存。确定放弃本次编辑？'))return false;editing=null;formChanged=false;$('editor').hidden=true;updateStatus();return true;}
  function renderNav(){const nav=$('categories');nav.replaceChildren();for(const [k,def] of Object.entries(categories)){const b=button('',()=>{if(!abandonForm())return;category=k;$('search').value='';render();});b.classList.toggle('active',k===category);b.append(text('span',def.label),text('small',k==='profile'?'':data[k].length));nav.append(b);}}
  function rowTitle(r){return r.title||r.titleZh||r.titleEn||r.nameZh||'未命名条目';}
  function meta(r){return [r.year||r.period,r.month,r.venue||r.agencyZh,r.descriptionZh||r.description,r.selectedOrder>0?'代表作 '+r.selectedOrder:''].filter(Boolean).join(' · ');}
  function renderList(){
    const list=$('records');list.replaceChildren();
    const rows=category==='profile'?[data.profile]:data[category];const q=$('search').value.trim().toLowerCase();
    rows.forEach((r,i)=>{
      if(q&&!JSON.stringify(r).toLowerCase().includes(q))return;
      const row=text('div','','record'),copy=text('div','','record-copy');
      copy.append(text('h3',rowTitle(r)),text('p',category==='profile'?r.roleZh:meta(r)));
      const acts=text('div','','record-actions');
      acts.append(button('编辑',()=>openEditor(i)));
      if(category!=='profile'){
        if(category!=='publications')acts.append(button('上移',()=>move(i,-1),{disabled:i===0}),button('下移',()=>move(i,1),{disabled:i===rows.length-1}));
        acts.append(button('删除',()=>remove(i),{className:'danger'}));
      }
      row.append(copy,acts);list.append(row);
    });
    if(!list.children.length)list.append(text('p','暂无匹配条目。','empty'));
    $('section-count').textContent=category==='profile'?'基础资料（中英文）':rows.length+' 条记录'+(category==='publications'?' · 公开页面按发表年月排列':'');
  }
  function render(){renderNav();$('section-title').textContent=categories[category].label;$('add').hidden=category==='profile';$('search').hidden=category==='profile';document.querySelector('.search-label').hidden=category==='profile';renderList();updateStatus();}
  function move(i,delta){if(!abandonForm())return;const rows=data[category],j=i+delta;if(j<0||j>=rows.length)return;[rows[i],rows[j]]=[rows[j],rows[i]];render();}
  function remove(i){if(!abandonForm())return;if(!confirm('确定删除「'+rowTitle(data[category][i])+'」？发布前可刷新页面放弃修改。'))return;data[category].splice(i,1);render();notice('已从本次草稿删除。发布后才会更新公开主页。');}
  function initial(field){if(field.type==='checkbox')return false;if(field.key==='year'&&category==='publications')return new Date().getFullYear();if(field.key==='month')return ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][new Date().getMonth()];if(field.choices)return field.choices[0][0];if(field.key==='selectedOrder')return 0;return '';}
  function openEditor(index){
    if(!abandonForm())return;
    editing={index,category};const item=index===-1?{}:category==='profile'?data.profile:data[category][index];
    $('editor-title').textContent=index===-1?'新增 · '+categories[category].label:'编辑 · '+categories[category].label;
    $('form-error').textContent='';const fields=$('fields');fields.replaceChildren();
    for(const field of categories[category].fields){
      const group=text('div','','field'+(['textarea','list'].includes(field.type)?' wide':''));
      const lab=text('label',field.label+(field.required?' *':''));lab.htmlFor='f-'+field.key;let input;
      if(field.type==='select'){input=document.createElement('select');field.choices.forEach(([v,label])=>{const o=text('option',label);o.value=v;input.append(o);});}
      else if(['textarea','list'].includes(field.type)){input=document.createElement('textarea');input.rows=field.type==='list'?4:3;}
      else{input=document.createElement('input');input.type=field.type;}
      input.id='f-'+field.key;input.name=field.key;input.required=!!field.required;
      if(field.min!=null)input.min=field.min;if(field.max!=null)input.max=field.max;
      let v=item[field.key]??initial(field);
      if(field.type==='checkbox')input.checked=!!v;else input.value=Array.isArray(v)?v.join('\n'):v;
      input.addEventListener('input',()=>{formChanged=true;updateStatus();});
      group.append(lab,input);if(field.hint)group.append(text('small',field.hint));fields.append(group);
    }
    $('editor').hidden=false;$('editor').scrollIntoView({behavior:'smooth',block:'start'});fields.querySelector('input,textarea,select')?.focus({preventScroll:true});
  }
  function safeHttp(v){if(!v)return true;try{return ['http:','https:'].includes(new URL(v).protocol);}catch{return false;}}
  $('entry-form').addEventListener('submit',e=>{
    e.preventDefault();if(!editing)return;
    try{
      const k=editing.category,i=editing.index;
      const r=i===-1?{}:clone(k==='profile'?data.profile:data[k][i]);
      for(const f of categories[k].fields){const el=$('f-'+f.key);const v=el.value.trim();
        if(f.required&&f.type!=='checkbox'&&!v)throw Error(f.label+'不能为空。');
        if(f.type==='url'&&!safeHttp(v))throw Error(f.label+'必须为有效的 http(s) 网址。');
        r[f.key]=f.type==='checkbox'?el.checked:f.type==='number'?(v===''?0:Number(v)):f.type==='list'?v.split(/[\n,，;；]+/).map(x=>x.trim()).filter(Boolean):v;}
      if(k==='publications'){
        r.doi=(r.doi||'').replace(/^https?:\/\/(?:dx\.)?doi\.org\//i,'').replace(/^doi:\s*/i,'').trim();
        if(r.doi&&!/^10\.\d{4,9}\/\S+$/i.test(r.doi))throw Error('请检查 DOI 格式。');
        if(r.doi&&!r.url)r.url='https://doi.org/'+r.doi;
        if(r.doi&&data.publications.some((p,j)=>j!==i&&String(p.doi||'').toLowerCase()===r.doi.toLowerCase()))throw Error('该 DOI 已存在，请编辑原记录。');
        if(!r.doi&&data.publications.some((p,j)=>j!==i&&p.title.trim().toLowerCase()===r.title.toLowerCase()))throw Error('相同标题已存在，请检查是否重复。');
        if(!r.authors.length)throw Error('请填写至少一位作者。');
        if(r.selectedOrder>0&&data.publications.some((p,j)=>j!==i&&Number(p.selectedOrder)===r.selectedOrder))throw Error('代表作排序已被占用，请使用其他数字。');
        r.cas=r.cas||'N/A';r.peakIF=r.peakIF||'N/A';
      }
      if(k==='profile')data.profile=r;else if(i===-1)data[k].unshift(r);else data[k][i]=r;
      editing=null;formChanged=false;$('editor').hidden=true;render();notice('已保存到本次草稿。请点击「发布全部改动」，或导出数据文件。');
    }catch(err){$('form-error').textContent=err.message;}
  });
  $('add').onclick=()=>openEditor(-1);$('cancel').onclick=$('close-editor').onclick=abandonForm;
  $('search').oninput=renderList;
  async function github(method,withToken,payload){
    const response=await fetch(endpoint+(method==='GET'?'?ref='+branch:''),{method,headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+withToken,'X-GitHub-Api-Version':'2022-11-28',...(payload?{'Content-Type':'application/json'}:{})},cache:'no-store',redirect:'error',...(payload?{body:JSON.stringify(payload)}:{})});
    if(!response.ok){
      if(response.status===401||response.status===403)throw Error('GitHub 拒绝访问，请检查令牌有效期与本仓库 Contents 权限。');
      if(response.status===409||response.status===422)throw Error('数据版本冲突或 GitHub 校验未通过。请先导出草稿，再重新连接核对最新版本，不要覆盖他人修改。');
      if(response.status===404)throw Error('未找到主分支的数据文件，请确认新版已经发布、令牌包含指定仓库。');
      throw Error('GitHub 请求未成功（HTTP '+response.status+'）。');
    }
    return response.json();
  }
  $('connect').onclick=async()=>{
    const t=$('token').value.trim();if(!t){notice('请先输入仅限本仓库的 GitHub fine-grained token。',true);return;}
    if(formChanged){notice('请先保存或取消表单。',true);return;}
    busy=true;updateStatus();
    try{
      const response=await github('GET',t);const remote=deserialize(b64decode(response.content));
      if(dirty()&&serialize(remote)!==base)throw Error('线上数据已变化，本地还有草稿。请先导出草稿，再刷新页面重新编辑。');
      if(!dirty())data=clone(remote);
      base=serialize(remote);sha=response.sha;token=t;$('token').value='';editing=null;$('editor').hidden=true;notice('连接成功，已读取主分支最新数据。可编辑并发布。');render();
    }catch(err){notice(err.message||'连接失败，请检查网络。',true);}
    finally{busy=false;updateStatus();}
  };
  $('disconnect').onclick=()=>{token='';sha='';$('token').value='';notice('已断开。未发布的草稿仍保留在本页。');updateStatus();};
  $('publish').onclick=async()=>{
    if(!token||!sha||busy||!dirty()||formChanged)return;
    if(!confirm('确认把本次全部改动提交到公开个人主页的 main 分支？GitHub Pages 部署完成后访客即可看到。'))return;
    const snapshot=serialize(data);
    busy=true;updateStatus();notice('正在提交数据文件…');
    try{
      const r=await github('PUT',token,{message:'Update academic website content via admin',content:b64encode(snapshot),sha,branch});
      sha=r.content.sha;base=snapshot;notice('GitHub 提交成功。GitHub Pages 需要一定部署时间，请稍后刷新主页核对；也可在仓库 Actions 中检查部署。');
    }catch(err){notice(err.message||'发布失败。草稿仍保留，可导出。',true);}
    finally{busy=false;updateStatus();}
  };
  $('export').onclick=()=>{
    if(formChanged)return;
    const url=URL.createObjectURL(new Blob([serialize(data)],{type:'text/javascript;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='site-data.js';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    notice('已生成 site-data.js。可将该文件上传或替换 GitHub 仓库根目录的同名文件，再提交改动。');
  };
  window.addEventListener('beforeunload',e=>{if(dirty()||formChanged){e.preventDefault();e.returnValue='';}});
  render();
})();
