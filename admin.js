
const API = 'https://script.google.com/macros/s/AKfycbzo93LqtZXEfn3Js2g1dzzvHqq4_DOgBNBJp4l5-w2UYOxd7zFlzgFQrSfY1nONi9Qmzw/exec';

const defaults = [
  {id:'beef',name:'Говядина',description:'Свежая говядина',price:'550',unit:'кг',available:true,image:'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?auto=format&fit=crop&w=900&q=85'},
  {id:'pork',name:'Свинина',description:'Свежая свинина',price:'450',unit:'кг',available:true,image:'https://images.unsplash.com/photo-1602470520998-f4a52199a3d6?auto=format&fit=crop&w=900&q=85'},
  {id:'chicken',name:'Курица',description:'Куриное мясо',price:'300',unit:'кг',available:true,image:'https://images.unsplash.com/photo-1604503468506-a8da13d82791?auto=format&fit=crop&w=900&q=85'}
];

const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const write=(k,v)=>localStorage.setItem(k,JSON.stringify(v));

let products=defaults;
let orders=read('meatOrders',[]);
const $=s=>document.querySelector(s);
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function loadProducts(){
  return new Promise((resolve,reject)=>{
    const old=document.querySelector('#productsLoader');
    if(old) old.remove();

    const script=document.createElement('script');
    script.id='productsLoader';
    window.receiveProducts=data=>{
      if(data && data.success && Array.isArray(data.products)){
        products=data.products;
        renderProducts();
        resolve();
      }else{
        reject(new Error('Не удалось загрузить товары'));
      }
      script.remove();
    };
    script.onerror=()=>{
      script.remove();
      reject(new Error('Ошибка подключения к серверу'));
    };
    script.src=API+'?callback=receiveProducts&t='+Date.now();
    document.body.appendChild(script);
  });
}

async function saveProducts(){
  try{
    await fetch(API,{
      method:'POST',
      mode:'no-cors',
      headers:{'Content-Type':'text/plain;charset=utf-8'},
      body:JSON.stringify({
        action:'saveProducts',
        products:products
      })
    });
    await loadProducts();
    alert('Изменения отправлены!');
  }catch(error){
    alert('Не удалось сохранить товары. Проверь подключение.');
    console.error(error);
  }
}

function renderOrders(){
  orders=read('meatOrders',[]);
  $('#orderCount').textContent=orders.length;
  $('#ordersList').innerHTML=orders.length?orders.map(o=>`<article class="order-card"><div class="order-top"><strong>${safe(o.name)}</strong><span class="order-date">${new Date(o.createdAt).toLocaleString('ru-RU')}</span></div><div class="order-body">${safe(o.order)}</div><div class="order-contact">Телефон: ${safe(o.phone)}${o.MAX?` · MAX: ${safe(o.MAX)}`:''}</div><div class="order-actions"><select data-status="${o.id}">${['Новая','В работе','Завершена'].map(s=>`<option ${o.status===s?'selected':''}>${s}</option>`).join('')}</select><button data-delete-order="${o.id}">Удалить заявку</button></div></article>`).join(''):'<div class="empty-state">Пока заявок нет.</div>';

  $('#ordersList').querySelectorAll('[data-status]').forEach(el=>el.onchange=()=>{
    const o=orders.find(x=>x.id==el.dataset.status);
    if(o){o.status=el.value;write('meatOrders',orders);}
  });

  $('#ordersList').querySelectorAll('[data-delete-order]').forEach(el=>el.onclick=()=>{
    if(confirm('Удалить эту заявку?')){
      orders=orders.filter(o=>o.id!=el.dataset.deleteOrder);
      write('meatOrders',orders);
      renderOrders();
    }
  });
}

function renderProducts(){
  $('#adminProducts').innerHTML=products.map(p=>`<article class="admin-product"><img src="${safe(p.image)}" alt=""><div class="admin-product-info"><strong>${safe(p.name)}</strong><span>${safe(p.price)} ${p.price?'₽ / '+safe(p.unit):''} · ${p.available?'В каталоге':'Скрыт'}</span></div><div class="admin-product-actions"><button data-edit="${safe(p.id)}">Изменить</button><button data-toggle="${safe(p.id)}">${p.available?'Скрыть':'Показать'}</button><button data-remove="${safe(p.id)}">Удалить</button></div></article>`).join('');

  $('#adminProducts').querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>editProduct(b.dataset.edit));

  $('#adminProducts').querySelectorAll('[data-toggle]').forEach(b=>b.onclick=async()=>{
    const p=products.find(x=>x.id===b.dataset.toggle);
    if(p){p.available=!p.available;await saveProducts();}
  });

  $('#adminProducts').querySelectorAll('[data-remove]').forEach(b=>b.onclick=async()=>{
    if(confirm('Удалить товар?')){
      products=products.filter(p=>p.id!==b.dataset.remove);
      await saveProducts();
    }
  });
}

function tab(name){
  document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===name));
  $('#ordersPanel').hidden=name!=='orders';
  $('#productsPanel').hidden=name!=='products';
}

document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>tab(b.dataset.tab));

const pm=$('#productModal');
const pf=$('#productForm');

function showProduct(){
  pm.classList.add('open');
  pm.setAttribute('aria-hidden','false');
}

function hideProduct(){
  pm.classList.remove('open');
  pm.setAttribute('aria-hidden','true');
}

pm.querySelectorAll('[data-close]').forEach(b=>b.onclick=hideProduct);

$('#addProduct').onclick=()=>{
  pf.reset();
  pf.elements.id.value='';
  pf.elements.unit.value='кг';
  pf.elements.available.checked=true;
  $('#productModalTitle').textContent='Новый товар';
  showProduct();
};

function editProduct(id){
  const p=products.find(x=>x.id===id);
  if(!p)return;

  pf.elements.id.value=p.id;
  pf.elements.name.value=p.name;
  pf.elements.description.value=p.description||'';
  pf.elements.price.value=p.price||'';
  pf.elements.unit.value=p.unit||'кг';
  pf.elements.image.value=p.image||'';
  pf.elements.available.checked=!!p.available;

  $('#productModalTitle').textContent='Изменить товар';
  showProduct();
}

pf.onsubmit=async e=>{
  e.preventDefault();

  const d=Object.fromEntries(new FormData(pf).entries());
  const p={
    id:d.id||String(Date.now()),
    name:d.name,
    description:d.description,
    price:d.price,
    unit:d.unit||'кг',
    image:d.image,
    available:pf.elements.available.checked
  };

  const i=products.findIndex(x=>x.id===p.id);
  if(i>=0)products[i]=p;
  else products.unshift(p);

  hideProduct();
  await saveProducts();
};

renderOrders();
loadProducts().catch(error=>{
  alert('Не удалось загрузить товары с сервера.');
  console.error(error);
});
