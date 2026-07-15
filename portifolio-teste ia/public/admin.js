const adminMessage = document.getElementById('admin-message');
const adminPanel = document.getElementById('admin-panel');
const loginForm = document.getElementById('admin-login-form');

let token = localStorage.getItem('moda2026-token') || '';
let isAdmin = false;

function setMessage(message, isError = false) {
  adminMessage.textContent = message;
  adminMessage.style.color = isError ? '#ff7b7b' : '#24d6b5';
}

async function request(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(path, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || 'Erro na requisição');
  }
  return data;
}

async function loadAdminData() {
  try {
    const me = await request('/api/auth/me');
    isAdmin = me.user?.role === 'admin';
    if (!isAdmin) {
      setMessage('Acesso restrito ao administrador.', true);
      return;
    }
    const products = await request('/api/admin/products');
    const orders = await request('/api/admin/orders');
    adminPanel.innerHTML = `
      <h3>Produtos</h3>
      <form id="product-form" class="admin-form">
        <input id="productName" placeholder="Nome do produto" required />
        <input id="productCategory" placeholder="Categoria" required />
        <input id="productPrice" type="number" placeholder="Preço" required />
        <input id="productDiscount" type="number" placeholder="Desconto" required />
        <input id="productStock" type="number" placeholder="Estoque" required />
        <textarea id="productDescription" placeholder="Descrição"></textarea>
        <button class="btn btn-primary" type="submit">Adicionar produto</button>
      </form>
      <div class="admin-list">
        ${products.map(product => `
          <div class="cart-item">
            <div>
              <strong>${product.name}</strong>
              <div>${product.category} • Estoque: ${product.stock}</div>
            </div>
            <button class="btn btn-outline" data-delete-id="${product.id}">Remover</button>
          </div>
        `).join('')}
      </div>
      <h3>Pedidos</h3>
      <div class="admin-list">
        ${orders.length ? orders.map(order => `
          <div class="cart-item">
            <div>
              <strong>${order.customerName}</strong>
              <div>${order.paymentMethod.toUpperCase()} • ${new Date(order.createdAt).toLocaleString('pt-BR')}</div>
            </div>
            <span>R$ ${order.total.toFixed(2)}</span>
          </div>
        `).join('') : '<p>Nenhum pedido ainda.</p>'}
      </div>
    `;

    document.getElementById('product-form').addEventListener('submit', async event => {
      event.preventDefault();
      const payload = {
        name: document.getElementById('productName').value,
        category: document.getElementById('productCategory').value,
        price: Number(document.getElementById('productPrice').value),
        discount: Number(document.getElementById('productDiscount').value),
        stock: Number(document.getElementById('productStock').value),
        description: document.getElementById('productDescription').value,
        badge: 'Novo'
      };
      await request('/api/admin/products', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      setMessage('Produto criado com sucesso.');
      loadAdminData();
    });

    adminPanel.querySelectorAll('[data-delete-id]').forEach(button => {
      button.addEventListener('click', async () => {
        const id = button.getAttribute('data-delete-id');
        await request(`/api/admin/products/${id}`, { method: 'DELETE' });
        setMessage('Produto removido.');
        loadAdminData();
      });
    });
  } catch (error) {
    setMessage(error.message, true);
  }
}

loginForm?.addEventListener('submit', async event => {
  event.preventDefault();
  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: document.getElementById('adminEmail').value,
        password: document.getElementById('adminPassword').value
      })
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Erro no login');
    }
    token = data.token;
    localStorage.setItem('moda2026-token', token);
    setMessage('Login realizado com sucesso.');
    loadAdminData();
  } catch (error) {
    setMessage(error.message, true);
  }
});

if (token) {
  loadAdminData();
}
