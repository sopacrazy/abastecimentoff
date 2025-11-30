require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mysql = require('mysql2');
const sql = require('mssql');

const abastecimentoController = require('./controllers/abastecimentoController');

const app = express();
const PORT = process.env.PORT || 3001;

// Middlewares
app.use(cors());
app.use(express.json());

// 1. Configuração MySQL (Db Ocorrências)
const dbOcorrencias = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// 2. Configuração SQL Server (Protheus)
const mssqlConfig = {
  user: process.env.MSSQL_USER,
  password: process.env.MSSQL_PASS,
  server: process.env.MSSQL_SERVER,
  database: process.env.MSSQL_DB,
  options: {
    encrypt: false, // Depende da config da rede
    trustServerCertificate: true
  }
};

// Conectar ao SQL Server e iniciar App
async function startServer() {
  let mssqlPool = null;
  
  try {
    mssqlPool = await sql.connect(mssqlConfig);
    console.log("✅ Conectado ao SQL Server (Protheus)");
  } catch (err) {
    console.error("⚠️ Aviso: Não foi possível conectar ao SQL Server. O sistema rodará parcialmente.", err.message);
  }

  // Disponibilizar pools globalmente ou passar via injeção
  app.locals.mssqlPool = mssqlPool;

  // Inicializar Controller com as conexões
  const controller = abastecimentoController(dbOcorrencias, mssqlPool);

  // Rotas
  app.get('/api/estoque', controller.getEstoqueAtual);
  app.post('/api/estoque/padrao', controller.updateEstoquePadrao);

  app.listen(PORT, () => {
    console.log(`🚀 Servidor rodando na porta ${PORT}`);
  });
}

startServer();