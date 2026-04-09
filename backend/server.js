const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const fs = require('fs');
const sqlite3 = require('sqlite3').verbose();

const app = express();
const PORT = process.env.PORT || 3000;
const SECRET_KEY = process.env.SECRET_KEY || 'barretao_master_key_2024';

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// Banco de dados
const dbDir = path.join(__dirname, 'data');
if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
}
const dbPath = path.join(dbDir, 'barretao.db');
console.log('📁 Banco de dados em:', dbPath);

const db = new sqlite3.Database(dbPath);

// Criar tabelas
db.serialize(() => {
    // Tabela de produtos
    db.run(`CREATE TABLE IF NOT EXISTS produtos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT NOT NULL,
        descricao TEXT,
        preco TEXT NOT NULL,
        imagem TEXT,
        categoria TEXT DEFAULT 'carnes',
        destaque INTEGER DEFAULT 0,
        promocao INTEGER DEFAULT 0,
        preco_promocional TEXT
    )`);

    // Tabela de avaliações
    db.run(`CREATE TABLE IF NOT EXISTS avaliacoes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT NOT NULL,
        rating INTEGER NOT NULL,
        texto TEXT NOT NULL,
        foto TEXT,
        curtidas INTEGER DEFAULT 0,
        data DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Tabela de pedidos
    db.run(`CREATE TABLE IF NOT EXISTS pedidos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        cliente_nome TEXT NOT NULL,
        cliente_telefone TEXT NOT NULL,
        cliente_endereco TEXT,
        itens TEXT NOT NULL,
        total TEXT NOT NULL,
        tipo TEXT DEFAULT 'delivery',
        status TEXT DEFAULT 'pendente',
        forma_pagamento TEXT,
        troco_para TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Tabela de reservas
    db.run(`CREATE TABLE IF NOT EXISTS reservas (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        cliente_nome TEXT NOT NULL,
        cliente_telefone TEXT NOT NULL,
        pessoas INTEGER NOT NULL,
        data TEXT NOT NULL,
        horario TEXT NOT NULL,
        observacoes TEXT,
        status TEXT DEFAULT 'pendente',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Tabela de clientes
    db.run(`CREATE TABLE IF NOT EXISTS clientes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT NOT NULL,
        telefone TEXT NOT NULL UNIQUE,
        email TEXT,
        pontos INTEGER DEFAULT 0,
        data_cadastro DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Tabela de admin
    db.run(`CREATE TABLE IF NOT EXISTS admin (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL
    )`);

    // Tabela de newsletter
    db.run(`CREATE TABLE IF NOT EXISTS newsletter (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT NOT NULL UNIQUE,
        data_cadastro DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Inserir produtos iniciais
    setTimeout(() => {
        db.get("SELECT COUNT(*) as count FROM produtos", (err, row) => {
            if (err) {
                console.error('Erro ao verificar produtos:', err);
                return;
            }
            if (row && row.count === 0) {
                const produtos = [
                    ['Carne de Sol na Brasa', 'Carne de sol assada na brasa, acompanha farofa, arroz e feijão', 'R$ 45,90', 'https://images.unsplash.com/photo-1603360946369-dc9bb6258143?w=300', 'carnes', 1, 0, null],
                    ['Self Service (por kilo)', 'Buffet livre com variedade de pratos regionais', 'R$ 49,90/kg', 'https://images.unsplash.com/photo-1544025162-d76694265947?w=300', 'buffet', 1, 0, null],
                    ['Caldinho de Feijão', 'Caldinho cremoso acompanha torresmo', 'R$ 12,90', 'https://images.unsplash.com/photo-1606491956689-2ea866880c84?w=300', 'entradas', 1, 0, null],
                    ['Churrasco Misto', 'Picanha, alcatra, linguiça e frango', 'R$ 79,90', 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=300', 'carnes', 1, 1, 'R$ 69,90'],
                    ['Baião de Dois', 'Arroz com feijão verde, carne de sol e queijo coalho', 'R$ 32,90', 'https://images.unsplash.com/photo-1603360946369-dc9bb6258143?w=300', 'pratos', 1, 0, null],
                    ['Mojito', 'Drink refrescante de limão, hortelã e rum', 'R$ 18,90', 'https://images.unsplash.com/photo-1551538827-9c037cb4f32a?w=300', 'bebidas', 0, 0, null],
                    ['Macaxeira com Carne de Sol', 'Macaxeira cozida com carne de sol desfiada', 'R$ 28,90', 'https://images.unsplash.com/photo-1603360946369-dc9bb6258143?w=300', 'pratos', 0, 0, null],
                    ['Paçoca de Carne de Sol', 'Prato típico paraibano com farofa e carne de sol', 'R$ 24,90', 'https://images.unsplash.com/photo-1603360946369-dc9bb6258143?w=300', 'pratos', 0, 0, null]
                ];
                const stmt = db.prepare("INSERT INTO produtos (nome, descricao, preco, imagem, categoria, destaque, promocao, preco_promocional) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
                produtos.forEach(p => stmt.run(p));
                stmt.finalize();
                console.log('✅ Produtos inseridos');
            }
        });
    }, 100);

    // Inserir avaliações iniciais
    setTimeout(() => {
        db.get("SELECT COUNT(*) as count FROM avaliacoes", (err, row) => {
            if (err) {
                console.error('Erro ao verificar avaliacoes:', err);
                return;
            }
            if (row && row.count === 0) {
                const avaliacoes = [
                    ['Joao Xavier', 5, 'Não julgue o livro pela capa! Ambiente rústico e muito bonito. Comida regional muito saborosa com churrasco. A carne de sol na brasa estava uma delícia!', null, 12],
                    ['Rosely Nascimento', 5, 'Maravilhoso! Comida muito gostosa, com várias opções, quentinha. O preço é muito acessível, foi R$ 25 reais. Eu e minha família amou!', null, 8],
                    ['Angra Claudia', 5, 'A minha experiência foi incrível! Local com decoração rústica, muito aconchegante. Maravilhoso para refeições em família.', null, 5],
                    ['Cliente Google', 4, 'Comida boa a preço justo, combinados com uma bela paisagem da região.', null, 3]
                ];
                const stmt = db.prepare("INSERT INTO avaliacoes (nome, rating, texto, foto, curtidas) VALUES (?, ?, ?, ?, ?)");
                avaliacoes.forEach(a => stmt.run(a));
                stmt.finalize();
                console.log('✅ Avaliações inseridas');
            }
        });
    }, 150);

    // Criar admin
    setTimeout(() => {
        db.get("SELECT COUNT(*) as count FROM admin WHERE username = 'admin'", (err, row) => {
            if (err) {
                console.error('Erro ao verificar admin:', err);
                return;
            }
            if (row && row.count === 0) {
                const hashedPassword = bcrypt.hashSync('admin123', 10);
                db.run("INSERT INTO admin (username, password) VALUES (?, ?)", ['admin', hashedPassword], (err) => {
                    if (err) console.error('Erro criar admin:', err);
                    else console.log('✅ Usuário admin: admin / admin123');
                });
            }
        });
    }, 200);
});

// ============= ROTAS PÚBLICAS =============

app.get('/api/menu', (req, res) => {
    db.all("SELECT * FROM produtos ORDER BY destaque DESC, promocao DESC, id DESC", (err, rows) => {
        if (err) {
            console.error('Erro /api/menu:', err);
            return res.status(500).json({ error: err.message });
        }
        res.json(rows || []);
    });
});

app.get('/api/reviews', (req, res) => {
    db.all("SELECT * FROM avaliacoes ORDER BY curtidas DESC, data DESC", (err, rows) => {
        if (err) {
            console.error('Erro /api/reviews:', err);
            return res.status(500).json({ error: err.message });
        }
        res.json(rows || []);
    });
});

app.post('/api/reviews', (req, res) => {
    const { nome, rating, texto, foto } = req.body;
    if (!nome || !rating || !texto) {
        return res.status(400).json({ error: 'Todos os campos são obrigatórios' });
    }
    db.run("INSERT INTO avaliacoes (nome, rating, texto, foto) VALUES (?, ?, ?, ?)",
        [nome, rating, texto, foto || null],
        function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ id: this.lastID, message: 'Avaliação enviada!' });
        }
    );
});

app.post('/api/reviews/:id/curtir', (req, res) => {
    db.run("UPDATE avaliacoes SET curtidas = curtidas + 1 WHERE id = ?", [req.params.id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Curtida registrada!' });
    });
});

app.post('/api/pedidos', (req, res) => {
    const { cliente_nome, cliente_telefone, cliente_endereco, itens, total, tipo, forma_pagamento, troco_para } = req.body;
    if (!cliente_nome || !cliente_telefone || !itens || !total) {
        return res.status(400).json({ error: 'Todos os campos são obrigatórios' });
    }
    db.run(`INSERT INTO pedidos 
        (cliente_nome, cliente_telefone, cliente_endereco, itens, total, tipo, forma_pagamento, troco_para) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [cliente_nome, cliente_telefone, cliente_endereco || null, JSON.stringify(itens), total, tipo || 'delivery', forma_pagamento || null, troco_para || null],
        function(err) {
            if (err) return res.status(500).json({ error: err.message });
            
            const pontos = Math.floor(parseFloat(total.replace('R$ ', '').replace(',', '.')) / 10);
            db.get("SELECT * FROM clientes WHERE telefone = ?", [cliente_telefone], (err, cliente) => {
                if (cliente) {
                    db.run("UPDATE clientes SET pontos = pontos + ? WHERE id = ?", [pontos, cliente.id]);
                } else {
                    db.run("INSERT INTO clientes (nome, telefone, pontos) VALUES (?, ?, ?)", [cliente_nome, cliente_telefone, pontos]);
                }
            });
            
            res.json({ id: this.lastID, message: 'Pedido enviado!' });
        }
    );
});

app.post('/api/reservas', (req, res) => {
    const { cliente_nome, cliente_telefone, pessoas, data, horario, observacoes } = req.body;
    if (!cliente_nome || !cliente_telefone || !pessoas || !data || !horario) {
        return res.status(400).json({ error: 'Todos os campos são obrigatórios' });
    }
    db.run("INSERT INTO reservas (cliente_nome, cliente_telefone, pessoas, data, horario, observacoes) VALUES (?, ?, ?, ?, ?, ?)",
        [cliente_nome, cliente_telefone, pessoas, data, horario, observacoes || null],
        function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ id: this.lastID, message: 'Reserva solicitada!' });
        }
    );
});

