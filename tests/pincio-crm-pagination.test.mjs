import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

const ctx = vm.createContext({});
vm.runInContext(await readFile(new URL("../apps-script/pincio-crm/Code.gs", import.meta.url), "utf8"), ctx);
const actor = "admin@example.invalid", now = "2026-11-28T12:00:00.000Z";
const dashboard = (s, data = {}) => ctx.apply_(s, "dashboard", data, actor, "read", now);
const ids = rows => Array.from(rows, row => row.id);
const count = 557, planned = 527;

function fixture() {
  const s = {
    USUARIOS: [{ email: actor, perfil: "admin", ativo: "sim" }], CONFIG: [],
    FLUXOS: [{ servico: "AIRE" }, { servico: "Cidadania" }],
    LEADS: [], CLIENTES: [], VENDAS: [], PROCESSOS: [], TAREFAS: [],
    ATENDIMENTOS: [], HISTORICO_SERVICOS: [], PARCELAS: [], RECEBIMENTOS: [],
  };
  for (let i = 1; i <= count; i++) {
    const lead_id = "l" + i, cliente_id = "c" + i, venda_id = "s" + i, processo_id = "p" + i;
    const nome = i === 1 ? "Áurea Fictícia" : "Teste " + i;
    const whatsapp = String(11900000000 + i);
    const origem = i % 2 ? "site" : "manual", servico = i % 3 ? "AIRE" : "Cidadania";
    const data = new Date(Date.parse(now) - (count - i + 1) * 60000).toISOString();
    s.LEADS.push({ id: lead_id, nome, whatsapp, origem, servico, status: "contratado", criado_em: data });
    s.CLIENTES.push({ id: cliente_id, lead_id, nome, whatsapp, criado_em: data });
    s.VENDAS.push({ id: venda_id, lead_id, cliente_id, servico, valor_centavos: 1000, data, status: "registrada" });
    s.PROCESSOS.push({ id: processo_id, cliente_id, venda_id, servico, etapa: "Triagem", inicio: data, status: "ativo" });
    s.TAREFAS.push({ id: "t" + i, lead_id, processo_id, status: "pendente", vencimento: data });
    s.ATENDIMENTOS.push({ id: "a" + i, lead_id, data });
    s.HISTORICO_SERVICOS.push({ id: "h" + i, processo_id, data });
    if (i <= planned) {
      s.PARCELAS.push({ id: "i" + i, venda_id, ordem: 1, valor_centavos: 1000, vencimento: "2026-11-27" });
    }
  }
  // The task queue must respect deadlines independently of insertion order.
  s.TAREFAS.reverse();
  s.TAREFAS.push({ id: "closed", status: "concluida", vencimento: now });
  s.RECEBIMENTOS.push({ id: "receipt", parcela_id: "i1", data: "2026-11-27", valor_centavos: 400 });
  return s;
}

test("every page is reachable exactly once in sheet order, with pending tasks by due date", () => {
  const s = fixture();
  const expected = {
    leads: ids(s.LEADS).reverse(), clients: ids(s.CLIENTES).reverse(),
    tasks: ids(s.TAREFAS.filter(t => t.status === "pendente")).reverse(),
    processes: ids(s.PROCESSOS).reverse(), sales: ids(s.VENDAS).reverse(),
    plans: ids(s.VENDAS.slice(planned)).reverse(), installments: ids(s.PARCELAS).reverse(),
  };
  const keys = Object.keys(expected);
  for (let page = 1; page <= Math.ceil(count / 25); page++) {
    const pages = Object.fromEntries(keys.map(key => [key, page]));
    const d = dashboard(s, { pages });
    for (const key of keys) {
      const total = expected[key].length, last = Math.ceil(total / 25), current = Math.min(page, last);
      const start = (current - 1) * 25;
      assert.deepEqual({ ...d.pagination[key] }, { page: current, pages: last, total, size: 25 }, key);
      assert.deepEqual(ids(d[key] ?? d.finance[key]), expected[key].slice(start, start + 25), key);
    }
  }
  assert.deepEqual(ids(s.LEADS), expected.leads.reverse(), "reading pages must not reorder the sheet");
});

test("the last page moves back when a pending task leaves the queue", () => {
  const s = fixture();
  s.TAREFAS = s.TAREFAS.slice(0, 26);
  const data = { pages: { tasks: 2 } };
  assert.deepEqual(ids(dashboard(s, data).tasks), ["t557"]);
  s.TAREFAS[1].status = "concluida";
  const d = dashboard(s, data);
  assert.deepEqual({ ...d.pagination.tasks }, { page: 1, pages: 1, total: 25, size: 25 });
  assert.equal(d.tasks.at(-1).id, "t557");
  assert.equal(d.metrics.overdue, 25);
});

test("pages are independent and old rows retain their contacts, history and financial links", () => {
  const d = dashboard(fixture(), { pages: { leads: 23, processes: 22, installments: 22 } });
  assert.deepEqual(ids(d.leads), ["l7", "l6", "l5", "l4", "l3", "l2", "l1"]);
  assert.deepEqual(ids(d.contacts).sort(), ids(d.leads).map(id => id.replace("l", "a")).sort());
  assert.deepEqual(ids(d.history).sort(), ids(d.processes).map(id => id.replace("p", "h")).sort());
  assert.equal(d.sales[0].id, "s557");
  assert.equal(d.clients[0].id, "c557");
  const oldest = d.finance.installments.at(-1);
  assert.equal(oldest.id, "i1");
  assert.equal(oldest.servico, "AIRE");
  assert.equal(oldest.paid, 400);
  assert.equal(oldest.balance, 600);
});

