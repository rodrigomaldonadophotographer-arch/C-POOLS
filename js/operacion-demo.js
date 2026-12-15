(() => {
"use strict";
const KEY="cc_pools_demo_clean_v1";
const money=n=>new Intl.NumberFormat("es-MX",{style:"currency",currency:"MXN",maximumFractionDigits:2}).format(Number(n||0));
const stamp=v=>new Intl.DateTimeFormat("es-MX",{dateStyle:"short",timeStyle:"short"}).format(new Date(v));
const day=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");};
const makeId=p=>p+"_"+(crypto.randomUUID?crypto.randomUUID().slice(0,8):Date.now().toString(36));
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
function seed(){
 const branches=[{id:"centro",name:"Sucursal Centro",location:"Puerto Vallarta"},{id:"marina",name:"Sucursal Marina",location:"Puerto Vallarta"},{id:"almacen",name:"Almacén Central",location:"Bodega principal"}];
 const products=[
 {id:"bomba-supra",name:"Bomba Aqua Pak Supra F",type:"producto",category:"Bombas",code:"CC-BOM-01",price:4850,minStock:3,active:true,image:""},
 {id:"filtro-pentair",name:"Filtro para alberca Pentair",type:"producto",category:"Filtración",code:"CC-FIL-01",price:6200,minStock:3,active:true,image:""},
 {id:"quimico-cloro",name:"Cloro para alberca",type:"producto",category:"Químicos",code:"CC-QUI-01",price:285,minStock:10,active:true,image:""},
 {id:"calentador",name:"Calentador para alberca",type:"producto",category:"Calentadores",code:"CC-CAL-01",price:12800,minStock:2,active:true,image:""},
 {id:"mantenimiento",name:"Servicio de mantenimiento",type:"servicio",category:"Servicios",code:"CC-SER-01",price:950,minStock:0,active:true,image:""},
 {id:"revision",name:"Diagnóstico de equipo",type:"servicio",category:"Servicios",code:"CC-SER-02",price:650,minStock:0,active:true,image:""}
 ];
 const stocks=[["centro","bomba-supra",5],["centro","filtro-pentair",8],["centro","quimico-cloro",25],["centro","calentador",2],["marina","bomba-supra",3],["marina","filtro-pentair",5],["marina","quimico-cloro",18],["marina","calentador",1],["almacen","bomba-supra",12],["almacen","filtro-pentair",20],["almacen","quimico-cloro",60],["almacen","calentador",6]].map(([branchId,productId,quantity])=>({branchId,productId,quantity}));
 const opened=new Date();opened.setHours(8,0,0,0);
 const sessions=[{id:"caja-centro",branchId:"centro",status:"open",openingAmount:1500,cashSales:0,cardSales:0,transferSales:0,openedAt:opened.toISOString(),closedAt:null},{id:"caja-marina",branchId:"marina",status:"open",openingAmount:1000,cashSales:0,cardSales:0,transferSales:0,openedAt:opened.toISOString(),closedAt:null}];
 return {branches,products,stocks,sessions,sales:[],movements:[],promotions:[{id:"promo-demo",name:"Mantenimiento preventivo",description:"Oferta ilustrativa para temporada.",type:"porcentaje",value:10,startDate:"",endDate:"",active:true}],workOrders:[{id:"orden-demo",title:"Mantenimiento preventivo de alberca",serviceType:"Mantenimiento",branchId:"marina",client:"Cliente de muestra",scheduledOn:"",notes:"Orden ilustrativa para revisar el seguimiento.",status:"programado",createdAt:new Date().toISOString()}],orders:[{id:"pedido-demo",title:"Equipo de filtración para alberca",type:"Producto",branchId:"centro",client:"Cliente de muestra",phone:"",requestedOn:"",details:"Solicitud ilustrativa para revisar el seguimiento.",status:"recibido",createdAt:new Date().toISOString()}],quotes:[],communication:{whatsappNumber:"",whatsappTemplate:"Hola {cliente}, te compartimos el presupuesto {folio} por {total}. Quedamos atentos.",emailFrom:"",emailReply:"",emailSubject:"Presupuesto {folio} | C&C Albercas y Más"}};
}
function load(){try{const raw=localStorage.getItem(KEY);if(raw){const d=JSON.parse(raw);if(d&&Array.isArray(d.branches)&&Array.isArray(d.products)&&Array.isArray(d.stocks)&&Array.isArray(d.sessions)&&Array.isArray(d.movements)&&Array.isArray(d.sales)){if(!Array.isArray(d.promotions))d.promotions=[];if(!Array.isArray(d.workOrders))d.workOrders=[];d.products.forEach(p=>{if(typeof p.minStock!=="number")p.minStock=p.type==="producto"?3:0;if(typeof p.image!=="string")p.image="";});if(!Array.isArray(d.orders))d.orders=[];if(!Array.isArray(d.quotes))d.quotes=[];if(!d.communication)d.communication={whatsappNumber:"",whatsappTemplate:"Hola {cliente}, te compartimos el presupuesto {folio} por {total}. Quedamos atentos.",emailFrom:"",emailReply:"",emailSubject:"Presupuesto {folio} | C&C Albercas y Más"};return d;}}}catch(e){console.warn("No se pudo leer la demo guardada.",e);}return seed();}
let data=load(),active="resumen",toastTimer;
const params=new URLSearchParams(location.search);
let previewQuoteId=null;
$("#modeLabel").textContent=params.get("modo")==="personal"?"DEMOSTRACIÓN · VISTA DE PERSONAL":params.get("modo")==="administracion"?"DEMOSTRACIÓN · VISTA ADMINISTRATIVA":"DEMOSTRACIÓN · ACCESO ABIERTO";
function save(){try{localStorage.setItem(KEY,JSON.stringify(data));}catch(e){toast("El navegador no pudo guardar cambios. Revisa el espacio disponible.");}}
function toast(msg){const el=$("#toast");el.textContent=msg;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2800);}
function bname(id){return data.branches.find(x=>x.id===id)?.name||"Ubicación";}
function pname(id){return data.products.find(x=>x.id===id)?.name||"Artículo";}
function stock(branchId,productId){let row=data.stocks.find(x=>x.branchId===branchId&&x.productId===productId);if(!row){row={branchId,productId,quantity:0};data.stocks.push(row);}return row;}
function openSession(branchId){return data.sessions.find(x=>x.branchId===branchId&&x.status==="open");}
function branchId(){return $("#globalBranch").value||data.branches[0]?.id;}
function movement(obj){data.movements.unshift({id:makeId("mov"),createdAt:new Date().toISOString(),...obj});}
function options(el,items,selected,label){if(!el)return;const old=selected||el.value;el.innerHTML=items.length?items.map(x=>'<option value="'+esc(x.id)+'">'+esc(label(x))+'</option>').join(""):'<option value="">Sin opciones</option>';if(items.some(x=>x.id===old))el.value=old;}
function activeProducts(type){return data.products.filter(p=>p.active&&(!type||p.type===type));}
function nav(view){if(!$$("[data-panel]").some(x=>x.dataset.panel===view))view="resumen";active=view;$$("[data-panel]").forEach(x=>{x.hidden=x.dataset.panel!==view;x.classList.toggle("active",x.dataset.panel===view);});$$("[data-view]").forEach(x=>x.classList.toggle("active",x.dataset.view===view));const names={resumen:"Resumen general",caja:"Multicaja",inventario:"Multiinventario",traspasos:"Traspasos",catalogo:"Catálogo y edición",promociones:"Promociones",servicios:"Servicios programados",sucursales:"Sucursales",movimientos:"Historial de movimientos",pedidos:"Pedidos",presupuestos:"Presupuestos",comunicaciones:"WhatsApp y correo"};$("#pageTitle").textContent=names[view];$("#sidebar").classList.remove("open");$("#mobileMenu").setAttribute("aria-expanded","false");if(location.hash!=="#"+view)history.replaceState(null,"",location.pathname+location.search+"#"+view);render();}
function selectors(){options($("#globalBranch"),data.branches,$("#globalBranch").value,x=>x.name);options($("#inventoryBranch"),data.branches,$("#inventoryBranch").value||branchId(),x=>x.name);options($("#transferFrom"),data.branches,$("#transferFrom").value,x=>x.name);options($("#transferTo"),data.branches,$("#transferTo").value||data.branches[1]?.id,x=>x.name);const products=activeProducts(),label=p=>p.name+(p.type==="servicio"?" · Servicio":" · "+(stock(branchId(),p.id).quantity===0?"SIN EXISTENCIA":stock(branchId(),p.id).quantity+" pzas."));options($("#saleProduct"),products,$("#saleProduct").value,label);options($("#entryProduct"),activeProducts("producto"),$("#entryProduct").value,label);options($("#transferProduct"),activeProducts("producto"),$("#transferProduct").value,label);options($("#workBranch"),data.branches,$("#workBranch").value,x=>x.name);options($("#orderBranch"),data.branches,$("#orderBranch").value,x=>x.name);options($("#quoteBranch"),data.branches,$("#quoteBranch").value||branchId(),x=>x.name);options($("#quoteProduct"),activeProducts(),$("#quoteProduct").value,p=>p.name+(p.type==="servicio"?" · Servicio":""));}
function activity(x){const icon=x.type==="venta"?"$":x.type==="traspaso"?"⇄":x.type==="entrada"?"+":"↻",title=x.type==="venta"?"Venta":x.type==="traspaso"?"Traspaso":x.type==="entrada"?"Entrada":"Ajuste";return '<div class="activity-row"><span class="activity-icon">'+icon+'</span><div><b>'+title+' · '+esc(pname(x.productId))+'</b><small>'+esc(bname(x.branchId))+' · '+esc(stamp(x.createdAt))+'</small></div><strong>'+(x.quantity>0?"+":"")+esc(x.quantity)+'</strong></div>';}
function summary(){
 const total=data.stocks.reduce((s,x)=>s+Number(x.quantity||0),0),sales=data.sales.filter(x=>x.createdAt.slice(0,10)===day()),totalSales=sales.reduce((s,x)=>s+x.total,0);
 $("#metricBranches").textContent=data.branches.length;$("#metricStock").textContent=total.toLocaleString("es-MX");$("#metricCash").textContent=data.sessions.filter(x=>x.status==="open").length;$("#metricSales").textContent=money(totalSales);$("#metricSalesCount").textContent=sales.length+" operaciones registradas";
 $("#cashOverview").innerHTML=data.branches.map(b=>{const s=openSession(b.id),total=s?s.cashSales+s.cardSales+s.transferSales:0;return '<div class="cash-overview-row"><div><b>'+esc(b.name)+'</b><small>'+(s?"Caja abierta":"Caja cerrada")+'</small></div><strong>'+(s?money(total):"—")+'</strong></div>';}).join("");
 $("#recentActivity").innerHTML=data.movements.slice(0,5).map(activity).join("")||'<div class="empty-row">Todavía no hay movimientos. Registra una operación para probar.</div>';
 $("#branchStock").innerHTML=data.branches.map(b=>{const rows=data.stocks.filter(x=>x.branchId===b.id),qty=rows.reduce((s,x)=>s+x.quantity,0),count=rows.filter(x=>x.quantity>0).length;return '<div class="branch-stock-card"><b>'+esc(b.name)+'</b><strong>'+qty.toLocaleString("es-MX")+'</strong><small>unidades · '+count+' artículos con existencia</small></div>';}).join("");
}
function cash(){
 const bid=branchId(),s=openSession(bid),b=data.branches.find(x=>x.id===bid);$("#cashBranchTitle").textContent="Caja · "+(b?.name||"Sucursal");$("#cashStatus").textContent=s?"ABIERTA":"CERRADA";$("#cashStatus").classList.toggle("open",!!s);$("#cashClosedState").hidden=!!s;$("#cashOpenState").hidden=!s;
 if(s){$("#cashOpening").textContent=money(s.openingAmount);$("#cashTotal").textContent=money(s.cashSales+s.cardSales+s.transferSales);$("#cashBreakdown").innerHTML="<span>Efectivo: "+money(s.cashSales)+"</span><span>Tarjeta: "+money(s.cardSales)+"</span><span>Transferencia: "+money(s.transferSales)+"</span>";}
 const p=data.products.find(x=>x.id===$("#saleProduct").value),qty=Number($("#saleQty").value||1);$("#saleEstimate").textContent=money((p?.price||0)*qty);
 $("#cashHistory").innerHTML=data.sessions.slice().sort((a,b)=>b.openedAt.localeCompare(a.openedAt)).map(x=>'<tr><td><b>'+esc(bname(x.branchId))+'</b></td><td>'+(x.status==="open"?'<span class="stock-good">Abierta</span>':"Cerrada")+'</td><td>'+money(x.openingAmount)+'</td><td>'+money(x.cashSales+x.cardSales+x.transferSales)+'</td><td>'+esc(stamp(x.closedAt||x.openedAt))+'</td></tr>').join("")||'<tr><td colspan="5" class="empty-row">Sin sesiones de caja.</td></tr>';
}
function stockState(product,quantity){
 if(quantity<=0)return {key:"out",label:"Sin existencia"};
 if(quantity<=Number(product.minStock??3))return {key:"low",label:"Stock bajo"};
 return {key:"good",label:"En stock"};
}
function inventory(){
 const bid=$("#inventoryBranch").value||branchId(),rows=activeProducts("producto").map(p=>({product:p,quantity:stock(bid,p.id).quantity,state:stockState(p,stock(bid,p.id).quantity)}));
 const out=rows.filter(x=>x.state.key==="out"),low=rows.filter(x=>x.state.key==="low"),good=rows.filter(x=>x.state.key==="good");
 $("#inventoryTitle").textContent="Existencias · "+bname(bid);
 $("#stockAlerts").innerHTML='<div class="stock-alert-summary"><span class="stock-alert out"><b>'+out.length+'</b> Sin existencia</span><span class="stock-alert low"><b>'+low.length+'</b> Stock bajo</span><span class="stock-alert good"><b>'+good.length+'</b> En stock</span></div>'+
 (out.length||low.length?'<p class="stock-alert-message">'+(out.length?out.length+" artículo(s) sin existencia. ":"")+(low.length?low.length+" artículo(s) por debajo o en el mínimo configurado.":"")+'</p>':'<p class="stock-alert-message">Todos los productos están por encima de su mínimo configurado.</p>');
 $("#inventoryRows").innerHTML=rows.map(({product:p,quantity:qty,state})=>'<tr><td><div class="inventory-product">'+(p.image?'<img src="'+p.image+'" alt="">':'<span class="image-placeholder">—</span>')+'<div><b>'+esc(p.name)+'</b><br><small>'+esc(p.code||"Sin clave")+' · Mínimo: '+Number(p.minStock??3)+'</small></div></div></td><td>'+esc(p.category)+'</td><td><b>'+qty+'</b></td><td>'+money(p.price)+'</td><td><span class="stock-status '+state.key+'">'+state.label+'</span></td></tr>').join("")||'<tr><td colspan="5" class="empty-row">No hay productos activos.</td></tr>';
}
function transfers(){$("#transferHistory").innerHTML=data.movements.filter(x=>x.type==="traspaso").slice(0,15).map(x=>'<div class="activity-row"><span class="activity-icon">⇄</span><div><b>'+esc(pname(x.productId))+'</b><small>'+esc(bname(x.fromBranchId))+' → '+esc(bname(x.toBranchId))+' · '+esc(stamp(x.createdAt))+'</small></div><strong>'+esc(x.quantity)+' pzas.</strong></div>').join("")||'<div class="empty-row">Aún no hay traspasos. Registra uno para probar.</div>';}
function catalog(){
 $("#productCount").textContent=data.products.filter(x=>x.active).length;
 $("#productList").innerHTML=data.products.map(p=>{
 const usage=data.sales.some(x=>x.productId===p.id)||data.movements.some(x=>x.productId===p.id)||data.quotes.some(x=>x.productId===p.id)||data.workOrders.some(x=>x.serviceId===p.id);
 const stockTotal=p.type==="producto"?data.stocks.filter(x=>x.productId===p.id).reduce((sum,x)=>sum+Number(x.quantity||0),0):null;
 return '<div class="product-item catalog-product">'+(p.image?'<img class="catalog-thumb" src="'+p.image+'" alt="">':'<span class="catalog-thumb image-placeholder">—</span>')+'<div class="catalog-product-info"><b>'+esc(p.name)+'</b><small>'+esc(p.category)+' · '+(p.type==="servicio"?"Servicio":"Producto")+' · '+money(p.price)+(p.active?"":" · Oculto")+(p.type==="producto"?" · "+stockTotal+" pzas.":"")+'</small><small>'+(p.type==="producto"?"Mínimo por sucursal: "+Number(p.minStock??3):"Servicio sin control de existencias")+'</small></div><div class="item-actions"><button data-action="edit-product" data-id="'+esc(p.id)+'">Editar</button><button data-action="toggle-product" data-id="'+esc(p.id)+'">'+(p.active?"Ocultar":"Activar")+'</button><button class="delete" data-action="delete-product" data-id="'+esc(p.id)+'">'+(usage?"Eliminar*":"Eliminar")+'</button></div></div>';
 }).join("")||'<div class="empty-row">No hay artículos.</div>';
}
function promotions(){
 $("#promotionCount").textContent=data.promotions.length;
 $("#promotionList").innerHTML=data.promotions.map(p=>'<div class="product-item"><div><b>'+esc(p.name)+'</b><small>'+esc(p.description||"Sin descripción")+' · '+(p.type==="porcentaje"?esc(p.value)+"%":money(p.value))+' · '+(p.active?"Activa":"Pausada")+'</small><small>Vigencia: '+esc(p.startDate||"Sin inicio")+' a '+esc(p.endDate||"Sin fin")+'</small></div><div class="item-actions"><button data-action="toggle-promotion" data-id="'+esc(p.id)+'">'+(p.active?"Pausar":"Activar")+'</button></div></div>').join("")||'<div class="empty-row">Todavía no hay promociones.</div>';
}
function workOrders(){
 const states={pendiente:"Pendiente",programado:"Programado",en_proceso:"En proceso",terminado:"Terminado",cancelado:"Cancelado"};
 $("#workCount").textContent=data.workOrders.length;
 $("#workOrderList").innerHTML=data.workOrders.slice().sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).map(w=>'<div class="product-item"><div><b>'+esc(w.title)+'</b><small>'+esc(w.serviceType)+' · '+esc(bname(w.branchId))+' · '+esc(w.client||"Sin cliente")+'</small><small>'+esc(w.scheduledOn||"Sin fecha")+" · "+esc(states[w.status]||w.status)+'</small><small>'+esc(w.notes||"")+'</small></div><div class="item-actions"><button data-action="advance-work" data-id="'+esc(w.id)+'">'+(w.status==="terminado"||w.status==="cancelado"?"Finalizada":"Avanzar")+'</button></div></div>').join("")||'<div class="empty-row">Todavía no hay órdenes de servicio.</div>';
}
function branches(){$("#branchCount").textContent=data.branches.length;$("#branchList").innerHTML=data.branches.map(b=>{const qty=data.stocks.filter(x=>x.branchId===b.id).reduce((s,x)=>s+x.quantity,0),s=openSession(b.id);return '<div class="branch-item"><div><b>'+esc(b.name)+'</b><small>'+esc(b.location||"Ubicación por definir")+' · '+qty+' unidades · Caja '+(s?"abierta":"cerrada")+'</small></div><span class="status-pill '+(s?"open":"")+'">'+(s?"ACTIVA":"REGISTRADA")+'</span></div>';}).join("");}
function movements(){const f=$("#movementFilter").value;const list=data.movements.filter(x=>f==="todos"||x.type===f);$("#movementRows").innerHTML=list.map(x=>{const t=x.type==="venta"?"Venta":x.type==="entrada"?"Entrada":x.type==="ajuste"?"Ajuste":"Traspaso",branch=x.type==="traspaso"?bname(x.fromBranchId)+" → "+bname(x.toBranchId):bname(x.branchId);return '<tr><td>'+esc(stamp(x.createdAt))+'</td><td><b>'+t+'</b></td><td>'+esc(pname(x.productId))+'</td><td>'+esc(branch)+'</td><td>'+esc(x.quantity)+'</td><td>'+esc(x.note||"—")+'</td></tr>';}).join("")||'<tr><td colspan="6" class="empty-row">No hay movimientos para este filtro.</td></tr>';}

