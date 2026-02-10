const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bcrypt = require('bcrypt'); 

const app = express();
const port = 8080;
const saltRounds = 10; 

// Configurações do Express
app.use(cors()); 
app.use(express.json()); 

// Configuração da conexão com o Banco de Dados MySQL
const conexao = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'usuarios' 
});

// Testa se a conexão com o banco funcionou
conexao.connect(function(erro) {
    if (erro) {
        console.error("Vixi, deu erro ao conectar no banco: " + erro);
        throw erro;
    }
    console.log("Conectado ao banco de dados MySQL com sucesso!");
});

// --- ROTAS DA API ---

// 1. Rota para Listar todos os usuários (GET)
app.get('/usuarios', (req, res) => {
    console.log("Recebi um pedido para listar os usuários");
    // Usamos as crases no created-at porque o hífen dá erro no SQL se estiver solto
    let sql = "SELECT id, nome, email, `created-at` FROM usuarios";
    
    conexao.query(sql, function(erro, retorno) {
        if (erro) {
            console.log("Erro na consulta de lista:");
            return res.status(500).json({ mensagem: "Erro ao buscar no banco" });
        }
        res.json(retorno);
    });
});

// 2. Rota para Cadastrar novo usuário (POST) com BCRYPT
app.post('/cadastrar', async (req, res) => {
    console.log("Tentando cadastrar um novo usuário...");
    let { nome, email, password } = req.body;

    try {
        // Criptografa a senha antes de salvar por segurança
        const hash = await bcrypt.hash(password, saltRounds);
        
        // Query usando o '?' para evitar SQL Injection (Segurança básica)
        let sql = "INSERT INTO usuarios (nome, email, password) VALUES (?, ?, ?)";
        
        conexao.query(sql, [nome, email, hash], function(erro, retorno) {
            if (erro) {
                console.log("Erro ao inserir usuário: " + erro);
                return res.status(500).json({ mensagem: "Erro ao salvar" });
            }
            res.status(201).json({ mensagem: "Usuário criado com sucesso!", id: retorno.insertId });
        });
    } catch (err) {
        res.status(500).send("Erro interno ao gerar senha");
    }
});

// 3. Rota para Editar usuário existente (PUT)
app.put('/editar', async (req, res) => {
    console.log("Iniciando a atualização de um usuário");
    let { id, nome, email, password } = req.body;

    // Se o usuário mandou uma senha, a gente criptografa ela também
    const hash = await bcrypt.hash(password, saltRounds);

    let sql = "UPDATE usuarios SET nome = ?, email = ?, password = ? WHERE id = ?";
    
    conexao.query(sql, [nome, email, hash, id], function(erro, retorno) {
        if (erro) {
            console.log("Erro ao atualizar o ID " + id);
            return res.status(500).json({ mensagem: "Erro na atualização" });
        }
        res.json({ mensagem: "Dados atualizados!" });
    });
});

// 4. Rota para Deletar usuário (DELETE)
app.delete('/remover/:id', (req, res) => {
    let idUsuario = req.params.id;
    console.log("Vou remover o usuário com ID: " + idUsuario);

    let sql = "DELETE FROM usuarios WHERE id = ?";
    
    conexao.query(sql, [idUsuario], function(erro, retorno) {
        if (erro) {
            return res.status(500).json({ mensagem: "Erro ao deletar" });
        }
        res.json({ mensagem: "Removido com sucesso" });
    });
});

// Inicia o servidor na porta 8080
app.listen(port, () => {
    console.log("-----------------------------------------");
    console.log(`Servidor rodando em http://localhost:${port}`);
    console.log("-----------------------------------------");
});