app.post('/api/newsletter', (req, res) => {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email é obrigatório' });
    db.run("INSERT OR IGNORE INTO newsletter (email) VALUES (?)", [email], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Inscrito com sucesso!' });
    });
});

app.get('/api/cliente/:telefone', (req, res) => {
    db.get("SELECT * FROM clientes WHERE telefone = ?", [req.params.telefone], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(row || { pontos: 0 });
    });
});

// ============= ROTAS ADMIN =============

app.post('/api/admin/login', (req, res) => {
    const { username, password } = req.body;
    db.get("SELECT * FROM admin WHERE username = ?", [username], (err, user) => {
        if (err || !user) return res.status(401).json({ error: 'Usuário ou senha inválidos' });
        if (bcrypt.compareSync(password, user.password)) {
            const token = jwt.sign({ id: user.id, username: user.username }, SECRET_KEY, { expiresIn: '24h' });
            res.json({ token });
        } else {
            res.status(401).json({ error: 'Usuário ou senha inválidos' });
        }
    });
});

function verifyToken(req, res, next) {
    const token = req.headers['authorization'];
    if (!token) return res.status(403).json({ error: 'Token não fornecido' });
    jwt.verify(token.split(' ')[1], SECRET_KEY, (err, decoded) => {
        if (err) return res.status(403).json({ error: 'Token inválido' });
        req.user = decoded;
        next();
    });
}