function orders(){
 const states={recibido:"Recibido",en_revision:"En revisión",preparado:"Preparado",entregado:"Entregado",cancelado:"Cancelado"};
 $("#orderCount").textContent=data.orders.length;
 $("#orderList").innerHTML=data.orders.slice().sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).map(o=>'<div class="product-item"><div><b>'+esc(o.title)+'</b><small>'+esc(o.type)+' · '+esc(o.client)+' · '+esc(bname(o.branchId))+'</small><small>'+esc(o.requestedOn||"Fecha por definir")+' · '+esc(states[o.status]||o.status)+'</small><small>'+esc(o.details||"")+'</small></div><div class="item-actions"><button data-action="advance-order" data-id="'+esc(o.id)+'">'+(o.status==="entregado"||o.status==="cancelado"?"Finalizado":"Avanzar")+'</button></div></div>').join("")||'<div class="empty-row">Todavía no hay pedidos.</div>';
}
function quoteMessage(q){
 const folio="CC-"+String(data.quotes.indexOf(q)+1).padStart(4,"0");
 const total=money(q.total);
 const template=data.communication.whatsappTemplate||"Hola {cliente}, te compartimos el presupuesto {folio} por {total}.";
 return {folio,total,whatsapp:template.replaceAll("{cliente}",q.client).replaceAll("{folio}",folio).replaceAll("{total}",total),subject:(data.communication.emailSubject||"Presupuesto {folio} | C&C Albercas y Más").replaceAll("{folio}",folio),emailBody:"Hola "+q.client+",\n\nTe compartimos el presupuesto "+folio+" de C&C Albercas y Más.\n\nConcepto: "+q.productName+"\nCantidad: "+q.quantity+"\nPrecio unitario: "+money(q.unitPrice)+"\nDescuento: "+q.discount+"%\nTotal estimado: "+total+"\n\n"+(q.notes||"Quedamos atentos a tus comentarios.")+"\n\nEste documento es una cotización de demostración."};
}
function quotes(){
 $("#quoteCount").textContent=data.quotes.length;
 $("#quoteList").innerHTML=data.quotes.map(q=>{const m=quoteMessage(q);return '<div class="product-item"><div><b>'+esc(m.folio)+' · '+esc(q.client)+'</b><small>'+esc(q.productName)+' · '+q.quantity+' pza(s) · '+money(q.total)+'</small><small>'+esc(q.email||"Sin correo capturado")+' · '+esc(q.phone||"Sin WhatsApp capturado")+'</small></div><div class="item-actions"><button data-action="preview-quote" data-id="'+esc(q.id)+'">Ver envío</button></div></div>';}).join("")||'<div class="empty-row">Crea una cotización para probar el flujo.</div>';
 const q=data.quotes.find(x=>x.id===previewQuoteId)||data.quotes[0];
 $("#quotePreview").innerHTML=q?quotePreviewMarkup(q):'<p class="empty-row">Crea un presupuesto y selecciona “Ver envío” para revisar el correo y WhatsApp.</p>';
}
function quotePreviewMarkup(q){
 const m=quoteMessage(q);
 return '<div class="preview-section"><b>Correo electrónico · '+esc(m.subject)+'</b><small>Para: '+esc(q.email||"correo del cliente pendiente")+'</small><small>De: '+esc(data.communication.emailFrom||"remitente por configurar")+'</small><pre>'+esc(m.emailBody)+'</pre></div><div class="preview-section"><b>WhatsApp · '+esc(data.communication.whatsappNumber||"número de empresa por configurar")+'</b><small>Destino: '+esc(q.phone||"número del cliente pendiente")+'</small><pre>'+esc(m.whatsapp)+'</pre></div><p class="form-note">Vista previa solamente. No se ha enviado nada.</p>';
}
function communications(){
 const cfg=data.communication;
 $("#configWhatsapp").value=cfg.whatsappNumber||"";
 $("#configWhatsappTemplate").value=cfg.whatsappTemplate||"";
 $("#configEmailFrom").value=cfg.emailFrom||"";
 $("#configEmailReply").value=cfg.emailReply||"";
 $("#configEmailSubject").value=cfg.emailSubject||"";
 const q=data.quotes.find(x=>x.id===previewQuoteId)||data.quotes[0];
 $("#communicationPreview").innerHTML=q?quotePreviewMarkup(q):'<p class="empty-row">Primero crea un presupuesto para ver un ejemplo completo.</p>';
}
function updateQuoteEstimate(){
 const p=data.products.find(x=>x.id===$("#quoteProduct").value),qty=Math.max(1,Number($("#quoteQty").value||1)),discount=Math.min(100,Math.max(0,Number($("#quoteDiscount").value||0)));
 $("#quoteEstimate").textContent=money((p?.price||0)*qty*(1-discount/100));
}

