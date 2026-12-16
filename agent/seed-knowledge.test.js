const test = require('node:test');
const assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');
const { seed } = require('./seed-knowledge');

// Somente SQL local. O pgvector e o Gemini não são necessários nestes testes.
function fixture(t) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(`CREATE TABLE conhecimento_juridico (
    area TEXT, titulo TEXT UNIQUE, conteudo TEXT, tags TEXT, fonte TEXT, embedding TEXT
  )`);
  const pool = {
    query(sql, values) {
      const params = Object.fromEntries(values.map((value, i) => [
        `$${i + 1}`, Array.isArray(value) ? JSON.stringify(value) : value,
      ]));
      return { rowCount: db.prepare(sql).run(params).changes };
    },
  };
  const model = { embedContent: () => ({ embedding: { values: Array(768).fill(0.1) } }) };
  return { db, pool, model };
}

test('repetir o seed preserva títulos e conteúdo já editado', async (t) => {
  const { db, pool, model } = fixture(t);
  assert.equal(await seed(pool, model), 2);
  db.exec("UPDATE conhecimento_juridico SET conteudo = 'revisado'");
  assert.equal(await seed(pool, model), 0);
  const rows = db.prepare('SELECT * FROM conhecimento_juridico').all();
  assert.equal(rows.length, 2);
  for (const row of rows) {
    assert.equal(row.conteudo, 'revisado');
    assert.equal(JSON.parse(row.embedding).length, 768);
  }
});

test('erro na segunda inclusão desfaz o lote inteiro e chega ao chamador', async (t) => {
  const { db, pool, model } = fixture(t);
  db.exec(`CREATE TRIGGER impede_segundo BEFORE INSERT ON conhecimento_juridico
    WHEN EXISTS (SELECT 1 FROM conhecimento_juridico)
    BEGIN SELECT RAISE(ABORT, 'falha simulada'); END`);
  await assert.rejects(seed(pool, model), /falha simulada/);
  assert.equal(db.prepare('SELECT count(*) AS n FROM conhecimento_juridico').get().n, 0);
});

test('falhas do provedor e vetores inválidos interrompem o lote antes do SQL', async () => {
  const pool = { query() { assert.fail('não deveria executar SQL'); } };
  for (const values of [[], Array(768).fill(NaN)]) {
    const model = { embedContent: () => ({ embedding: { values } }) };
    await assert.rejects(seed(pool, model), /Vetor incompatível/);
  }
  const model = { embedContent() { throw new Error('offline'); } };
  await assert.rejects(seed(pool, model), /offline/);
});
