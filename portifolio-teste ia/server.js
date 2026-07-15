const http = require('http');
const fs = require('fs');
const path = require('path');

const port = process.env.PORT || 3000;
const publicDir = path.join(__dirname, 'public');

const users = [
  { id: 1, name: 'Administrador', email: 'admin@moda2026.com', password: 'admin123', role: 'admin' },
  { id: 2, name: 'Cliente', email: 'cliente@moda2026.com', password: 'cliente123', role: 'customer' }
];
let nextUserId = 3;

const products = [
  {
    id: 1,
    name: 'Blazer Milano Tailored',
    category: 'Roupas',
    price: 689,
    discount: 18,
    description: 'Tecido estruturado com caimento impecável para eventos e ambientes corporativos.',
    badge: 'Lançamento',
    stock: 9,
    image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=80'
  },
  {
    id: 2,
    name: 'Eau de Luxe Noir',
    category: 'Perfumes',
    price: 429,
    discount: 12,
    description: 'Fragrância ambarada e sofisticada, ideal para noites especiais e presença marcante.',
    badge: 'Best Seller',
    stock: 14,
    image: 'https://images.unsplash.com/photo-1592945403244-b1749c868e9e?auto=format&fit=crop&w=900&q=80'
  },
  {
    id: 3,
    name: 'Bolsa Atelier Signature',
    category: 'Acessórios',
    price: 359,
    discount: 10,
    description: 'Modelo premium em couro com acabamento refinado e compartimentos inteligentes.',
    badge: 'Mais procurado',
    stock: 11,
    image: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&q=80'
  },
  {
    id: 4,
    name: 'Combo Executive Prestige',
    category: 'Combos',
    price: 1199,
    discount: 22,
    description: 'Blazer, perfume e bolsa em uma seleção completa para um visual impecável.',
    badge: 'Combo VIP',
    stock: 5,
    image: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=900&q=80'
  },
  {
    id: 5,
    name: 'Tênis Urban Elite',
    category: 'Roupas',
    price: 549,
    discount: 16,
    description: 'Conforto premium e design urbano para quem busca presença e versatilidade.',
    badge: 'Trending',
    stock: 8,
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80'
  },
  {
    id: 6,
    name: 'Relógio Monaco Chrono',
    category: 'Acessórios',
    price: 899,
    discount: 15,
    description: 'Design clássico com acabamento metálico e presença marcante no pulso.',
    badge: 'Luxo',
    stock: 6,
    image: 'https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&w=900&q=80'
  },
  {
    id: 7,
    name: 'Parfum Velvet Bloom',
    category: 'Perfumes',
    price: 479,
    discount: 14,
    description: 'Uma composição floral sofisticada para o dia e a noite com delicadeza premium.',
    badge: 'Nova fragrância',
    stock: 10,
    image: 'https://images.unsplash.com/photo-1617038260897-41a1f14a8ca0?auto=format&fit=crop&w=900&q=80'
  },
  {
    id: 8,
    name: 'Camisa Signature Noir',
    category: 'Roupas',
    price: 319,
    discount: 11,
    description: 'Modelo sofisticado com corte refinado, ideal para ocasiões especiais.',
    badge: 'Coleção',
    stock: 13,
    image: 'https://images.unsplash.com/photo-1487412912498-0447578fcca8?auto=format&fit=crop&w=900&q=80'
  }
];

const orders = [];

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function serveFile(res, filePath, contentType) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Arquivo não encontrado');
      return;
    }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(body || '{}'));
      } catch {
        reject(new Error('Dados inválidos'));
      }
    });
    req.on('error', reject);
  });
}

function getAuthUser(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7);
  return users.find(user => user.email === token) || null;
}