function render(){selectors();summary();cash();inventory();transfers();catalog();promotions();workOrders();orders();quotes();communications();branches();movements();}
let pendingProductImage="";
function showProductImage(){
 const img=$("#productImagePreview"),empty=$("#productImageEmpty"),remove=$("#removeProductImage");
 if(pendingProductImage){img.src=pendingProductImage;img.hidden=false;empty.hidden=true;remove.disabled=false;}
 else{img.removeAttribute("src");img.hidden=true;empty.hidden=false;remove.disabled=true;}
}
function clearProduct(){ $("#productForm").reset();$("#productId").value="";$("#productFormTitle").textContent="Agregar artículo";pendingProductImage="";$("#productMinStock").value=3;showProductImage();$("#minStockField").hidden=$("#productType").value==="servicio"; }
$("#productType").addEventListener("change",()=>{$("#minStockField").hidden=$("#productType").value==="servicio";});
$("#productImage").addEventListener("change",e=>{
 const file=e.target.files?.[0];if(!file)return;
 if(!file.type.startsWith("image/")){toast("Selecciona un archivo de imagen.");e.target.value="";return;}
 if(file.size>12*1024*1024){toast("La imagen debe pesar menos de 12 MB.");e.target.value="";return;}
 const reader=new FileReader();reader.onload=()=>{
 const image=new Image();image.onload=()=>{
 const max=900,scale=Math.min(1,max/Math.max(image.width,image.height)),canvas=document.createElement("canvas");
 canvas.width=Math.round(image.width*scale);canvas.height=Math.round(image.height*scale);
 canvas.getContext("2d").drawImage(image,0,0,canvas.width,canvas.height);
 pendingProductImage=canvas.toDataURL("image/jpeg",0.78);showProductImage();
 };image.onerror=()=>toast("No se pudo procesar la imagen.");image.src=reader.result;
 };reader.readAsDataURL(file);
});
$("#removeProductImage").addEventListener("click",()=>{pendingProductImage="";$("#productImage").value="";showProductImage();});
$("#globalBranch").addEventListener("change",render);
$("#inventoryBranch").addEventListener("change",inventory);
$("#saleProduct").addEventListener("change",cash);
$("#saleQty").addEventListener("input",cash);
$("#movementFilter").addEventListener("change",movements);
$("#quoteProduct").addEventListener("change",updateQuoteEstimate);$("#quoteQty").addEventListener("input",updateQuoteEstimate);$("#quoteDiscount").addEventListener("input",updateQuoteEstimate);
$$(".side-nav [data-view]").forEach(b=>b.addEventListener("click",()=>nav(b.dataset.view)));
$$("[data-view]").filter(b=>!b.closest(".side-nav")).forEach(b=>b.addEventListener("click",()=>nav(b.dataset.view)));
$("#mobileMenu").addEventListener("click",()=>{const open=$("#sidebar").classList.toggle("open");$("#mobileMenu").setAttribute("aria-expanded",String(open));});
$("#openCashForm").addEventListener("submit",e=>{e.preventDefault();const bid=branchId();if(openSession(bid))return toast("Ya hay una caja abierta en esta sucursal.");data.sessions.unshift({id:makeId("caja"),branchId:bid,status:"open",openingAmount:Number($("#openingAmount").value),cashSales:0,cardSales:0,transferSales:0,openedAt:new Date().toISOString(),closedAt:null});save();render();toast("Caja abierta para "+bname(bid)+".");});
$("#saleForm").addEventListener("submit",e=>{e.preventDefault();const bid=branchId(),session=openSession(bid),p=data.products.find(x=>x.id===$("#saleProduct").value&&x.active),qty=Number($("#saleQty").value);if(!session)return toast("Primero abre la caja de esta sucursal.");if(!p||!Number.isInteger(qty)||qty<1)return toast("Selecciona un artículo y cantidad válida.");if(p.type==="producto"){const row=stock(bid,p.id);if(row.quantity<qty)return toast("Existencia insuficiente. Disponible: "+row.quantity+".");row.quantity-=qty;}const total=p.price*qty,pay=$("#salePayment").value;if(pay==="efectivo")session.cashSales+=total;if(pay==="tarjeta")session.cardSales+=total;if(pay==="transferencia")session.transferSales+=total;data.sales.unshift({id:makeId("venta"),branchId:bid,sessionId:session.id,productId:p.id,quantity:qty,unitPrice:p.price,total,payment:pay,createdAt:new Date().toISOString()});movement({type:"venta",branchId:bid,productId:p.id,quantity:p.type==="producto"?-qty:qty,note:"Venta de prueba · "+pay});save();render();$("#saleQty").value=1;toast("Venta de muestra registrada por "+money(total)+".");});
document.addEventListener("click",e=>{const button=e.target.closest("[data-action]");if(!button)return;const action=button.dataset.action;if(action==="close-cash"){const s=openSession(branchId());if(!s)return toast("No hay caja abierta.");const total=s.cashSales+s.cardSales+s.transferSales;s.status="closed";s.closedAt=new Date().toISOString();save();render();toast("Corte de prueba realizado: "+money(total)+".");}if(action==="reset"){if(!confirm("¿Restablecer toda la demostración? Se borrarán los cambios guardados en este navegador y volverán los datos de ejemplo."))return;data=seed();save();nav("resumen");toast("Demostración restablecida.");}if(action==="edit-product"){const p=data.products.find(x=>x.id===button.dataset.id);if(!p)return;$("#productId").value=p.id;$("#productName").value=p.name;$("#productType").value=p.type;$("#productCategory").value=p.category;$("#productPrice").value=p.price;$("#productCode").value=p.code||"";$("#productMinStock").value=Number(p.minStock??3);pendingProductImage=p.image||"";showProductImage();$("#minStockField").hidden=p.type==="servicio";$("#productFormTitle").textContent="Editar artículo";$("#productForm").scrollIntoView({behavior:"smooth",block:"center"});}if(action==="delete-product"){
 const p=data.products.find(x=>x.id===button.dataset.id);if(!p)return;
 const used=data.sales.some(x=>x.productId===p.id)||data.movements.some(x=>x.productId===p.id)||data.quotes.some(x=>x.productId===p.id)||data.workOrders.some(x=>x.serviceId===p.id);
 if(used){p.active=false;save();render();toast("Tiene historial relacionado: se ocultó para conservar los registros.");}
 else{if(!confirm("¿Eliminar definitivamente "+p.name+" de esta demostración?"))return;data.products=data.products.filter(x=>x.id!==p.id);data.stocks=data.stocks.filter(x=>x.productId!==p.id);save();render();toast("Artículo eliminado de la demostración.");}
 if($("#productId").value===p.id)clearProduct();
}if(action==="toggle-product"){const p=data.products.find(x=>x.id===button.dataset.id);if(!p)return;p.active=!p.active;save();render();toast(p.active?"Artículo activado.":"Artículo oculto del catálogo.");}if(action==="toggle-promotion"){const p=data.promotions.find(x=>x.id===button.dataset.id);if(!p)return;p.active=!p.active;save();render();toast(p.active?"Promoción activada.":"Promoción pausada.");}if(action==="preview-quote"){previewQuoteId=button.dataset.id;nav("comunicaciones");}if(action==="advance-order"){const o=data.orders.find(x=>x.id===button.dataset.id);if(!o||["entregado","cancelado"].includes(o.status))return;const order=["recibido","en_revision","preparado","entregado"];o.status=order[Math.min(order.indexOf(o.status)+1,order.length-1)];save();render();toast("Pedido actualizado: "+o.status.replace("_"," ")+".");}if(action==="advance-work"){const w=data.workOrders.find(x=>x.id===button.dataset.id);if(!w||["terminado","cancelado"].includes(w.status))return;const order=["pendiente","programado","en_proceso","terminado"];w.status=order[Math.min(order.indexOf(w.status)+1,order.length-1)];save();render();toast("Estado de servicio: "+w.status.replace("_"," ")+".");}});
$("#entryForm").addEventListener("submit",e=>{e.preventDefault();const bid=$("#inventoryBranch").value||branchId(),pid=$("#entryProduct").value,qty=Number($("#entryQty").value),type=$("#entryType").value;if(!pid||!Number.isInteger(qty)||qty<(type==="entrada"?1:0))return toast("Revisa artículo y cantidad.");const row=stock(bid,pid);let delta;if(type==="entrada"){row.quantity+=qty;delta=qty;}else{delta=qty-row.quantity;row.quantity=qty;}movement({type,branchId:bid,productId:pid,quantity:delta,note:$("#entryNote").value.trim()||(type==="entrada"?"Entrada de inventario":"Ajuste de existencias")});save();render();$("#entryForm").reset();toast("Inventario actualizado en "+bname(bid)+".");});
$("#transferForm").addEventListener("submit",e=>{e.preventDefault();const from=$("#transferFrom").value,to=$("#transferTo").value,pid=$("#transferProduct").value,qty=Number($("#transferQty").value);if(!from||!to||from===to)return toast("Elige sucursales distintas.");if(!Number.isInteger(qty)||qty<1)return toast("La cantidad debe ser mayor que cero.");const origin=stock(from,pid);if(origin.quantity<qty)return toast("Existencia insuficiente en origen. Disponible: "+origin.quantity+".");origin.quantity-=qty;stock(to,pid).quantity+=qty;movement({type:"traspaso",branchId:from,fromBranchId:from,toBranchId:to,productId:pid,quantity:qty,note:$("#transferNote").value.trim()||"Traspaso entre sucursales"});save();render();$("#transferForm").reset();selectors();toast("Traspaso registrado: "+bname(from)+" → "+bname(to)+".");});
$("#productForm").addEventListener("submit",e=>{e.preventDefault();const pid=$("#productId").value,p={name:$("#productName").value.trim(),type:$("#productType").value,category:$("#productCategory").value.trim(),price:Number($("#productPrice").value),code:$("#productCode").value.trim(),minStock:$("#productType").value==="producto"?Math.max(0,Math.floor(Number($("#productMinStock").value||0))):0,image:pendingProductImage,active:true};if(!p.name||!p.category||!Number.isFinite(p.price)||p.price<0)return toast("Completa nombre, categoría y precio válido.");if(pid){const old=data.products.find(x=>x.id===pid);if(old)Object.assign(old,p);toast("Artículo actualizado.");}else{const fresh={id:makeId("art"),...p};data.products.push(fresh);if(fresh.type==="producto")data.branches.forEach(b=>stock(b.id,fresh.id));toast("Nuevo artículo agregado.");}save();clearProduct();render();});
$("#clearProductForm").addEventListener("click",clearProduct);
$("#promotionForm").addEventListener("submit",e=>{e.preventDefault();const name=$("#promotionName").value.trim(),value=Number($("#promotionValue").value),type=$("#promotionType").value,startDate=$("#promotionStart").value,endDate=$("#promotionEnd").value;if(!name||!Number.isFinite(value)||value<=0||(type==="porcentaje"&&value>100))return toast("Revisa el nombre y el valor del descuento.");if(startDate&&endDate&&endDate<startDate)return toast("La fecha de fin no puede ser anterior al inicio.");data.promotions.unshift({id:makeId("promo"),name,description:$("#promotionDescription").value.trim(),type,value,startDate,endDate,active:true});save();$("#promotionForm").reset();render();toast("Promoción de muestra guardada.");});
$("#workForm").addEventListener("submit",e=>{e.preventDefault();const title=$("#workTitle").value.trim(),branch=$("#workBranch").value;if(!title||!branch)return toast("Completa el servicio y la sucursal.");data.workOrders.unshift({id:makeId("orden"),title,serviceType:$("#workType").value,branchId:branch,client:$("#workClient").value.trim()||"Cliente de muestra",scheduledOn:$("#workDate").value,notes:$("#workNotes").value.trim(),status:"pendiente",createdAt:new Date().toISOString()});save();$("#workForm").reset();render();toast("Orden de servicio de prueba registrada.");});

