/**
 * seed-knowledge.js
 * Insere a base jurídica no Postgres com embeddings Gemini
 */

// ─── BASE DE CONHECIMENTO ─────────────────────────────────────────────────────

const artigos = [
  {
    area: 'Dívidas',
    titulo: 'Prescrição de Dívidas no Brasil — Prazos por Tipo',
    fonte: 'Código Civil Art. 205 e 206; Lei 8.078/90 (CDC)',
    tags: ['prescricao', 'divida', 'prazo', 'codigo-civil', 'negativacao'],
    conteudo: `## Resumo\nPrescrição é a perda do direito do credor de cobrar judicialmente uma dívida após determinado prazo...`
  },
  {
    area: 'Dívidas',
    titulo: 'Direitos do Devedor — Proteção Contra Cobrança Abusiva',
    fonte: 'CDC Art. 42, Lei 8.078/90; Código Civil; STJ Tema 929',
    tags: ['devedor', 'cobranca-abusiva', 'assedio', 'negativacao-indevida', 'dano-moral', 'CDC'],
    conteudo: `## Resumo\nO devedor inadimplente possui direitos expressamente protegidos pelo Código de Defesa do Consumidor...`
  }
  // ... mais artigos podem ser adicionados aqui
];

async function seed(pool, model) {
  const rows = [];
  const values = [];
  for (const { area, titulo, conteudo, tags, fonte } of artigos) {
    const result = await model.embedContent(`${titulo}\n${conteudo}`);
    const vector = result?.embedding?.values;
    if (!Array.isArray(vector) || vector.length !== 768 || !vector.every(Number.isFinite)) {
      throw new Error('Vetor incompatível com conhecimento_juridico.embedding.');
    }
    const row = [area, titulo, conteudo, tags, fonte, JSON.stringify(vector)];
    const placeholders = row.map((_, index) => `$${values.length + index + 1}`);
    rows.push(`(${placeholders.join(', ')})`);
    values.push(...row);
  }

  // Uma instrução atômica após todas as chamadas externas. Preserve edições manuais.
  const result = await pool.query(`
    INSERT INTO conhecimento_juridico (area, titulo, conteudo, tags, fonte, embedding)
    VALUES ${rows.join(', ')}
    ON CONFLICT (titulo) DO NOTHING
  `, values);
  return result.rowCount;
}

async function main() {
  require('dotenv').config();
  const { Pool } = require('pg');
  const { GoogleGenerativeAI } = require('@google/generative-ai');
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({ model: 'text-embedding-004' });
  const pool = new Pool({
    host: process.env.PG_HOST,
    port: parseInt(process.env.PG_PORT || '5432', 10),
    user: process.env.PG_USER,
    password: process.env.PG_PASSWORD,
    database: process.env.PG_DB,
    ssl: process.env.PG_SSL === 'true' ? { rejectUnauthorized: false } : false,
  });
  try {
    const inserted = await seed(pool, model);
    console.log(`Seed concluído. Artigos inseridos: ${inserted}.`);
  } finally {
    await pool.end();
  }
}

if (require.main === module) {
  main().catch(() => {
    console.error('Falha no seed. Verifique as dependências, o modelo de 768 dimensões e o banco.');
    process.exitCode = 1;
  });
}

module.exports = { seed };
