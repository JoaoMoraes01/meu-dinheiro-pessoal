// Envia notificações de contas a pagar. Autenticação feita aqui: segredo do agendamento ou login do usuário.
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const cors = {
  "Access-Control-Allow-Origin": "https://joaomoraes01.github.io",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const money = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const day = (plus = 0) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date(Date.now() + plus * 864e5));

async function config() {
  const read = async () => {
    const { data, error } = await db.from("push_config").select("*").eq("id", 1).single();
    if (error) throw error;
    return data;
  };
  let c = await read();
  if (!c.public_key) {
    const k = webpush.generateVAPIDKeys();
    await db.from("push_config").update({ public_key: k.publicKey, private_key: k.privateKey }).eq("id", 1).is("public_key", null);
    c = await read();
  }
  return c;
}

async function summary(userId: string) {
  const { data: bills, error } = await db.from("contas").select("descricao,valor,vencimento,pago_id").eq("user_id", userId).is("excluido_em", null).lte("vencimento", day(3)).order("vencimento");
  if (error) throw error;
  const ids = bills.map((b) => b.pago_id).filter(Boolean);
  const paid = new Set<string>();
  if (ids.length) {
    const r = await db.from("lancamentos").select("id").eq("user_id", userId).is("excluido_em", null).in("id", ids);
    if (r.error) throw r.error;
    r.data.forEach((x) => paid.add(x.id));
  }
  const open = bills.filter((b) => !paid.has(b.pago_id));
  if (!open.length) return null;
  const today = day();
  const late = open.filter((b) => b.vencimento < today).length;
  const total = money(open.reduce((a, b) => a + Number(b.valor), 0));
  const first = open[0];
  const br = first.vencimento.split("-").reverse().slice(0, 2).join("/");
  return {
    title: late ? (late === 1 ? "1 conta atrasada" : `${late} contas atrasadas`) : (open.length === 1 ? "1 conta para pagar" : `${open.length} contas para pagar`),
    body: open.length === 1 ? `${first.descricao}: ${total}, vence em ${br}` : `Total de ${total}. A primeira é ${first.descricao}, de ${br}.`,
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return reply({ erro: "método" }, 405);
  try {
    const c = await config();
    const cron = req.headers.get("x-cron-secret") === c.cron_secret;
    let userId = "";
    if (!cron) {
      const token = (req.headers.get("authorization") || "").replace("Bearer ", "");
      const { data } = await db.auth.getUser(token);
      if (!data.user) return reply({ erro: "sem permissão" }, 401);
      userId = data.user.id;
    }
    webpush.setVapidDetails("https://joaomoraes01.github.io/meu-dinheiro-pessoal/", c.public_key, c.private_key);
    let q = db.from("assinaturas").select("*");
    q = cron ? q.or(`ultimo_aviso.is.null,ultimo_aviso.lt.${day()}`) : q.eq("user_id", userId);
    const { data: subs, error } = await q;
    if (error) throw error;
    let enviados = 0, falhas = 0;
    for (const s of subs) {
      const found = await summary(s.user_id);
      if (cron && !found) continue;
      const message = cron ? found : { title: "Aviso de teste", body: found ? `${found.title}. ${found.body}` : "As notificações estão funcionando." };
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(message), { TTL: 86400, urgency: "high" });
        enviados++;
        if (cron) await db.from("assinaturas").update({ ultimo_aviso: day() }).eq("endpoint", s.endpoint);
      } catch (e) {
        falhas++;
        const status = (e as { statusCode?: number }).statusCode;
        console.warn("falha no envio", status);
        if (status === 404 || status === 410) await db.from("assinaturas").delete().eq("endpoint", s.endpoint);
      }
    }
    return reply({ enviados, falhas });
  } catch (e) {
    console.error((e as Error).message);
    return reply({ erro: "falha interna" }, 500);
  }
});