$("#orderForm").addEventListener("submit",e=>{e.preventDefault();const title=$("#orderTitle").value.trim(),client=$("#orderClient").value.trim(),branch=$("#orderBranch").value;if(!title||!client||!branch)return toast("Completa pedido, cliente y sucursal.");data.orders.unshift({id:makeId("pedido"),title,type:$("#orderType").value,branchId:branch,client,phone:$("#orderPhone").value.trim(),requestedOn:$("#orderDate").value,details:$("#orderDetails").value.trim(),status:"recibido",createdAt:new Date().toISOString()});save();$("#orderForm").reset();render();toast("Pedido de muestra registrado.");});
$("#quoteForm").addEventListener("submit",e=>{e.preventDefault();const p=data.products.find(x=>x.id===$("#quoteProduct").value&&x.active),qty=Number($("#quoteQty").value),discount=Number($("#quoteDiscount").value||0),client=$("#quoteClient").value.trim(),branch=$("#quoteBranch").value;if(!p||!Number.isInteger(qty)||qty<1||discount<0||discount>100||!client||!branch)return toast("Revisa cliente, artículo, cantidad y descuento.");const q={id:makeId("presupuesto"),client,email:$("#quoteEmail").value.trim(),phone:$("#quotePhone").value.trim(),branchId:branch,productId:p.id,productName:p.name,quantity:qty,unitPrice:p.price,discount,total:p.price*qty*(1-discount/100),notes:$("#quoteNotes").value.trim(),createdAt:new Date().toISOString()};data.quotes.unshift(q);previewQuoteId=q.id;save();$("#quoteForm").reset();render();toast("Presupuesto de muestra creado.");});
$("#communicationForm").addEventListener("submit",e=>{e.preventDefault();data.communication={whatsappNumber:$("#configWhatsapp").value.trim(),whatsappTemplate:$("#configWhatsappTemplate").value.trim(),emailFrom:$("#configEmailFrom").value.trim(),emailReply:$("#configEmailReply").value.trim(),emailSubject:$("#configEmailSubject").value.trim()};save();communications();quotes();toast("Configuración de muestra guardada.");});
$("#branchForm").addEventListener("submit",e=>{e.preventDefault();const name=$("#branchName").value.trim();if(!name)return toast("Escribe nombre de sucursal.");const b={id:makeId("suc"),name,location:$("#branchLocation").value.trim()||"Ubicación por definir"};data.branches.push(b);data.products.filter(p=>p.type==="producto").forEach(p=>stock(b.id,p.id));save();$("#branchForm").reset();render();toast("Sucursal de prueba agregada.");});
function init(){const hash=location.hash.slice(1),valid=["resumen","caja","inventario","traspasos","catalogo","promociones","servicios","pedidos","presupuestos","comunicaciones","sucursales","movimientos"];render();nav(valid.includes(hash)?hash:"resumen");}
init();
updateQuoteEstimate();
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./service-worker.js').catch(() => {}));
})();