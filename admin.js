```javascript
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

  $('#ordersList').innerHTML=orders.length
    ?orders.map(o=>`<article class="order-card">
      <div class="order-top">
        <strong>${safe(o.name)}</strong>
        <span class
