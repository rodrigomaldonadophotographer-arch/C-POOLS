(()=> {
 const cfg=window.CC_CATALOGO,db=supabase.createClient(cfg.url,cfg.key);
 let products=[],categories=[],services=[],projects=[],settings={},cart=[];
 const $=id=>document.getElementById(id);
 const money=n=>n==null?'Consultar precio':new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN'}).format(n);
 const priceText=p=>p.price!=null?money(p.price):(p.price_label||'Consultar precio');
 const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const whatsapp=(message='Hola, me interesa información sobre sus servicios y equipos.')=>{
  const number=(settings.whatsapp||'').replace(/\D/g,'');
  return number?'https://wa.me/'+number+'?text='+encodeURIComponent(message):'mailto:'+(settings.email||'');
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
  $('contactPhone').textContent=settings.phone||'';
  $('contactEmail').textContent=settings.email||'';
  $('contactAddress').textContent=settings.address||'';
  if(settings.logo_url)$('brandLogo').src=settings.logo_url;
  if(settings.cover_url)$('heroBg').style.backgroundImage='linear-gradient(90deg,#03121fee 0%,#03121fb8 48%,#03121f20 100%),url("'+settings.cover_url+'")';
  const wa=whatsapp();
  ['contactWhats','heroWhats','navWhats','floatWhats','equipmentWhats'].forEach(id=>{const el=$(id);if(el)el.href=wa});
  renderFilters();renderProducts(products);renderServicesProjects();
  $('year').textContent=new Date().getFullYear();
 }
 function renderPromos(promos){
  $('promos').hidden=!promos.length;
  $('promoGrid').innerHTML=promos.map(x=>'<article class="promo-card"><img src="'+safe(x.image_url||'images/fondo-albercas.jpg')+'" alt="'+safe(x.title)+'" loading="lazy"><div><h3>'+safe(x.title)+'</h3><p>'+safe(x.description)+'</p></div></article>').join('');
 }
 function renderServicesProjects(){
  $('serviceGrid').innerHTML=services.map((x,i)=>'<article class="service-card"><img src="'+safe(x.image_url||'images/fondo-albercas.jpg')+'" alt="'+safe(x.title)+'" loading="lazy"><div class="service-info"><small>0'+(i+1)+' / SERVICIO</small><h3>'+safe(x.title)+'</h3><p>'+safe(x.description)+'</p><a target="_blank" rel="noopener" href="'+safe(whatsapp('Hola, me interesa información sobre el servicio: '+x.title+'.'))+'">Consultar servicio ↗</a></div></article>').join('');
  $('projectGrid').innerHTML=projects.map(x=>'<article class="project-card"><img src="'+safe(x.image_url||'images/proyectos/alberca-residencial-moderna.jpg')+'" alt="'+safe(x.title)+'" loading="lazy"><div class="project-caption"><h3>'+safe(x.title)+'</h3><p>'+safe(x.description)+'</p></div></article>').join('');
  $('servicios').hidden=!services.length;$('proyectos').hidden=!projects.length;
 }
 function applyCategory(id){
  document.querySelectorAll('#filters button').forEach(x=>x.classList.toggle('active',x.dataset.cat===id));
  renderProducts(id==='all'?products:products.filter(p=>p.category_id===id));
 }
 function renderFilters(){
  $('filters').innerHTML='<button class="active" data-cat="all">Todos</button>'+categories.map(c=>'<button data-cat="'+c.id+'">'+safe(c.name)+'</button>').join('');
  $('filters').querySelectorAll('button').forEach(b=>b.onclick=()=>applyCategory(b.dataset.cat));
 }
 function card(p){
  return '<article class="product-card"><img src="'+safe(p.image_url||'images/logo-cc.png')+'" alt="'+safe(p.name)+'" loading="lazy"><div class="product-info"><small>'+safe(categories.find(c=>c.id===p.category_id)?.name||'C&C')+'</small><h3>'+safe(p.name)+'</h3><p>'+safe(p.description)+'</p><b>'+safe(priceText(p))+'</b><br><button data-detail="'+p.id+'">Ver información ↗</button></div></article>';
 }
 function renderProducts(list){
  const featured=list.filter(p=>p.featured),best=list.filter(p=>p.best_seller);
  $('products').innerHTML=list.map(card).join('');
  $('featured').innerHTML=featured.map(card).join('');
  $('bestsellers').innerHTML=best.map(card).join('');
  $('featuredSection').hidden=!featured.length;$('bestSection').hidden=!best.length;$('empty').hidden=!!list.length;
  document.querySelectorAll('[data-detail]').forEach(b=>b.onclick=()=>detail(b.dataset.detail));
 }
 function detail(id){
  const p=products.find(x=>x.id===id);if(!p)return;
  $('productDetail').innerHTML='<div class="detail-layout"><img src="'+safe(p.image_url)+'" alt="'+safe(p.name)+'"><small>'+safe(categories.find(c=>c.id===p.category_id)?.name||'')+'</small><h2>'+safe(p.name)+'</h2><p>'+safe(p.description)+'</p><p>'+safe(p.details)+'</p><h3>'+safe(p.price_label||money(p.price))+'</h3><label>Cantidad <input id="qty" type="number" min="1" value="1"></label><button class="cta cta-light" id="addCart">Agregar a cotización</button></div>';
  $('productDialog').showModal();
  $('addCart').onclick=()=>{cart.push({id:p.id,name:p.name,qty:Math.max(1,+$('qty').value||1),price:p.price});$('quoteCount').textContent=cart.reduce((a,x)=>a+x.qty,0);$('productDialog').close()};
 }
 function quote(){
  $('quoteItems').innerHTML=cart.length?cart.map(x=>'<div class="quote-line"><span>'+safe(x.name)+' × '+x.qty+'</span><b>'+money(x.price)+'</b></div>').join(''):'<p>Aún no agregas productos. Cierra esta ventana y elige los que necesitas.</p>';
  $('quoteDialog').showModal();
 }
 $('quoteOpen').onclick=quote;
 document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
 $('search').oninput=e=>{
  const q=e.target.value.toLowerCase();
  renderProducts(products.filter(p=>(p.name+' '+p.description+' '+(categories.find(c=>c.id===p.category_id)?.name||'')).toLowerCase().includes(q)));
 };
 $('quoteForm').onsubmit=async e=>{
  e.preventDefault();if(!cart.length)return alert('Agrega al menos un producto.');
  const f=new FormData(e.target),payload={customer_name:f.get('name'),customer_phone:f.get('phone'),customer_email:f.get('email')||'',notes:f.get('notes')||'',items:cart.map(({id,name,qty,price})=>({id,name,quantity:qty,price}))};
  const {error}=await db.from('cc_catalog_quotes').insert(payload);
  if(error)return alert('No pudimos registrar la solicitud. Intenta nuevamente.');
  const message='Hola, solicito cotización de C&C Albercas y Más:\n'+cart.map(x=>'- '+x.name+' x '+x.qty).join('\n')+'\nCliente: '+payload.customer_name+'\nTeléfono: '+payload.customer_phone+'\nCorreo: '+payload.customer_email+'\n'+payload.notes;
  cart=[];$('quoteCount').textContent='0';$('quoteDialog').close();
  window.open(whatsapp(message),'_blank','noopener');
  alert('Tu solicitud quedó registrada. Se abrió WhatsApp para continuar el contacto.');
 };
 $('menuBtn').onclick=()=>{const nav=$('mainNav'),open=nav.classList.toggle('open');$('menuBtn').setAttribute('aria-expanded',String(open));};
 $('mainNav').querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{$('mainNav').classList.remove('open');$('menuBtn').setAttribute('aria-expanded','false')}));
 const music=$('ambientMusic'),musicBtn=$('musicToggle'),musicLabel=$('musicLabel');
 musicBtn.onclick=async()=>{if(music.paused){try{await music.play();musicBtn.setAttribute('aria-pressed','true');musicBtn.setAttribute('aria-label','Pausar música de ambiente');musicLabel.textContent='Pausar'}catch(e){musicBtn.setAttribute('aria-pressed','false');musicLabel.textContent='Reintentar'}}else{music.pause();musicBtn.setAttribute('aria-pressed','false');musicBtn.setAttribute('aria-label','Reproducir música de ambiente');musicLabel.textContent='Música'}};
 music.addEventListener('error',()=>{musicBtn.disabled=true;musicLabel.textContent='Música no disponible'});
 load().catch(()=>{$('products').innerHTML='<p class="empty">No pudimos cargar el catálogo en este momento.</p>'});
})();