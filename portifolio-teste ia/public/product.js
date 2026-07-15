const detailContainer = document.getElementById('product-detail');
const params = new URLSearchParams(window.location.search);
const productId = Number(params.get('id'));

async function loadProduct() {
  const response = await fetch('/api/products');
  const products = await response.json();
  const product = products.find(item => item.id === productId);

  if (!product || !detailContainer) {
    detailContainer.innerHTML = '<p>Produto não encontrado.</p>';
    return;
  }

  detailContainer.innerHTML = `
    <div class="product-detail-card">
      <h1>${product.name}</h1>
      <p>${product.description}</p>
      <div class="price-tag">${new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(product.price)}</div>
      <p>Categoria: ${product.category}</p>
      <p>Estoque: ${product.stock}</p>
      <button class="btn btn-primary" onclick="window.location.href='/'">Voltar para a loja</button>
    </div>
  `;
}

loadProduct();