test("global search resolves old relationships and keeps reports independent of the result set", () => {
  const s = fixture();
  for (const search of ["aurea ficticia", "(11) 90000-0001"]) {
    const d = dashboard(s, { search });
    for (const [key, id] of Object.entries({ leads: "l1", tasks: "t1", clients: "c1", sales: "s1", processes: "p1" })) {
      assert.deepEqual(ids(d[key]), [id], key);
      assert.equal(d.pagination[key].total, 1);
    }
    assert.deepEqual(ids(d.finance.installments), ["i1"]);
    assert.deepEqual(ids(d.finance.plans), []);
    assert.equal(d.metrics.leads, count);
    assert.equal(d.metrics.converted, count);
    assert.equal(d.metrics.overdue, count);
    assert.equal(d.metrics.processes, count);
    assert.equal(d.metrics.salesCents, count * 1000);
    assert.equal(d.finance.monthPaid, 400);
    assert.equal(d.finance.pending, planned * 1000 - 400);
    assert.equal(d.finance.overdue, planned * 1000 - 400);
  }
});

test("a returning client's second protocol locates the correct sale, task, process and installment", () => {
  const s = fixture();
  const protocol = "second-protocol";
  s.LEADS.push({ ...s.LEADS[0], id: protocol });
  s.VENDAS.push({ ...s.VENDAS[0], id: "returnSale", lead_id: protocol });
  s.PROCESSOS.push({ ...s.PROCESSOS[0], id: "returnProcess", venda_id: "returnSale" });
  s.TAREFAS.push({ ...s.TAREFAS[0], id: "returnTask", lead_id: "", processo_id: "returnProcess" });
  s.PARCELAS.push({ ...s.PARCELAS[0], id: "returnInstallment", venda_id: "returnSale" });
  const d = dashboard(s, { search: protocol });
  assert.deepEqual(ids(d.sales), ["returnSale"]);
  assert.deepEqual(ids(d.processes), ["returnProcess"]);
  assert.deepEqual(ids(d.tasks), ["returnTask"]);
  assert.deepEqual(ids(d.finance.installments), ["returnInstallment"]);
});

test("lead filters are applied before pagination and do not hide other lists", () => {
  const s = fixture();
  const expected = ids(s.LEADS.filter(l => l.origem === "site" && l.servico === "AIRE")).reverse();
  const d = dashboard(s, { origin: "site", service: "AIRE", pages: { leads: 2 } });
  assert.equal(d.pagination.leads.total, expected.length);
  assert.deepEqual(ids(d.leads), expected.slice(25, 50));
  assert.equal(d.pagination.tasks.total, count);
  assert.equal(d.pagination.sales.total, count);
  assert.equal(d.pagination.clients.total, count);
  assert.equal(d.metrics.leads, count);
  const empty = dashboard(s, { search: "aurea", origin: "manual", pages: { leads: 23 } });
  assert.deepEqual({ ...empty.pagination.leads }, { page: 1, pages: 1, total: 0, size: 25 });
  assert.equal(empty.leads.length, 0);
  assert.equal(empty.contacts.length, 0);
  assert.deepEqual(ids(empty.sales), ["s1"]);
});

for (const [kind, table, fk, parent, field] of [
  ["contacts", "ATENDIMENTOS", "lead_id", "l557", "id"],
  ["history", "HISTORICO_SERVICOS", "processo_id", "p557", "id"],
  ["clientProcesses", "PROCESSOS", "cliente_id", "c557", "etapa"],
]) {
  test(kind + " preserves all 53 records for one parent across three pages", () => {
    const s = fixture();
    for (let i = 1; i <= 52; i++) {
      s[table].push({ ...s[table].at(-1), id: "extra" + i, etapa: "Etapa " + i, data: now });
    }
    const expected = s[table].filter(row => row[fk] === parent).reverse().map(row => row[field]);
    const d = dashboard(s);
    assert.equal(d.detailTotals[kind][parent], 53);
    assert.equal(d[kind].length, 25 + 24, "other parents retain their entries");
    const seen = Array.from(d[kind].filter(row => row[fk] === parent), row => row[field]);
    assert.deepEqual(seen, expected.slice(0, 25));
    for (const page of [2, 3]) {
      const result = ctx.apply_(s, "details", { kind, parent, page }, actor, "read", now);
      assert.deepEqual({ ...result.meta }, { page, pages: 3, total: 53, size: 25 });
      assert.equal(result.rows.length, page === 2 ? 25 : 3);
      assert.ok(result.rows.every(row => row[fk] === parent));
      seen.push(...result.rows.map(row => row[field]));
    }
    assert.deepEqual(seen, expected);
  });
}

test("detail reads require membership and a valid list, parent and page", () => {
  const s = fixture();
  const query = { kind: "contacts", parent: "l1", page: 1 };
  for (const user of ["public", "other@example.invalid"]) {
    assert.throws(() => ctx.apply_(s, "details", query, user, "read", now), err => err.status === 403);
  }
  for (const invalid of [{ kind: "other" }, { parent: "" }, { page: 0 }, { page: "1" }]) {
    assert.throws(() => ctx.apply_(s, "details", { ...query, ...invalid }, actor, "read", now), err => err.status === 422);
  }
});

test("invalid page numbers and unknown lists are rejected", () => {
  const s = fixture();
  for (const pages of [{ leads: -1 }, { tasks: 0 }, { sales: 2.5 }, { processes: "2" }, { unknown: 1 }]) {
    assert.throws(() => dashboard(s, { pages }), err => err.status === 422, JSON.stringify(pages));
  }
});