function requireAdmin(req, res) {
  const user = getAuthUser(req);
  if (!user || user.role !== 'admin') {
    sendJson(res, 403, { success: false, message: 'Acesso negado' });
    return null;
  }
  return user;
}

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml'
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = url.pathname;

  if (pathname === '/api/products') {
    const search = (url.searchParams.get('search') || '').toLowerCase();
    const category = (url.searchParams.get('category') || 'all').toLowerCase();
    let filteredProducts = products;

    if (category && category !== 'all') {
      filteredProducts = filteredProducts.filter(product => product.category.toLowerCase() === category);
    }

    if (search) {
      filteredProducts = filteredProducts.filter(product =>
        product.name.toLowerCase().includes(search) ||
        product.category.toLowerCase().includes(search) ||
        product.description.toLowerCase().includes(search)
      );
    }

    sendJson(res, 200, filteredProducts);
    return;
  }

  if (pathname === '/api/auth/login' && req.method === 'POST') {
    try {
      const { email, password } = await readJsonBody(req);
      const user = users.find(item => item.email === email && item.password === password);
      if (!user) {
        sendJson(res, 401, { success: false, message: 'Credenciais inválidas' });
        return;
      }
      sendJson(res, 200, {
        success: true,
        token: user.email,
        user: { id: user.id, name: user.name, email: user.email, role: user.role }
      });
    } catch {
      sendJson(res, 400, { success: false, message: 'Erro ao processar login' });
    }
    return;
  }

  if (pathname === '/api/auth/register' && req.method === 'POST') {
    try {
      const { name, email, password } = await readJsonBody(req);
      if (!name || !email || !password) {
        sendJson(res, 400, { success: false, message: 'Nome, e-mail e senha são obrigatórios' });
        return;
      }
      if (users.some(item => item.email === email)) {
        sendJson(res, 409, { success: false, message: 'Este e-mail já está cadastrado' });
        return;
      }
      const user = { id: nextUserId++, name, email, password, role: 'customer' };
      users.push(user);
      sendJson(res, 201, {
        success: true,
        token: user.email,
        user: { id: user.id, name: user.name, email: user.email, role: user.role }
      });
    } catch {
      sendJson(res, 400, { success: false, message: 'Erro ao cadastrar cliente' });
    }
    return;
  }

  if (pathname === '/api/auth/me' && req.method === 'GET') {
    const user = getAuthUser(req);
    if (!user) {
      sendJson(res, 401, { success: false, message: 'Não autenticado' });
      return;
    }
    sendJson(res, 200, { success: true, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
    return;
  }

  if (pathname === '/api/checkout' && req.method === 'POST') {
    try {
      const data = await readJsonBody(req);
      const order = {
        id: `ORD-${Date.now()}`,
        customerName: data.customerName || 'Cliente',
        customerEmail: data.customerEmail || 'cliente@moda2026.com',
        paymentMethod: data.paymentMethod || 'pix',
        total: Number(data.total || 0),
        createdAt: new Date().toISOString()
      };
      orders.push(order);
      sendJson(res, 200, {
        success: true,
        message: `Pedido confirmado para ${order.customerName} via ${order.paymentMethod.toUpperCase()}.`,
        orderId: order.id,
        total: order.total
      });
    } catch {
      sendJson(res, 400, { success: false, message: 'Dados inválidos.' });
    }
    return;
  }

  if (pathname === '/api/admin/products' && req.method === 'GET') {
    const user = requireAdmin(req, res);
    if (!user) return;
    sendJson(res, 200, products);
    return;
  }

  if (pathname === '/api/admin/products' && req.method === 'POST') {
    const user = requireAdmin(req, res);
    if (!user) return;
    try {
      const data = await readJsonBody(req);
      const product = {
        id: Date.now(),
        name: data.name || 'Novo produto',
        category: data.category || 'Roupas',
        price: Number(data.price || 0),
        discount: Number(data.discount || 0),
        description: data.description || 'Produto adicionado pelo admin.',
        badge: data.badge || 'Novo',
        stock: Number(data.stock || 10)
      };
      products.push(product);
      sendJson(res, 200, { success: true, product });
    } catch {
      sendJson(res, 400, { success: false, message: 'Erro ao criar produto' });
    }
    return;
  }

  if (pathname.startsWith('/api/admin/products/') && req.method === 'DELETE') {
    const user = requireAdmin(req, res);
    if (!user) return;
    const id = Number(pathname.split('/').pop());
    const index = products.findIndex(item => item.id === id);
    if (index === -1) {
      sendJson(res, 404, { success: false, message: 'Produto não encontrado' });
      return;
    }
    products.splice(index, 1);
    sendJson(res, 200, { success: true, message: 'Produto removido' });
    return;
  }

  if (pathname.startsWith('/api/admin/products/') && req.method === 'PUT') {
    const user = requireAdmin(req, res);
    if (!user) return;
    try {
      const id = Number(pathname.split('/').pop());
      const data = await readJsonBody(req);
      const index = products.findIndex(item => item.id === id);
      if (index === -1) {
        sendJson(res, 404, { success: false, message: 'Produto não encontrado' });
        return;
      }
      products[index] = { ...products[index], ...data, id: products[index].id };
      sendJson(res, 200, { success: true, product: products[index] });
    } catch {
      sendJson(res, 400, { success: false, message: 'Erro ao editar produto' });
    }
    return;
  }

  if (pathname === '/api/admin/orders' && req.method === 'GET') {
    const user = requireAdmin(req, res);
    if (!user) return;
    sendJson(res, 200, orders);
    return;
  }

  if (pathname === '/api/health') {
    sendJson(res, 200, { status: 'ok' });
    return;
  }

  const requestedPath = pathname === '/' ? '/index.html' : pathname;
  const relativePath = requestedPath.replace(/^\/+/, '');
  const filePath = path.join(publicDir, relativePath);
  const resolvedPublicDir = path.resolve(publicDir);
  const resolvedFilePath = path.resolve(filePath);

  if (!resolvedFilePath.startsWith(resolvedPublicDir + path.sep) && resolvedFilePath !== resolvedPublicDir) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Acesso negado');
    return;
  }

  const ext = path.extname(filePath);
  serveFile(res, filePath, mimeTypes[ext] || 'application/octet-stream');
});

server.listen(port, () => {
  console.log(`Servidor rodando em http://localhost:${port}`);
});
