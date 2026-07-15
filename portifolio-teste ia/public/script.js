const productsGrid = document.getElementById('products-grid');
const cartItems = document.getElementById('cart-items');
const cartCount = document.getElementById('cart-count');
const subtotalEl = document.getElementById('subtotal');
const discountEl = document.getElementById('discount');
const totalEl = document.getElementById('total');
const checkoutItems = document.getElementById('checkout-items');
const checkoutSubtotal = document.getElementById('checkout-subtotal');
const checkoutDiscount = document.getElementById('checkout-discount');
const checkoutShipping = document.getElementById('checkout-shipping');
const checkoutTotal = document.getElementById('checkout-total');

let cart = JSON.parse(localStorage.getItem('moda2026-cart') || '[]');
let selectedMethod = 'pix';
let catalogProducts = [];
let currentUser = null;
let selectedCategory = 'all';
let searchTerm = '';

function formatCurrency(value) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

function saveCart() {
  localStorage.setItem('moda2026-cart', JSON.stringify(cart));
}

function getCartSummary() {
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discount = cart.reduce((sum, item) => sum + Math.round(item.price * (item.discount / 100)) * item.quantity, 0);
  const shipping = cart.length > 0 ? 19.9 : 0;
  const total = subtotal - discount + shipping;
  return { subtotal, discount, shipping, total };
}

function getVisibleProducts() {
  return catalogProducts.filter(product => {
    const matchesCategory = selectedCategory === 'all' || product.category.toLowerCase() === selectedCategory;
    const query = searchTerm.toLowerCase();
    const matchesSearch = !query || product.name.toLowerCase().includes(query) || product.category.toLowerCase().includes(query) || product.description.toLowerCase().includes(query);
    return matchesCategory && matchesSearch;
  });
}

function renderProducts(products) {
  catalogProducts = products;
  if (!productsGrid) return;
  const visibleProducts = getVisibleProducts();
  productsGrid.innerHTML = visibleProducts.map(product => `
    <article class="product-card">
      <img src="${product.image || 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=900&q=80'}" alt="${product.name}" />
      <div class="product-top">
        <h3>${product.name}</h3>
        <span class="badge">${product.badge}</span>
      </div>
      <p>${product.description}</p>
      <div class="product-actions">
        <span class="price">${formatCurrency(product.price)}</span>
        <div class="product-actions-inline">
          <a class="btn btn-outline" href="/product.html?id=${product.id}">Detalhes</a>
          <button class="btn btn-primary" data-product-id="${product.id}">Adicionar</button>
        </div>
      </div>
    </article>
  `).join('');

  productsGrid.querySelectorAll('button').forEach(button => {
    button.addEventListener('click', () => addToCart(Number(button.dataset.productId)));
  });
}

function addToCart(productId) {
  const product = catalogProducts.find(item => item.id === productId);
  if (!product) return;
  const existing = cart.find(item => item.id === productId);
  if (existing) existing.quantity += 1;
  else cart.push({ ...product, quantity: 1 });
  saveCart();
  renderCart();
}

function updateQuantity(productId, delta) {
  cart = cart.map(item => item.id === productId ? { ...item, quantity: Math.max(0, item.quantity + delta) } : item).filter(item => item.quantity > 0);
  saveCart();
  renderCart();
}

function renderCart() {
  if (!cartItems) return;
  cartCount.textContent = `${cart.reduce((sum, item) => sum + item.quantity, 0)} itens`;
  if (cart.length === 0) {
    cartItems.innerHTML = '<p>Nenhum item no carrinho ainda.</p>';
    subtotalEl.textContent = formatCurrency(0);
    discountEl.textContent = formatCurrency(0);
    totalEl.textContent = formatCurrency(0);
    if (checkoutItems) checkoutItems.innerHTML = '<p>Seu carrinho está vazio.</p>';
    return;
  }

  cartItems.innerHTML = cart.map(item => `
    <div class="cart-item">
      <div>
        <strong>${item.name}</strong>
        <div>${item.quantity}x • ${formatCurrency(item.price)}</div>
      </div>
      <div>
        <button class="btn btn-outline" data-action="minus" data-id="${item.id}">−</button>
        <button class="btn btn-outline" data-action="plus" data-id="${item.id}">+</button>
      </div>
    </div>
  `).join('');

  cartItems.querySelectorAll('button').forEach(button => {
    button.addEventListener('click', () => {
      const id = Number(button.dataset.id);
      updateQuantity(id, button.dataset.action === 'plus' ? 1 : -1);
    });
  });

  const summary = getCartSummary();
  subtotalEl.textContent = formatCurrency(summary.subtotal);
  discountEl.textContent = formatCurrency(summary.discount);
  totalEl.textContent = formatCurrency(summary.total);

  if (checkoutItems) {
    checkoutItems.innerHTML = cart.map(item => `
      <div class="cart-item">
        <div>
          <strong>${item.name}</strong>
          <div>${item.quantity}x • ${formatCurrency(item.price)}</div>
        </div>
        <span>${formatCurrency(item.price * item.quantity)}</span>
      </div>
    `).join('');
    checkoutSubtotal.textContent = formatCurrency(summary.subtotal);
    checkoutDiscount.textContent = formatCurrency(summary.discount);
    checkoutShipping.textContent = formatCurrency(summary.shipping);
    checkoutTotal.textContent = formatCurrency(summary.total);
  }
}

