(()=> {
 const cfg=window.CC_CATALOGO,db=supabase.createClient(cfg.url,cfg.key);
 let products=[],categories=[],services=[],projects=[],settings={},request={type:'quote',kind:'general',item:null},currentCategoryIds=null,currentDepartment='';
 const $=id=>document.getElementById(id);
 const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const money=n=>n==null?'Consultar precio':new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN'}).format(n);
 const priceText=p=>p.price!=null?money(p.price):(p.price_label||'Consultar precio');
 const whatsapp=(message='Hola, me interesa información sobre sus servicios y equipos.')=>{
  const number=(settings.whatsapp||'').replace(/\D/g,'');
  return number?'https://wa.me/'+number+'?text='+encodeURIComponent(message):'#contacto';
 };
 async function load(){
  const [s,c,p,m,sv,pr]=await Promise.all([
   db.from('cc_catalog_settings').select('*').eq('id',1).maybeSingle(),
   db.from('cc_catalog_categories').select('*').eq('active',true).order('sort_order'),
   db.from('cc_catalog_products').select('*').eq('active',true).order('sort_order'),
   db.from('cc_catalog_promotions').select('*').eq('active',true).order('created_at',{ascending:false}),
   db.from('cc_catalog_services').select('*').eq('active',true).order('sort_order'),
   db.from('cc_catalog_projects').select('*').eq('active',true).order('sort_order')
  ]);
  if(s.data)settings=s.data;
  categories=c.data||[];products=p.data||[];services=sv.data||[];projects=pr.data||[];
  render();renderPromos(m.data||[]);
 }
 function render(){
  $('tagline').textContent=settings.tagline||'Construcción, mantenimiento y equipamiento para disfrutar cada espacio.';
  $('aboutText').textContent=settings.about_text||'Construcción, mantenimiento, reparación, rehabilitación y equipamiento para albercas.';
  $('contactPhone').textContent=settings.phone||'';$('contactEmail').textContent=settings.email||'';$('contactAddress').textContent=settings.address||'';
  if(settings.logo_url)$('brandLogo').src=settings.logo_url;
  if(settings.cover_url)$('heroBg').style.backgroundImage='linear-gradient(90deg,#03121fee 0%,#03121fb8 48%,#03121f20 100%),url("'+settings.cover_url+'")';
  const wa=whatsapp();
  ['contactWhats','heroWhats','navWhats','floatWhats'].forEach(id=>{const el=$(id);if(el)el.href=wa});
  renderFilters();renderServicesProjects();$('catalogo').hidden=true;$('year').textContent=new Date().getFullYear();
 }
 function renderPromos(promos){
  $('promos').hidden=!promos.length;
  $('promoGrid').innerHTML=promos.map(x=>'<article class="promo-card"><img src="'+safe(x.image_url||'images/fondo-albercas.jpg')+'" alt="'+safe(x.title)+'" loading="lazy"><div><h3>'+safe(x.title)+'</h3><p>'+safe(x.description)+'</p></div></article>').join('');
 }
 function renderServicesProjects(){
  $('serviceGrid').innerHTML=services.map((x,i)=>'<article class="service-card"><img src="'+safe(x.image_url||'images/fondo-albercas.jpg')+'" alt="'+safe(x.title)+'" loading="lazy"><div class="service-info"><small>0'+(i+1)+' / SERVICIO</small><h3>'+safe(x.title)+'</h3><p>'+safe(x.description)+'</p><button class="service-quote" data-service="'+safe(x.id)+'">Cotizar servicio ↗</button></div></article>').join('');
  $('projectGrid').innerHTML=projects.map(x=>'<article class="project-card"><img src="'+safe(x.image_url||'images/proyectos/alberca-residencial-moderna.jpg')+'" alt="'+safe(x.title)+'" loading="lazy"><div class="project-caption"><h3>'+safe(x.title)+'</h3><p>'+safe(x.description)+'</p><button data-project="'+safe(x.id)+'">Cotizar proyecto ↗</button></div></article>').join('');
  $('servicios').hidden=true;$('proyectos').hidden=!projects.length;
  document.querySelectorAll('[data-service]').forEach(b=>b.onclick=()=>{const x=services.find(v=>v.id===b.dataset.service);if(x)openRequest('quote','service',x)});
  document.querySelectorAll('[data-project]').forEach(b=>b.onclick=()=>{const x=projects.find(v=>v.id===b.dataset.project);if(x)openRequest('quote','project',x)});
 }
 function applyCategory(id){
  currentCategoryIds=id==='all'?null:[id];
  document.querySelectorAll('#filters button').forEach(x=>x.classList.toggle('active',x.dataset.cat===id));
  renderProducts(currentCategoryIds?products.filter(p=>currentCategoryIds.includes(p.category_id)):products);
 }
 function openDepartment(type){
  currentDepartment=type;
  const titles={equipment:'Equipos para albercas',chemicals:'Productos',accessories:'Accesorios y limpieza',services:'Servicios'};
  $('departmentTitle').textContent=titles[type]||'Catálogo';
  $('departmentSubtitle').textContent=type==='services'?'Conoce nuestros servicios y solicita atención directa.':'Consulta únicamente los artículos publicados en esta sección.';
  $('departmentSearch').value='';
  $('departmentFilters').innerHTML='';
  $('departmentProducts').className=type==='services'?'service-grid department-service-grid':'product-grid';
  if(type==='services'){
   $('departmentSearch').parentElement.hidden=true;
   renderDepartmentServices(services);
  }else{
   $('departmentSearch').parentElement.hidden=false;
   const names=categories.map(c=>({id:c.id,name:c.name.toLowerCase()}));
   let selected=[];
   if(type==='equipment')selected=names.filter(c=>/bomba|filtraci|control inteligente|equipo/.test(c.name)).map(c=>c.id);
   if(type==='chemicals')selected=names.filter(c=>/qu[ií]mic/.test(c.name)).map(c=>c.id);
   if(type==='accessories')selected=names.filter(c=>/accesorio|limpieza/.test(c.name)).map(c=>c.id);
   currentCategoryIds=selected;
   $('departmentFilters').innerHTML='<button class="active" data-dept-cat="all">Todos</button>'+categories.filter(c=>selected.includes(c.id)).map(c=>'<button data-dept-cat="'+c.id+'">'+safe(c.name)+'</button>').join('');
   $('departmentFilters').querySelectorAll('button').forEach(b=>b.onclick=()=>{
    $('departmentFilters').querySelectorAll('button').forEach(x=>x.classList.toggle('active',x===b));
    const list=b.dataset.deptCat==='all'?products.filter(p=>selected.includes(p.category_id)):products.filter(p=>p.category_id===b.dataset.deptCat);
    renderDepartmentProducts(list);
   });
   renderDepartmentProducts(products.filter(p=>selected.includes(p.category_id)));
  }
  $('departmentDialog').showModal();
 }
 function renderDepartmentProducts(list){
  $('departmentProducts').className='product-grid';
  $('departmentProducts').innerHTML=list.map(card).join('');
  $('departmentEmpty').hidden=!!list.length;
  $('departmentEmpty').textContent='Esta sección todavía no tiene productos publicados.';
  $('departmentProducts').querySelectorAll('[data-detail]').forEach(b=>b.onclick=()=>detail(b.dataset.detail));
 }
 function renderDepartmentServices(list){
  $('departmentProducts').className='service-grid department-service-grid';
  $('departmentProducts').innerHTML=list.map((x,i)=>'<article class="service-card"><img src="'+safe(x.image_url||'images/fondo-albercas.jpg')+'" alt="'+safe(x.title)+'" loading="lazy"><div class="service-info"><small>0'+(i+1)+' / SERVICIO</small><h3>'+safe(x.title)+'</h3><p>'+safe(x.description)+'</p><button class="service-quote" data-department-service="'+safe(x.id)+'">Solicitar información ↗</button></div></article>').join('');
  $('departmentEmpty').hidden=!!list.length;
  $('departmentEmpty').textContent='Próximamente publicaremos nuestros servicios.';
  $('departmentProducts').querySelectorAll('[data-department-service]').forEach(b=>b.onclick=()=>{const x=services.find(v=>v.id===b.dataset.departmentService);if(x)openRequest('quote','service',x)});
 }
 function renderFilters(){
  $('filters').innerHTML='<button class="active" data-cat="all">Todos</button>'+categories.map(c=>'<button data-cat="'+c.id+'">'+safe(c.name)+'</button>').join('');
  $('filters').querySelectorAll('button').forEach(b=>b.onclick=()=>{ $('search').value='';applyCategory(b.dataset.cat); });
  document.querySelectorAll('[data-department]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();openDepartment(a.dataset.department);}));
  document.querySelectorAll('a[href="#servicios"]:not([data-department])').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();openDepartment('services');}));
 }
 function card(p){
  return '<article class="product-card"><img src="'+safe(p.image_url||'images/logo-cc.png')+'" alt="'+safe(p.name)+'" loading="lazy"><div class="product-info"><small>'+safe(categories.find(c=>c.id===p.category_id)?.name||'C&C')+'</small><h3>'+safe(p.name)+'</h3><p>'+safe(p.description)+'</p><b>'+safe(priceText(p))+'</b><br><button data-detail="'+p.id+'">Ver información ↗</button></div></article>';
 }
 function renderProducts(list){
  const featured=list.filter(p=>p.featured),best=list.filter(p=>p.best_seller);
  $('products').innerHTML=list.map(card).join('');$('bestsellers').innerHTML=best.map(card).join('');
  $('bestSection').hidden=!best.length;$('empty').hidden=!!list.length;
  if(!list.length)$('empty').textContent='Esta sección todavía no tiene productos publicados. Pronto encontrarás aquí nuestro catálogo.';
  document.querySelectorAll('[data-detail]').forEach(b=>b.onclick=()=>detail(b.dataset.detail));
 }
 function detail(id){
  const p=products.find(x=>x.id===id);if(!p)return;
  $('productDetail').innerHTML='<div class="detail-layout"><img src="'+safe(p.image_url)+'" alt="'+safe(p.name)+'"><small>'+safe(categories.find(c=>c.id===p.category_id)?.name||'')+'</small><h2>'+safe(p.name)+'</h2><p>'+safe(p.description)+'</p><p>'+safe(p.details)+'</p><h3>'+safe(priceText(p))+'</h3><div class="detail-actions"><button class="cta cta-whatsapp" id="orderProduct">Hacer pedido por WhatsApp ↗</button><button class="cta cta-light" id="quoteProduct">Cotizar por volumen</button></div></div>';
  $('productDialog').showModal();
  $('orderProduct').onclick=()=>{$('productDialog').close();openRequest('order','product',p)};
  $('quoteProduct').onclick=()=>{$('productDialog').close();openRequest('quote','volume',p)};
 }
 const field=(name,label,placeholder='',type='text',required=false)=>'<label>'+label+'<input name="'+name+'" type="'+type+'" placeholder="'+safe(placeholder)+'" '+(required?'required':'')+'></label>';
 function openRequest(type,kind,item=null){
  request={type,kind,item};
  const title=type==='order'?'Hacer pedido':kind==='volume'?'Cotizar por volumen':kind==='service'?'Cotizar servicio':kind==='project'?'Cotizar proyecto':'Solicitar cotización';
  $('requestTitle').textContent=title;
  $('requestIntro').textContent=type==='order'?'Completa tus datos. Prepararemos tu pedido para enviarlo por WhatsApp.':'Cuéntanos qué necesitas. Tu solicitud se registrará y llegará al canal de atención configurado por el negocio.';
  $('requestContext').innerHTML=item?'<b>'+safe(item.name||item.title)+'</b><span>'+(kind==='volume'?'Cotización por volumen':kind==='service'?'Servicio':kind==='project'?'Proyecto':'Producto')+'</span>':'<b>Cotización general</b><span>C&C Albercas y Más</span>';
  let html='';
  if(type==='order'){
   html=field('quantity','Cantidad','Ej. 2','number',true)+field('presentation','Presentación','Pieza, caja, modelo...')+'<label>Comentarios<textarea name="details" rows="3" placeholder="Color, modelo o indicaciones adicionales"></textarea></label>';
  }else if(kind==='volume'){
   html=field('quantity','Cantidad aproximada','Ej. 10','number',true)+field('unit','Unidad o presentación','Piezas, cajas, litros...')+field('frequency','Frecuencia de compra','Una vez, semanal, mensual...')+'<label>Detalles de la cotización<textarea name="details" rows="3" placeholder="Cuéntanos qué cantidad y presentación necesitas"></textarea></label>';
  }else if(kind==='service'){
   html=field('pool_size','Medidas aproximadas de la alberca','Ej. 8 x 4 metros')+field('pool_state','Estado actual','Nueva, funcionando, requiere atención...')+field('frequency','Frecuencia','Una vez, semanal, mensual...')+'<label>Trabajo que necesitas<textarea name="details" rows="3" placeholder="Describe el mantenimiento o reparación que necesitas" required></textarea></label>';
  }else if(kind==='project'){
   html=field('project_type','Tipo de proyecto','Construcción, remodelación, equipamiento...')+field('dimensions','Medidas aproximadas','Ej. 8 x 4 metros')+field('location','Ubicación del proyecto','Colonia, municipio...')+field('finishes','Acabados o características','')+'<label>Descripción del proyecto<textarea name="details" rows="3" placeholder="Cuéntanos tu idea y lo que deseas realizar" required></textarea></label>';
  }else{
   html=field('quantity','Cantidad aproximada','')+'<label>¿Qué necesitas cotizar?<textarea name="details" rows="3" placeholder="Describe el producto, servicio o proyecto" required></textarea></label>';
  }
  $('requestFields').innerHTML=html;
  $('requestSubmit').textContent=type==='order'?'Preparar pedido en WhatsApp ↗':settings.quote_channel==='whatsapp'?'Enviar cotización por WhatsApp ↗':'Enviar solicitud de cotización ↗';
  $('requestDialog').showModal();
 }
 function makeMessage(data){
  const lines=['Hola, '+(request.type==='order'?'quiero hacer un pedido':'solicito una cotización')+' en C&C Albercas y Más.'];
  if(request.item)lines.push('Artículo/servicio: '+(request.item.name||request.item.title));
  lines.push('Nombre: '+data.name,'Teléfono: '+data.phone,'Ciudad: '+data.city);
  Object.entries(data).forEach(([k,v])=>{if(!['name','phone','email','city'].includes(k)&&v)lines.push(k.replaceAll('_',' ')+': '+v)});
  if(data.email)lines.push('Correo: '+data.email);
  return lines.join('\n');
 }
 $('requestForm').onsubmit=async e=>{
  e.preventDefault();
  const f=new FormData(e.target),data=Object.fromEntries(f.entries());
  const message=makeMessage(data);
  if(request.type==='order'){
   const url=whatsapp(message);if(url==='#contacto')return alert('El negocio todavía no tiene un WhatsApp configurado.');
   window.open(url,'_blank','noopener');$('requestDialog').close();return;
  }
  const payload={customer_name:data.name,customer_phone:data.phone,customer_email:data.email||'',notes:message,items:request.item?[{id:request.item.id||null,name:request.item.name||request.item.title,quantity:Number(data.quantity)||1,kind:request.kind}]:[],request_type:'quote',request_kind:request.kind,metadata:data,email_status:'pending'};
  const {data:created,error}=await db.from('cc_catalog_quotes').insert(payload).select('id').single();
  if(error)return alert('No pudimos registrar la cotización. Intenta nuevamente.');
  $('requestSubmit').disabled=true;
  if(settings.quote_channel==='whatsapp'){
   const url=whatsapp(message);if(url!=='#contacto')window.open(url,'_blank','noopener');
   $('requestDialog').close();$('requestSubmit').disabled=false;
   alert('Tu solicitud quedó registrada. Se abrió WhatsApp para continuar.');
   return;
  }
  const {error:mailError}=await db.functions.invoke('cc-send-quote-email',{body:{request_id:created.id}});
  $('requestDialog').close();$('requestSubmit').disabled=false;
  if(mailError)alert('La cotización quedó registrada, pero el correo no pudo enviarse. El negocio puede verla en Administración. Contacta al negocio para confirmar su recepción.');
  else alert('¡Gracias! Tu cotización fue enviada al equipo de C&C Albercas y Más.');
 };
 $('quoteOpen').onclick=()=>openRequest('quote','general');
 document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
 document.querySelectorAll('[data-department-close]').forEach(b=>b.onclick=()=> $('departmentDialog').close());
 $('departmentSearch').oninput=e=>{const q=e.target.value.toLowerCase();const base=products.filter(p=>currentCategoryIds?.includes(p.category_id));renderDepartmentProducts(base.filter(p=>(p.name+' '+(p.description||'')+' '+(categories.find(c=>c.id===p.category_id)?.name||'')).toLowerCase().includes(q)))};
 $('search').oninput=e=>{const q=e.target.value.toLowerCase();const base=currentCategoryIds?products.filter(p=>currentCategoryIds.includes(p.category_id)):products;renderProducts(base.filter(p=>(p.name+' '+p.description+' '+(categories.find(c=>c.id===p.category_id)?.name||'')).toLowerCase().includes(q)))};
 $('menuBtn').onclick=()=>{const nav=$('mainNav'),open=nav.classList.toggle('open');$('menuBtn').setAttribute('aria-expanded',String(open));};
 $('mainNav').querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{$('mainNav').classList.remove('open');$('menuBtn').setAttribute('aria-expanded','false')}));
 const music=$('ambientMusic'),musicBtn=$('musicToggle'),musicLabel=$('musicLabel');
 musicBtn.onclick=async()=>{if(music.paused){try{await music.play();musicBtn.setAttribute('aria-pressed','true');musicBtn.setAttribute('aria-label','Pausar música de ambiente');musicLabel.textContent='Pausar'}catch(e){musicBtn.setAttribute('aria-pressed','false');musicLabel.textContent='Reintentar'}}else{music.pause();musicBtn.setAttribute('aria-pressed','false');musicBtn.setAttribute('aria-label','Reproducir música de ambiente');musicLabel.textContent='Música'}};
 music.addEventListener('error',()=>{musicBtn.disabled=true;musicLabel.textContent='Música no disponible'});
 load().catch(()=>{$('products').innerHTML='<p class="empty">No pudimos cargar el catálogo en este momento.</p>'});
})();