app.get('/api/admin/produtos', verifyToken, (req, res) => {
    db.all("SELECT * FROM produtos ORDER BY id DESC", (err, rows) => {
        res.json(rows || []);
    });
});

app.post('/api/admin/produtos', verifyToken, (req, res) => {
    const { nome, descricao, preco, imagem, categoria, destaque, promocao, preco_promocional } = req.body;
    db.run(`INSERT INTO produtos 
        (nome, descricao, preco, imagem, categoria, destaque, promocao, preco_promocional) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [nome, descricao, preco, imagem, categoria || 'carnes', destaque || 0, promocao || 0, preco_promocional || null],
        function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ id: this.lastID });
        }
    );
});

app.put('/api/admin/produtos/:id', verifyToken, (req, res) => {
    const { nome, descricao, preco, imagem, categoria, destaque, promocao, preco_promocional } = req.body;
    db.run(`UPDATE produtos SET 
        nome=?, descricao=?, preco=?, imagem=?, categoria=?, destaque=?, promocao=?, preco_promocional=? 
        WHERE id=?`,
        [nome, descricao, preco, imagem, categoria, destaque || 0, promocao || 0, preco_promocional || null, req.params.id],
        (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ message: 'Produto atualizado' });
        }
    );
});

app.delete('/api/admin/produtos/:id', verifyToken, (req, res) => {
    db.run("DELETE FROM produtos WHERE id=?", [req.params.id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Produto removido' });
    });
});

app.get('/api/admin/pedidos', verifyToken, (req, res) => {
    db.all("SELECT * FROM pedidos ORDER BY created_at DESC", (err, rows) => {
        res.json(rows || []);
    });
});

app.get('/api/admin/reservas', verifyToken, (req, res) => {
    db.all("SELECT * FROM reservas ORDER BY created_at DESC", (err, rows) => {
        res.json(rows || []);
    });
});

app.get('/api/admin/clientes', verifyToken, (req, res) => {
    db.all("SELECT * FROM clientes ORDER BY pontos DESC", (err, rows) => {
        res.json(rows || []);
    });
});

app.get('/api/admin/newsletter', verifyToken, (req, res) => {
    db.all("SELECT * FROM newsletter ORDER BY data_cadastro DESC", (err, rows) => {
        res.json(rows || []);
    });
});

app.put('/api/admin/pedidos/:id/status', verifyToken, (req, res) => {
    db.run("UPDATE pedidos SET status=? WHERE id=?", [req.body.status, req.params.id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Status atualizado' });
    });
});

app.put('/api/admin/reservas/:id/status', verifyToken, (req, res) => {
    db.run("UPDATE reservas SET status=? WHERE id=?", [req.body.status, req.params.id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Status atualizado' });
    });
});

app.get('/api/admin/stats', verifyToken, (req, res) => {
    const stats = {};
    
    db.get("SELECT COUNT(*) as total FROM produtos", (err, row1) => {
        stats.totalProdutos = row1?.total || 0;
        
        db.get("SELECT COUNT(*) as total FROM pedidos WHERE status='pendente'", (err, row2) => {
            stats.pedidosPendentes = row2?.total || 0;
            
            db.get("SELECT COUNT(*) as total FROM reservas WHERE status='pendente'", (err, row3) => {
                stats.reservasPendentes = row3?.total || 0;
                
                db.get("SELECT AVG(rating) as media FROM avaliacoes", (err, row4) => {
                    stats.mediaAvaliacoes = row4?.media ? row4.media.toFixed(1) : 0;
                    
                    db.get("SELECT COUNT(*) as total FROM clientes", (err, row5) => {
                        stats.totalClientes = row5?.total || 0;
                        res.json(stats);
                    });
                });
            });
        });
    });
});

app.listen(PORT, () => {
    console.log(`🥩 O Barretão Restaurante rodando na porta ${PORT}`);
});