function setupCatalogFilters() {
  const searchInput = document.getElementById('search-input');
  const filterButtons = document.querySelectorAll('.filter-btn');

  if (searchInput) {
    searchInput.addEventListener('input', event => {
      searchTerm = event.target.value;
      renderProducts(catalogProducts);
    });
  }

  filterButtons.forEach(button => {
    button.addEventListener('click', () => {
      selectedCategory = button.dataset.category;
      filterButtons.forEach(btn => btn.classList.toggle('active', btn === button));
      renderProducts(catalogProducts);
    });
  });
}

function setupAuthForms() {
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  const authTabs = document.querySelectorAll('.auth-tab');
  const authMessage = document.getElementById('auth-message');
  const userBadge = document.getElementById('user-badge');

  if (authTabs.length) {
    authTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const mode = tab.dataset.auth;
        authTabs.forEach(item => item.classList.toggle('active', item === tab));
        document.querySelectorAll('.auth-form').forEach(form => form.classList.toggle('active', form.id === `${mode}-form`));
      });
    });
  }

  if (loginForm) {
    loginForm.addEventListener('submit', async event => {
      event.preventDefault();
      try {
        const response = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: document.getElementById('loginEmail').value,
            password: document.getElementById('loginPassword').value
          })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Erro ao entrar');
        localStorage.setItem('moda2026-token', data.token);
        currentUser = data.user;
        showAuthState();
        if (authMessage) authMessage.textContent = `Bem-vindo, ${data.user.name}!`;
      } catch (error) {
        if (authMessage) authMessage.textContent = error.message;
      }
    });
  }

  if (registerForm) {
    registerForm.addEventListener('submit', async event => {
      event.preventDefault();
      try {
        const response = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: document.getElementById('registerName').value,
            email: document.getElementById('registerEmail').value,
            password: document.getElementById('registerPassword').value
          })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Erro ao cadastrar');
        localStorage.setItem('moda2026-token', data.token);
        currentUser = data.user;
        showAuthState();
        if (authMessage) authMessage.textContent = `Conta criada para ${data.user.name}.`;
      } catch (error) {
        if (authMessage) authMessage.textContent = error.message;
      }
    });
  }

  function showAuthState() {
    if (!userBadge) return;
    if (currentUser) {
      userBadge.innerHTML = `<strong>${currentUser.name}</strong> • ${currentUser.email}`;
    } else {
      userBadge.textContent = 'Ainda não entrou';
    }
  }

  const token = localStorage.getItem('moda2026-token');
  if (token) {
    fetch('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } })
      .then(response => response.json())
      .then(data => {
        if (data.success) {
          currentUser = data.user;
          showAuthState();
          if (authMessage) authMessage.textContent = `Conectado como ${data.user.name}.`;
        }
      })
      .catch(() => {});
  } else {
    showAuthState();
  }
}

function setupCarousel() {
  const slides = document.querySelectorAll('.slide');
  if (!slides.length) return;
  let current = 0;
  setInterval(() => {
    slides[current].classList.remove('active');
    current = (current + 1) % slides.length;
    slides[current].classList.add('active');
  }, 4000);
}

function setupCheckoutPage() {
  const paymentOptions = document.querySelectorAll('.payment-option');
  const paymentInfo = document.getElementById('payment-info');
  const form = document.getElementById('checkout-form');
  const message = document.getElementById('checkout-message');

  if (!paymentOptions.length || !form) return;

  const paymentDetails = {
    pix: { title: 'Pagamento via PIX', text: 'Escaneie o QR Code ou copie o código para concluir em segundos.' },
    debito: { title: 'Pagamento em débito', text: 'Use seu cartão de débito com segurança e aprovação instantânea.' },
    credito: { title: 'Pagamento em crédito', text: 'Parcele em até 12x sem juros, com segurança.' }
  };

  paymentOptions.forEach(button => {
    button.addEventListener('click', () => {
      selectedMethod = button.dataset.method;
      paymentOptions.forEach(btn => btn.classList.toggle('active', btn === button));
      const detail = paymentDetails[selectedMethod];
      paymentInfo.innerHTML = `<h3>${detail.title}</h3><p>${detail.text}</p>`;
    });
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const summary = getCartSummary();
    const couponCode = document.getElementById('couponCode').value.trim().toUpperCase();
    let finalTotal = summary.total;
    if (couponCode === 'MODA2026') {
      finalTotal = Math.max(0, finalTotal - 25);
    }

    const payload = {
      customerName: document.getElementById('customerName').value,
      customerEmail: document.getElementById('customerEmail').value,
      customerAddress: document.getElementById('customerAddress').value,
      couponCode,
      paymentMethod: selectedMethod,
      total: finalTotal
    };

    const response = await fetch('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const result = await response.json();
    message.textContent = result.message;
    if (result.success) {
      localStorage.removeItem('moda2026-cart');
      cart = [];
      renderCart();
    }
  });
}

async function init() {
  setupCarousel();
  setupCatalogFilters();
  setupAuthForms();
  try {
    const response = await fetch('/api/products');
    const products = await response.json();
    renderProducts(products);
  } catch (error) {
    console.error(error);
  }
  renderCart();
  setupCheckoutPage();
}

init();
