(()=> {
 const cfg=window.CC_CATALOGO,db=supabase.createClient(cfg.url,cfg.key),$=id=>document.getElementById(id);
 const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const withTimeout=(promise,label,ms=15000)=>Promise.race([promise,new Promise((_,reject)=>setTimeout(()=>reject(new Error(label+' tardó demasiado. Revisa la conexión e intenta nuevamente.')),ms))]);
 // Mostrar/ocultar contraseñas sin alterar el valor escrito.
 document.querySelectorAll('input[type="password"]').forEach(input=>{
  const label=input.closest('label');
  if(!label||label.querySelector('.password-toggle'))return;
  const wrap=document.createElement('span');wrap.className='password-wrap';
  input.parentNode.insertBefore(wrap,input);wrap.appendChild(input);
  const eye=document.createElement('button');eye.type='button';eye.className='password-toggle';
  eye.setAttribute('aria-label','Mostrar contraseña');eye.setAttribute('aria-pressed','false');eye.textContent='◉';
  eye.addEventListener('click',()=>{
   const show=input.type==='password';input.type=show?'text':'password';
   eye.setAttribute('aria-label',show?'Ocultar contraseña':'Mostrar contraseña');
   eye.setAttribute('aria-pressed',String(show));eye.textContent=show?'◎':'◉';
  });
  wrap.appendChild(eye);
 });

 const money=n=>n!==null&&n!==''&&Number.isFinite(Number(n))?new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN'}).format(Number(n)):'Consultar precio';
 let cats=[],products=[],promos=[],services=[],projects=[],settings={},mode='',editing=null,original={},defaultProductCategory=null;
 const tables={products:'cc_catalog_products',categories:'cc_catalog_categories',promos:'cc_catalog_promotions',services:'cc_catalog_services',projects:'cc_catalog_projects'};
 const arrays=()=>({products,categories:cats,promos,services,projects});
 async function refresh(){
  for(const [k,t] of Object.entries(tables)){const {data,error}=await withTimeout(db.from(t).select('*').order('created_at',{ascending:false}),'La carga de '+t,12000);if(error)throw error;if(k==='products')products=data||[];else if(k==='categories')cats=data||[];else if(k==='promos')promos=data||[];else if(k==='services')services=data||[];else projects=data||[]}
  const s=await withTimeout(db.from('cc_catalog_settings').select('*').eq('id',1).single(),'La carga de configuración',12000);if(s.error)throw s.error;settings=s.data;render();$('dashboard').hidden=false;$('login').hidden=true;
 }
 function productGroup(kind){
  const byId=id=>cats.find(c=>c.id===id)?.name?.toLowerCase()||'';
  return products.filter(p=>{
   const name=byId(p.category_id);
   if(kind==='equipment')return /bomba|filtraci|control inteligente|equipo/.test(name);
   if(kind==='accessories')return /accesorio|limpieza/.test(name);
   if(kind==='products')return /qu[ií]mic|tratamiento|producto/.test(name)||!name;
   return false;
  });
 }
 function render(){list('products',productGroup('products'),'name');list('equipment',productGroup('equipment'),'name');list('accessories',productGroup('accessories'),'name');list('categories',cats,'name');list('promos',promos,'title');list('services',services,'title');list('projects',projects,'title');const f=$('settingsForm');Object.keys(settings).forEach(k=>{if(f.elements[k])f.elements[k].value=settings[k]??''})}
 function list(k,arr,title){
  const listIds={products:'productList',equipment:'equipmentList',accessories:'accessoriesList',categories:'categoryList',promos:'promoList',services:'serviceList',projects:'projectList'};
  const el=$(listIds[k]);
  if(!el)throw new Error('No se encontró el contenedor de la sección '+k+'.');
  el.innerHTML=arr.length?arr.map(x=>{
   const stock=['products','equipment','accessories'].includes(k)?'<div class="stock-controls"><span>Existencia: <b>'+Number(x.stock_quantity||0)+'</b></span><button type="button" data-stock="-1:'+x.id+'" aria-label="Descontar una unidad" '+(Number(x.stock_quantity||0)<=0?'disabled':'')+'>− 1</button><button type="button" data-stock="1:'+x.id+'" aria-label="Agregar una unidad">+ 1</button></div>':'';
   return '<article class="admin-row"><img src="'+safe(x.image_url||'images/logo-cc.png')+'" alt=""><div class="grow"><b>'+safe(x[title]||'Sin nombre')+'</b><small>'+safe(x.description||'Sin descripción')+'</small><span class="row-meta">'+(x.active===false?'Oculto':'Publicado')+(k==='products'?' · '+safe(money(x.price??x.price_label)): '')+'</span>'+stock+'</div><button class="open-record" data-edit="'+k+':'+x.id+'">Abrir ficha ↗</button><button data-toggle="'+k+':'+x.id+'">'+(x.active===false?'Publicar':'Ocultar')+'</button></article>';
  }).join(''):'<p class="empty">Todavía no hay registros.</p>';
  el.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{const [group,id]=b.dataset.edit.split(':');edit(['equipment','accessories'].includes(group)?'products':group,id)});
  el.querySelectorAll('[data-toggle]').forEach(b=>b.onclick=()=>{const [group,id]=b.dataset.toggle.split(':');toggle(['equipment','accessories'].includes(group)?'products':group,id)});
  el.querySelectorAll('[data-stock]').forEach(b=>b.onclick=()=>{const [delta,id]=b.dataset.stock.split(':');adjustStock(id,Number(delta))});
 }
 async function adjustStock(id,delta){
  const item=products.find(p=>p.id===id);if(!item||![-1,1].includes(delta))return;
  const current=Math.max(0,Number(item.stock_quantity||0)),next=current+delta;
  if(next<0)return;
  $('stockMsg').textContent='';
  const {data,error}=await db.from(tables.products).update({stock_quantity:next}).eq('id',id).select('id,stock_quantity').single();
  if(error||!data){$('stockMsg').textContent='No se pudo actualizar la existencia.';return}
  await refresh();
  $('stockMsg').textContent='Existencia actualizada.';
 }
 const input=(n,l,v='',t='text')=>'<label>'+l+'<input name="'+n+'" type="'+t+'" value="'+safe(v??'')+'"></label>';
 function fields(k,x={}){let h='';
  if(k==='products'){h+=input('name','Nombre del producto',x.name)+input('price','Precio (vacío si requiere cotización)',x.price,'number')+input('price_label','Texto de precio',x.price_label||'Consultar precio')+input('unit','Unidad base',x.unit||'pieza')+'<label class="wide">Presentaciones disponibles<textarea name="presentations">'+safe(x.presentations)+'</textarea></label><label>Categoría<select name="category_id">'+cats.map(c=>'<option value="'+c.id+'" '+((x.category_id||defaultProductCategory)===c.id?'selected':'')+'>'+safe(c.name)+'</option>').join('')+'</select></label>'+input('image','Fotografía del producto','','file')+'<label class="wide">Descripción<textarea name="description">'+safe(x.description)+'</textarea></label><label class="wide">Características y detalles<textarea name="details">'+safe(x.details)+'</textarea></label><label class="check-field"><input name="featured" type="checkbox" '+(x.featured?'checked':'')+'> Producto destacado</label><label class="check-field"><input name="best_seller" type="checkbox" '+(x.best_seller?'checked':'')+'> Más vendido</label><label class="check-field"><input name="active" type="checkbox" '+(x.active!==false?'checked':'')+'> Publicado en catálogo</label>'}
  else if(k==='categories'){h+=input('name','Nombre del departamento',x.name)+input('image','Fotografía del departamento','','file')+'<label class="wide">Descripción<textarea name="description">'+safe(x.description)+'</textarea></label><label class="check-field"><input name="active" type="checkbox" '+(x.active!==false?'checked':'')+'> Publicado</label>'}
  else if(k==='promos'){h+=input('title','Nombre de la promoción',x.title)+input('image','Fotografía de promoción','','file')+'<label class="wide">Descripción<textarea name="description">'+safe(x.description)+'</textarea></label>'+input('starts_at','Inicia (fecha y hora)',x.starts_at?new Date(x.starts_at).toISOString().slice(0,16):'','datetime-local')+input('ends_at','Termina (fecha y hora)',x.ends_at?new Date(x.ends_at).toISOString().slice(0,16):'','datetime-local')+'<label class="check-field"><input name="active" type="checkbox" '+(x.active?'checked':'')+'> Promoción activa</label>'}
  else if(k==='services'){h+=input('title','Nombre del servicio',x.title)+input('image','Fotografía del servicio','','file')+'<label class="wide">Descripción<textarea name="description">'+safe(x.description)+'</textarea></label><label class="wide">Detalles<textarea name="details">'+safe(x.details)+'</textarea></label><label class="check-field"><input name="active" type="checkbox" '+(x.active!==false?'checked':'')+'> Publicado</label>'}
  else if(k==='projects'){h+=input('title','Nombre del proyecto',x.title)+input('location','Ubicación',x.location)+input('image','Fotografía del proyecto','','file')+'<label class="wide">Descripción<textarea name="description">'+safe(x.description)+'</textarea></label><label class="check-field"><input name="active" type="checkbox" '+(x.active!==false?'checked':'')+'> Publicado</label>'}
  return h;
 }
 function edit(k,id){mode=k;editing=id||null;const deleteButton=$('deleteProduct');if(deleteButton)deleteButton.hidden=!(k==='products'&&!!id);const x=(arrays()[k]||[]).find(y=>y.id===id)||{};original={...x};$('editorTitle').textContent=(id?'Editar ':'Agregar ')+({products:'producto',categories:'departamento',promos:'promoción',services:'servicio',projects:'proyecto'}[k]);$('editorMsg').textContent='';$('editorFields').innerHTML=fields(k,x);renderPreview(x);$('editor').showModal();$('editorForm').querySelectorAll('input,textarea,select').forEach(el=>el.addEventListener('input',previewFromForm));}
 function formDataObject(){const f=$('editorForm'),fd=new FormData(f),o={...original};for(const [k,v] of fd.entries())if(k!=='image'&&k!=='price'&&k!=='starts_at'&&k!=='ends_at')o[k]=v;for(const k of ['active','featured','best_seller'])if(f.elements[k])o[k]=f.elements[k].checked;if(mode==='products'){o.price=fd.get('price')?Number(fd.get('price')):null;o.price_label=fd.get('price_label')||'Consultar precio'}return o}
 function renderPreview(x){const name=x.name||x.title||'Nombre de la ficha',desc=x.description||'Aquí aparecerá la descripción que verá el cliente.',img=x.image_url||'images/logo-cc.png';let price=x.price!=null?money(x.price):(x.price_label||'Consultar precio');let actions=mode==='products'?'<span>Hacer pedido por WhatsApp</span><span>Cotizar por volumen</span>':'<span>Cotizar '+(mode==='projects'?'proyecto':'servicio')+'</span>';$('editorPreview').innerHTML='<img class="preview-image" id="previewImage" src="'+safe(img)+'" alt="'+safe(name)+'"><div class="preview-copy"><small>'+safe(mode==='products'?'PRODUCTO / EQUIPO':mode==='services'?'SERVICIO':mode==='projects'?'PROYECTO':mode==='promos'?'PROMOCIÓN':'DEPARTAMENTO')+'</small><h3 id="previewName">'+safe(name)+'</h3><p id="previewDescription">'+safe(desc)+'</p>'+(mode==='products'?'<strong id="previewPrice">'+safe(price)+'</strong>':'')+'<div class="preview-actions">'+actions+'</div></div>'}
 function previewFromForm(){const o=formDataObject(),file=$('editorForm').elements.image?.files?.[0];$('previewName').textContent=o.name||o.title||'Nombre de la ficha';$('previewDescription').textContent=o.description||'Aquí aparecerá la descripción que verá el cliente.';const price=$('previewPrice');if(price)price.textContent=o.price!==null&&o.price!==undefined?money(o.price):(o.price_label||'Consultar precio');if(file){const reader=new FileReader();reader.onload=()=>{$('previewImage').src=reader.result};reader.readAsDataURL(file)}}
 async function upload(file){if(!file?.size)return '';const ext=(file.name.split('.').pop()||'jpg').toLowerCase(),path=Date.now()+'-'+crypto.randomUUID()+'.'+ext;const {error}=await db.storage.from('cc-catalogo').upload(path,file,{upsert:false,contentType:file.type});if(error)throw error;return db.storage.from('cc-catalogo').getPublicUrl(path).data.publicUrl}
 async function save(e){e.preventDefault();const f=e.target,fd=new FormData(f),obj={};for(const [k,v] of fd.entries())if(!['image','price','starts_at','ends_at'].includes(k))obj[k]=v;for(const k of ['featured','best_seller','active'])if(f.elements[k])obj[k]=f.elements[k].checked;
  if(mode==='products'){obj.price=fd.get('price')?Number(fd.get('price')):null;obj.category_id=fd.get('category_id')||null;obj.unit=fd.get('unit')||'pieza';obj.price_label=fd.get('price_label')||'Consultar precio'}
  if(mode==='promos'){obj.starts_at=fd.get('starts_at')?new Date(fd.get('starts_at')).toISOString():null;obj.ends_at=fd.get('ends_at')?new Date(fd.get('ends_at')).toISOString():null}
  const image=await upload(f.elements.image?.files?.[0]);if(image)obj.image_url=image;
  const q=editing?db.from(tables[mode]).update(obj).eq('id',editing):db.from(tables[mode]).insert(obj);const {error}=await q;if(error){$('editorMsg').textContent=error.message;return}
  $('editorMsg').textContent='Cambios guardados. Actualizando lista…';await refresh();$('editor').close();
 }
 async function toggle(k,id){const x=arrays()[k].find(z=>z.id===id);const {error}=await db.from(tables[k]).update({active:x.active===false}).eq('id',id);if(error)return alert(error.message);await refresh()}
 async function deleteProduct(){if(mode!=='products'||!editing)return;const item=products.find(p=>p.id===editing);if(!item)return;const name=item.name||'este producto';if(!confirm('¿Eliminar definitivamente "'+name+'" del catálogo? Esta acción no se puede deshacer.'))return;const button=$('deleteProduct');buttonBusy(button,true,'Eliminando…');$('editorMsg').textContent='Eliminando producto…';try{const {error}=await db.from(tables.products).delete().eq('id',editing).select('id').single();if(error)throw error;editing=null;$('editor').close();await refresh();$('stockMsg').textContent='Producto eliminado del catálogo.'}catch(err){$('editorMsg').textContent='No se pudo eliminar el producto: '+(err?.message||'Error inesperado.')}finally{buttonBusy(button,false,'Eliminar producto')}}
 const buttonBusy=(button,busy,label)=>{if(!button)return;if(busy){button.dataset.originalText=button.textContent;button.disabled=true;button.textContent=label}else{button.disabled=false;button.textContent=button.dataset.originalText||label}};
 async function requireAdmin(){const {data:userData,error:userError}=await withTimeout(db.auth.getUser(),'La verificación de sesión',12000);if(userError||!userData.user?.id)throw new Error('No se pudo verificar la sesión. Inicia sesión otra vez.');const {data:membership,error}=await withTimeout(db.from('cc_catalog_admins').select('user_id').eq('user_id',userData.user.id).maybeSingle(),'La comprobación de permisos',12000);if(error)throw new Error('No se pudieron comprobar los permisos: '+error.message);if(!membership)throw new Error('Esta cuenta no tiene autorización para administrar el catálogo.');return true}
 $('loginForm').onsubmit=async e=>{
  e.preventDefault();const form=e.currentTarget,button=form.querySelector('button'),msg=$('loginMsg');
  buttonBusy(button,true,'Verificando…');msg.textContent='Conectando con Supabase…';
  try{
   const fd=new FormData(form),email=String(fd.get('email')||'').trim().toLowerCase(),password=String(fd.get('password')||'');
   if(!email||!password)throw new Error('Escribe tu correo y contraseña.');
   const {error}=await withTimeout(db.auth.signInWithPassword({email,password}),'La validación de acceso',15000);
   if(error)throw new Error(error.message);
   msg.textContent='Sesión iniciada. Comprobando autorización…';
   await requireAdmin();
   msg.textContent='Acceso confirmado. Cargando catálogo…';
   await refresh();
  }catch(err){await db.auth.signOut();msg.textContent='No se pudo entrar: '+(err?.message||'Error inesperado.');}
  finally{buttonBusy(button,false,'Entrar')}
 };
 $('showRecovery').onclick=()=>{$('recoveryForm').hidden=!$('recoveryForm').hidden};
 let recoveryTimer=null;
 function startRecoveryCooldown(seconds){
  const button=$('recoveryForm').querySelector('button'),msg=$('loginMsg');
  let remaining=Math.max(1,Math.min(120,Number(seconds)||20));
  if(recoveryTimer)clearInterval(recoveryTimer);
  button.disabled=true;
  const tick=()=>{button.textContent='Espera '+remaining+' s';if(remaining<=0){clearInterval(recoveryTimer);recoveryTimer=null;button.disabled=false;button.textContent='Enviar recuperación';return}remaining--};
  tick();recoveryTimer=setInterval(tick,1000);
 }
 $('recoveryForm').onsubmit=async e=>{
  e.preventDefault();const form=e.currentTarget,button=form.querySelector('button'),msg=$('loginMsg');
  if(button.disabled)return;
  buttonBusy(button,true,'Enviando…');msg.textContent='Solicitando recuperación…';
  let cooldown=20;
  try{
   const email=String(new FormData(form).get('email')||'').trim().toLowerCase();
   const {error}=await db.auth.resetPasswordForEmail(email,{redirectTo:'https://rodrigomaldonadophotographer-arch.github.io/C-POOLS/admin.html?recovery=1'});
   if(error)throw error;
   msg.textContent='Solicitud aceptada por Supabase. Si la cuenta existe, el correo llegará cuando el servicio de correo esté disponible. Revisa también Spam.';
  }catch(err){
   const detail=String(err?.message||'Error inesperado.');
   const wait=detail.match(/after\s+(\d+)\s+seconds?/i);
   if(wait)cooldown=Math.max(20,Number(wait[1]));
   msg.textContent=/security purposes|rate limit|too many requests|429/i.test(detail)
    ?'Supabase limitó los intentos. Espera '+cooldown+' segundos antes de volver a solicitarlo.'
    :'No se pudo solicitar la recuperación: '+detail;
  }finally{
   buttonBusy(button,false,'Enviar recuperación');
   startRecoveryCooldown(cooldown);
  }
 };
 $('setPasswordForm').onsubmit=async e=>{
  e.preventDefault();const form=e.currentTarget,button=form.querySelector('button'),msg=$('setPasswordMsg'),fd=new FormData(form),password=String(fd.get('password')||''),confirm=String(fd.get('confirmPassword')||'');
  if(password.length<8){msg.textContent='La contraseña debe tener al menos 8 caracteres.';return}
  if(password!==confirm){msg.textContent='Las contraseñas no coinciden.';return}
  buttonBusy(button,true,'Guardando contraseña…');msg.textContent='Guardando tu contraseña segura…';
  try{
   const {error}=await db.auth.updateUser({password});if(error)throw error;
   const flowParams=new URLSearchParams(location.hash.replace(/^#/,'')),queryParams=new URLSearchParams(location.search);
   const isInvite=flowParams.get('type')==='invite'||queryParams.get('invite')==='1';
   if(isInvite){
    const {data:accepted,error:acceptError}=await db.functions.invoke('cc-accept-catalog-admin-invite',{body:{}});
    if(acceptError){let detail=acceptError.message;try{const payload=await acceptError.context.json();detail=payload.error||detail}catch{}throw new Error(detail)}
    if(!accepted?.ok)throw new Error(accepted?.error||'No se pudo confirmar la invitación.');
   }
   await requireAdmin();history.replaceState({},document.title,location.pathname);msg.textContent='Contraseña guardada. Abriendo el administrador…';await refresh();$('setPassword').hidden=true
  }
  catch(err){msg.textContent='No se pudo activar el acceso: '+(err?.message||'El enlace pudo vencer. Solicita una nueva invitación.')}
  finally{buttonBusy(button,false,'Guardar contraseña y entrar')}
 };
 $('inviteForm').onsubmit=async e=>{
  e.preventDefault();const form=e.currentTarget,button=form.querySelector('button'),msg=$('inviteMsg'),email=String(new FormData(form).get('email')||'').trim().toLowerCase();
  buttonBusy(button,true,'Generando enlace…');msg.textContent='Validando permisos y preparando un enlace seguro de invitación…';
  try{
   const {data,error}=await db.functions.invoke('cc-invite-catalog-admin',{body:{email}});
   if(error){let detail=error.message||'No se pudo generar la invitación.';try{const payload=await error.context.json();detail=payload.error||detail}catch{}throw new Error(detail)}
   if(!data?.ok||!data?.action_link)throw new Error(data?.error||'Supabase no devolvió el enlace de invitación.');
   const link=String(data.action_link),wa='https://wa.me/?text='+encodeURIComponent('Hola. Te comparto tu enlace privado para activar el acceso al administrador del catálogo C&C Albercas y Más. Abre el enlace y crea tu contraseña personal: '+link);
   msg.innerHTML='<div class="invite-result"><p><b>Enlace de invitación generado para '+safe(email)+'.</b> No se envió ningún correo. Compártelo directamente con la persona.</p><textarea id="generatedInviteLink" readonly rows="3">'+safe(link)+'</textarea><div class="invite-actions"><button type="button" id="copyInviteLink" class="secondary">Copiar enlace</button><a class="secondary" href="'+safe(wa)+'" target="_blank" rel="noopener">Compartir por WhatsApp</a></div><small>El enlace es privado y de un solo uso. La persona deberá abrirlo y crear su contraseña.</small></div>';
   $('copyInviteLink').onclick=async()=>{const field=$('generatedInviteLink');try{await navigator.clipboard.writeText(link);$('copyInviteLink').textContent='Enlace copiado'}catch{field.focus();field.select();$('copyInviteLink').textContent='Selecciona y copia el enlace'}};
   form.reset();
  }catch(err){msg.textContent='No se pudo generar la invitación: '+(err?.message||'Error inesperado.')}
  finally{buttonBusy(button,false,'＋ Generar invitación')}
 };
 $('logout').onclick=async()=>{await db.auth.signOut();$('dashboard').hidden=true;$('setPassword').hidden=true;$('login').hidden=false;$('loginMsg').textContent='Sesión cerrada.'};
 $('editorClose').onclick=()=>$('editor').close();$('deleteProduct').onclick=deleteProduct;$('previewRefresh').onclick=previewFromForm;$('editorForm').onsubmit=e=>save(e).catch(err=>$('editorMsg').textContent=err.message);
 function newProductIn(group){
  const pattern=group==='equipment'?/bomba|filtraci|control inteligente|equipo/:group==='accessories'?/accesorio|limpieza/:/qu[ií]mic|tratamiento|producto/;
  defaultProductCategory=cats.find(c=>pattern.test(String(c.name||'').toLowerCase()))?.id||null;
  edit('products');
 }
 for(const [id,k] of [['newProduct','products'],['newCategory','categories'],['newPromo','promos'],['newService','services'],['newProject','projects']])$(id).onclick=()=>k==='products'?newProductIn('products'):edit(k);
 document.querySelectorAll('[data-new-product]').forEach(b=>b.onclick=()=>newProductIn(b.closest('#panel-equipment')?'equipment':'accessories'));
 document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('active',x===b));document.querySelectorAll('.panel').forEach(p=>p.hidden=p.id!=='panel-'+b.dataset.tab)});
 $('settingsForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),o={};for(const k of ['business_name','tagline','whatsapp','phone','email','address','about_text','quote_channel'])o[k]=f.get(k)||(k==='quote_channel'?'whatsapp':'');for(const [field,col] of [['logo','logo_url'],['cover','cover_url']]){const url=await upload(e.target.elements[field].files[0]);if(url)o[col]=url}const {error}=await db.from('cc_catalog_settings').update(o).eq('id',1);$('settingsMsg').textContent=error?error.message:'Información actualizada.';if(!error)await refresh()};
 window.addEventListener('error',e=>{const msg=$('loginMsg');if(msg)msg.textContent='Error al cargar el administrador: '+(e.message||'revisa la conexión y recarga la página.')});
 window.addEventListener('unhandledrejection',e=>{const msg=$('loginMsg');if(msg)msg.textContent='Error de conexión: '+(e.reason?.message||String(e.reason||'intenta de nuevo'))});
 (async()=>{
  const params=new URLSearchParams(location.hash.replace(/^#/,''));
  const inviteFlow=params.get('type')==='invite'||new URLSearchParams(location.search).get('invite')==='1';
  const recoveryFlow=params.get('type')==='recovery'||new URLSearchParams(location.search).get('recovery')==='1';
  $('loginMsg').textContent='Comprobando sesión…';
  try{
   const {data,error}=await withTimeout(db.auth.getSession(),'La comprobación inicial de sesión',12000);if(error)throw error;
   if(data.session&&inviteFlow&&params.get('type')==='magiclink'){
    $('login').hidden=true;$('dashboard').hidden=true;$('setPassword').hidden=true;
    $('loginMsg').textContent='Enlace seguro confirmado. Activando acceso…';
    const {data:accepted,error:acceptError}=await db.functions.invoke('cc-accept-catalog-admin-invite',{body:{}});
    if(acceptError){let detail=acceptError.message;try{const payload=await acceptError.context.json();detail=payload.error||detail}catch{}throw new Error(detail)}
    if(!accepted?.ok)throw new Error(accepted?.error||'No se pudo confirmar la invitación.');
    await requireAdmin();
    history.replaceState({},document.title,location.pathname);
    $('loginMsg').textContent='Acceso confirmado. Abriendo el administrador…';
    await refresh();
    return;
   }
   if(data.session&&(inviteFlow||recoveryFlow)){
    $('login').hidden=true;$('dashboard').hidden=true;$('setPassword').hidden=false;
    $('setPassword').querySelector('h1').textContent=inviteFlow?'Activa tu acceso':'Restablece tu contraseña';
    $('setPassword').querySelector('p').textContent=inviteFlow?'Define una contraseña personal para entrar al administrador.':'Elige una contraseña nueva para tu cuenta.';
    $('setPasswordMsg').textContent='Enlace verificado. Crea tu contraseña.';
    return;
   }
   if(data.session){
    $('loginMsg').textContent='Sesión encontrada. Verificando permisos…';
    await requireAdmin();await refresh();
   }else{$('login').hidden=false;$('dashboard').hidden=true;$('setPassword').hidden=true;$('loginMsg').textContent='Ingresa con el correo que recibió una invitación.'}
  }catch(err){$('login').hidden=false;$('dashboard').hidden=true;$('setPassword').hidden=true;$('loginMsg').textContent='No se pudo iniciar el administrador: '+(err?.message||'Error de conexión.')}
 })();
})();