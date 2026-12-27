
const API = 'https://script.google.com/macros/s/AKfycbzo93LqtZXEfn3Js2g1dzzvHqq4_DOgBNBJp4l5-w2UYOxd7zFlzgFQrSfY1nONi9Qmzw/exec';

const defaultProducts = [
 {id:'beef',name:'Говядина',description:'Свежая говядина',price:'550',unit:'кг',available:true,image:'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?auto=format&fit=crop&w=900&q=85'},
 {id:'pork',name:'Свинина',description:'Свежая свинина',price:'450',unit:'кг',available:true,image:'https://images.unsplash.com/photo-1602470520998-f4a52199a3d6?auto=format&fit=crop&w=900&q=85'},
 {id:'chicken',name:'Курица',description:'Куриное мясо',price:'300',unit:'кг',available:true,image:'https://images.unsplash.com/photo-1604503468506-a8da13d82791?auto=format&fit=crop&w=900&q=85'}
];

const read=(key,fallback)=>{
  try{return JSON.parse(localStorage.getItem(key))??fallback}
  catch{return fallback}
};

let products = defaultProducts;

const grid=document.getElementById('productGrid');

function escapeHtml(value){
  return String(value??'').replace(/[&<>"']/g,c=>({
    '&':'&amp;',
    '<':'&lt;',
    '>':'&gt;',
    '"':'&quot;',
    "'":'&#39;'
  }[c]));
}

function renderProducts(){
  const visible=products.filter(p=>p.available);

  grid.innerHTML=visible.length
    ?visible.map(p=>`
      <article class="product-card">
        <div class="product-image">
          <img src="${escapeHtml(p.image||'')}" alt="${escapeHtml(p.name)}" loading="lazy">
          <span class="available"><i></i>В наличии</span>
        </div>
        <div class="product-info">
          <h3>${escapeHtml(p.name)}</h3>
          <p class="product-description">${escapeHtml(p.description||'')}</p>
          <div class="price">
            ${escapeHtml(p.price||'Цена по запросу')}
            <small>${p.price?`₽ / ${escapeHtml(p.unit||'кг')}`:''}</small>
          </div>
        </div>
      </article>
    `).join('')
    :'<div class="empty-catalog">Сейчас товары не добавлены. Загляните позже.</div>';
}

function loadProducts(){
  return new Promise((resolve,reject)=>{
    const callbackName='receiveProducts_'+Date.now();

    const script=document.createElement('script');

    window[callbackName]=data=>{
      delete window[callbackName];
      script.remove();

      if(data && data.success && Array.isArray(data.products)){
        products=data.products;
        renderProducts();
        resolve();
      }else{
        reject(new Error('Ошибка загрузки товаров'));
      }
    };

    script.onerror=()=>{
      delete window[callbackName];
      script.remove();
      reject(new Error('Не удалось подключиться к серверу'));
    };

    script.src=API+'?callback='+callbackName+'&t='+Date.now();
    document.body.appendChild(script);
  });
}

renderProducts();

loadProducts().catch(error=>{
  console.error(error);
  grid.innerHTML='<div class="empty-catalog">Не удалось загрузить каталог. Обновите страницу позже.</div>';
});

const modal=document.getElementById('orderModal');
const form=document.getElementById('orderForm');
const success=document.getElementById('successMessage');

function openModal(){
  modal.classList.add('open');
  modal.setAttribute('aria-hidden','false');
  document.body.style.overflow='hidden';
}

function closeModal(){
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden','true');
  document.body.style.overflow='';
}

document.getElementById('openOrder').addEventListener('click',openModal);

modal.querySelectorAll('[data-close]').forEach(el=>{
  el.addEventListener('click',closeModal);
});

document.addEventListener('keydown',e=>{
  if(e.key==='Escape')closeModal();
});

form.addEventListener('submit',async e=>{
  e.preventDefault();

  const data=Object.fromEntries(new FormData(form).entries());

  try{
    await fetch(API,{
      method:'POST',
      mode:'no-cors',
      headers:{
        'Content-Type':'text/plain;charset=utf-8'
      },
      body:JSON.stringify({
        name:data.name,
        phone:data.phone,
        max:data.max||'',
        order:data.order
      })
    });

    const orders=read('meatOrders',[]);

    orders.unshift({
      ...data,
      id:Date.now(),
      createdAt:new Date().toISOString(),
      status:'Новая'
    });

    localStorage.setItem('meatOrders',JSON.stringify(orders));

    form.hidden=true;
    success.hidden=false;

  }catch(error){
    alert('Ошибка отправки заявки');
    console.error(error);
  }
});

modal.querySelectorAll('.success-message [data-close]').forEach(el=>{
  el.addEventListener('click',()=>{
    closeModal();
    form.reset();
    form.hidden=false;
    success.hidden=true;
  });
});
