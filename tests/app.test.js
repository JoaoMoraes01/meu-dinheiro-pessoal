// Testa o app em tamanhos de celular, tablet e computador, com um Supabase simulado.
// Uso: npm install && npx playwright install chromium && npm test
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..'),S=fs.mkdtempSync(path.join(require('os').tmpdir(),'telas-')),SEP='/',types={'.html':'text/html','.css':'text/css','.js':'application/javascript','.png':'image/png','.webmanifest':'application/manifest+json'};
const srv=http.createServer((q,r)=>{let f=q.url.split('?')[0];if(f.endsWith('/'))f+='index.html';try{const d=fs.readFileSync(ROOT+f);r.writeHead(200,{'content-type':types[path.extname(f)]});r.end(d)}catch{r.writeHead(404);r.end()}});
let db,password='segredo1';const reset=()=>{db={lancamentos:[],contas:[],metas:[],preferencias:[],assinaturas:[]}};reset();
const err=[],results=[];const ok=(name,cond,extra='')=>results.push((cond?'ok   ':'FAIL ')+name+(cond?'':' '+extra));
(async()=>{await new Promise(r=>srv.listen(8766,r));const b=await chromium.launch();
async function device(name,w,h){
  const c=await b.newContext({viewport:{width:w,height:h},acceptDownloads:true}),state={off:false};
  await c.addInitScript(()=>{
    let sub=null;const make=()=>({endpoint:'https://push.exemplo/x',toJSON:()=>({endpoint:'https://push.exemplo/x',keys:{p256dh:'p',auth:'a'}}),unsubscribe:async()=>{sub=null;sessionStorage.removeItem('s')}});
    if(window.PushManager){PushManager.prototype.subscribe=async o=>{window.keyLen=o.applicationServerKey.length;sessionStorage.setItem('s',1);return sub=make()};PushManager.prototype.getSubscription=async()=>sessionStorage.getItem('s')?(sub||=make()):null}
    window.Notification={permission:'granted',requestPermission:async()=>'granted'};
  });
  await c.route('https://fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));
  await c.route('https://qspusothaaedgarrcycu.supabase.co/**',async r=>{
    if(state.off)return r.abort('internetdisconnected');
    const q=r.request(),u=new URL(q.url()),H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};
    if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:H});
    const send=(s,j)=>r.fulfill({status:s,headers:H,contentType:'application/json',body:j===null?'':JSON.stringify(j)});
    if(u.pathname.endsWith('/logout'))return send(204,null);
    if(u.pathname.endsWith('/auth/v1/user')){password=q.postDataJSON().password;return send(200,{})}
    if(u.pathname.startsWith('/auth')){const body=q.postDataJSON();if(body.password&&body.password!==password)return send(400,{});return send(200,{access_token:'a',refresh_token:'r',expires_in:3600,user:{id:'u1',email:'joao@x.com'}})}
    if(u.pathname.startsWith('/functions'))return send(200,{enviados:db.assinaturas.length,falhas:0});
    const t=u.pathname.split('/').pop();
    if(q.method()==='PATCH'){const ids=decodeURIComponent(u.searchParams.get('id')).match(/"[^"]+"/g).map(x=>x.slice(1,-1));db[t].filter(x=>ids.includes(x.id)).forEach(x=>Object.assign(x,q.postDataJSON()));return send(204,null)}
    if(q.method()==='DELETE'){db[t]=[];return send(204,null)}
    if(q.method()==='POST'){for(const row of q.postDataJSON()){const k=x=>x.user_id+'|'+(x.id||x.endpoint||'');const i=db[t].findIndex(x=>k(x)===k(row));i<0?db[t].push(row):db[t][i]=row}return send(201,null)}
    send(200,db[t].slice(+u.searchParams.get('offset'),+u.searchParams.get('offset')+1000));
  });
  const p=await c.newPage();p.on('pageerror',e=>err.push(name+': '+e.message));p.on('console',m=>{if(/Content Security|Refused/.test(m.text()))err.push(m.text().slice(0,150))});
  await p.goto('http://localhost:8766/');
  const d={p,c,state,w,name};
  d.wait=(ms=1700)=>p.waitForTimeout(ms);
  d.go=async k=>{const t=p.locator(`[data-page=${k}]:visible`);if(!await t.count())await p.click('[data-page=mais]:visible');await p.click(`[data-page=${k}]:visible >> nth=0`)};
  d.ok=()=>p.click('#modal [value=ok]');
  d.text=async s=>(await p.textContent(s)).replace(/\s+/g,' ').trim();
  d.count=s=>p.locator(s).count();
  d.login=async(pw=password)=>{await p.fill('#aMail','joao@x.com');await p.fill('#aPass',pw);await p.click('#authBtn');await d.wait()};
  d.fits=async where=>{const o=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);ok(`${name} sem rolagem lateral em ${where}`,o<=0,o)};
  return d;
}
const live=t=>db[t].filter(x=>!x.excluido_em);
for(const [name,w,h] of [['celular',390,844],['tablet',820,1100],['computador',1366,860]]){
  reset();password='segredo1';const A=await device(name,w,h),p=A.p,T=(n,c,e)=>ok(`${name} ${n}`,c,e);
  await A.login('errada1');T('senha errada recusada',(await A.text('#authMsg')).includes('incorretos'));
  await A.login();T('primeiro acesso abre a configuração',(await A.text('#view h1')).includes('configurar'));
  await p.fill('#uName','João');await p.locator('#goal').pressSequentially('50000');await p.click('#cfgForm .btn.save');await A.wait();
  T('configuração salva no banco',db.preferencias[0]?.dados.name==='João'&&db.preferencias[0]?.dados.goal===500);
  if(w<760){await A.go('config');await A.go('painel')}T('sem aba Relatórios',!await A.count('[data-page=relatorios]')&&!await A.count('[data-export]'));
  await A.go('lancar');await p.fill('#desc','zero');await p.locator('#val').pressSequentially('0');await p.click('#txForm > button.btn');await A.wait(500);T('não salva sem valor',!live('lancamentos').length&&(await p.evaluate(()=>data.tx.length))===0);if(await p.isVisible('#modal'))await A.ok();
  await A.go('lancar');await p.click('[data-kind=gasto]');await p.fill('#desc','Mercado');await p.locator('#val').pressSequentially('5000');await p.click('#txForm > button.btn');await A.wait();
  await A.go('lancar');await p.click('[data-kind=entrada]');await p.fill('#desc','Salário');await p.fill('#who','Empresa');await p.selectOption('[data-extra]','Salário');await p.locator('#val').pressSequentially('300000');await p.click('#txForm > button.btn');await A.wait();
  T('gasto e recebimento no banco',live('lancamentos').length===2);
  await A.go('painel');T('painel com valores',(await A.text('#view')).includes('2.950,00'));await A.fits('painel');await p.screenshot({path:S+SEP+name+'-painel.png'});
  await p.click('.btn[data-act=arrange]');await p.click('[data-hide=chart]');await p.click('[data-show=chart]');await p.click('[data-act=resetlayout]');await p.click('.btn[data-act=arrange]');T('personalizar painel',await A.count('.cell')>=5);
  await p.click('[data-act=openmonths]');await p.click('#picker .pop [data-month] >> nth=0');T('troca de mês',(await A.text('#picker .cur')).includes('Janeiro'));await p.click('[data-act=openmonths]');await p.click('#picker .pop [data-month] >> nth=11');
  await A.go('lancamentos');await p.fill('#fq','Merc');T('pesquisa',await A.count('#lista [data-edit]')===1);await p.click('[data-act=clearf]');
  await p.selectOption('#ft','entrada');T('filtro por tipo',await A.count('#lista [data-edit]')===1);await p.selectOption('#ft','');await A.fits('lançamentos');
  await p.click('#lista tr:has-text("Mercado") [data-edit]');await p.fill('#desc','Feira');await p.click('#txForm > button.btn');await A.wait();T('edição vai ao banco',live('lancamentos').some(x=>x.descricao==='Feira'));
  await A.go('contas');for(const [d,rep,due] of [['Luz','month','2026-12-26'],['Sofá','parts','2027-01-10']]){await p.click('[data-act=addbill]');await p.fill('#cDesc',d);await p.locator('#cVal').pressSequentially('9000');await p.fill('#cDue',due);await p.selectOption('#cRep',rep);if(rep==='parts')await p.fill('#cN','3');await A.ok();await A.wait(600)}
  await A.wait();T('contas única e parcelada',live('contas').length===4);await A.fits('contas');
  await A.go('painel');T('aviso de conta no painel',await A.count('.alert')===1);
  await A.go('contas');await p.click('[data-pay] >> nth=0');await p.fill('#payVal','');await p.locator('#payVal').pressSequentially('12345');await p.fill('#payDate','2026-12-20');await A.ok();await A.wait();T('pagar usa o valor e a data informados',live('lancamentos').some(x=>x.valor===123.45&&x.data==='2026-12-20'));T('pagar gera gasto e próxima conta',live('lancamentos').length===3&&live('contas').length===5);
  await p.click('[data-unpay]');await A.ok();await A.wait();T('desfazer pagamento',live('lancamentos').length===2);
  await A.go('registros');await p.click('[data-act=addgoal]');await p.fill('#gName','Viagem');await p.locator('#gVal').pressSequentially('100000');await A.ok();await A.wait();T('meta criada',live('metas').length===1);
  await p.click('[data-save] >> nth=0');await p.locator('#modal [data-mask=money]').pressSequentially('1000');await A.ok();await A.wait();T('guardar na meta',live('metas')[0]?.movimentos.length===1);await A.fits('metas');
  await A.go('config');await p.click('[data-act=addcat]');await p.fill('#mName','Pet');await A.ok();await p.click('#cfgForm .btn.save');await A.wait();T('categoria nova no banco',db.preferencias[0].dados.cats.some(c=>c.name==='Pet'));
  await A.go('config');await p.setInputFiles('#photo',ROOT+'/icons/icon-192.png');await A.wait();T('foto salva',String(db.preferencias[0].dados.photo).startsWith('data:image/jpeg'));await A.fits('configurações');
  const [dl]=await Promise.all([p.waitForEvent('download'),p.click('[data-act=backup]')]);const bk=JSON.parse(fs.readFileSync(await dl.path(),'utf8'));
  T('backup com os dados',/^meu-dinheiro-backup-.*\.json$/.test(dl.suggestedFilename())&&bk.dados.tx.length===2&&bk.dados.bills.length===5&&bk.dados.goals.length===1,JSON.stringify(Object.keys(bk.dados)));
  T('backup sem senha nem token',!/refresh|access|segredo/.test(JSON.stringify(bk)));
  await p.click('[data-act=pushon]');await A.wait();T('ativar notificações grava no banco',db.assinaturas.length===1&&await p.evaluate(()=>window.keyLen)===65);
  await p.screenshot({path:S+SEP+name+'-config.png',fullPage:true});
  await p.click('[data-act=pushtest]');await A.wait();T('aviso de teste',(await A.text('#toast strong'))==='Aviso enviado');
  await p.click('[data-act=pushoff]');await A.wait();T('desativar notificações',db.assinaturas.length===0);await p.click('[data-act=pushon]');await A.wait();
  // troca de senha
  const pw=async(a,b,c)=>{await p.click('[data-act=password]');await p.fill('#pOld',a);await p.fill('#pNew',b);await p.fill('#pNew2',c);await A.ok();await A.wait(900);const m=await p.isVisible('#modal')?await A.text('#modal h2'):'';if(m)await A.ok();return m};
  T('senhas diferentes',await pw('segredo1','novasenha1','outrasenha1')==='Senhas diferentes');
  T('senha atual errada',await pw('errada123','novasenha1','novasenha1')==='Não foi possível trocar'&&password==='segredo1');
  await pw('segredo1','novasenha1','novasenha1');T('senha trocada',password==='novasenha1');
  // modo escuro
  if(w<760){await A.go('mais');await p.click('[data-act=theme]')}else{await A.go('painel');await p.click('#theme')}T('modo escuro',await p.evaluate(()=>document.documentElement.dataset.theme)==='dark');await p.screenshot({path:S+SEP+name+'-escuro.png'});await (w<760?p.click('[data-act=theme]'):p.click('#theme'));if(w<760){await p.screenshot({path:S+SEP+name+'-mais.png'});await p.click('#view [data-page=registros]');await p.screenshot({path:S+SEP+name+'-metas.png'});T('voltar para Mais',await A.count('.back')===1);await p.click('.back')}
  // sem internet
  await p.evaluate(()=>navigator.serviceWorker.ready);A.state.off=true;await A.c.setOffline(true);await p.reload();await A.wait();T('abre sem internet',await p.isVisible('#app'));
  await A.go('lancar');await p.click('[data-kind=gasto]');await p.fill('#desc','Offline');await p.locator('#val').pressSequentially('100');await p.click('#txForm > button.btn');await A.wait();
  T('salva no aparelho sem internet',!live('lancamentos').some(x=>x.descricao==='Offline')&&(await A.text('#sync')).includes('Sem internet'));
  A.state.off=false;await A.c.setOffline(false);await p.evaluate(()=>dispatchEvent(new Event('online')));await A.wait(2500);T('envia quando a conexão volta',live('lancamentos').some(x=>x.descricao==='Offline'));
  // segundo aparelho
  const B=await device(name+'-2',1366,860);await B.login();await B.go('lancamentos');T('outro aparelho recebe os dados',await B.count('#lista [data-edit]')===3);
  await B.p.click('#lista tr:has-text("Offline") [data-del]');await B.ok();await B.wait();await p.evaluate(()=>sync());await A.wait();await A.go('lancamentos');T('exclusão chega ao primeiro aparelho',await A.count('#lista [data-edit]')===2);await B.c.close();
  // recebimento mensal e recuperação
  await A.go('config');await p.click('[data-act=addincome]');await p.fill('#iDesc','Salario fixo');await p.locator('#iVal').pressSequentially('250000');await p.fill('#iDay','1');await A.ok();await A.wait();
  T('recebimento mensal vai ao banco',db.preferencias[0].dados.incomes?.length===1);
  await A.go('painel');T('painel pergunta se caiu',await A.count('[data-gotincome]')===1);await A.fits('painel com pergunta');await p.screenshot({path:S+SEP+name+'-salario.png'});
  await p.click('[data-gotincome]');await A.ok();await A.wait();T('confirmar lança o recebimento',live('lancamentos').some(x=>x.descricao==='Salario fixo'&&x.valor===2500)&&!await A.count('[data-gotincome]'));
  await A.go('lancar');await p.click('[data-kind=entrada]');await p.fill('#desc','Bolsa');await p.fill('#who','Escola');await p.selectOption('[data-extra]','Salário');await p.locator('#val').pressSequentially('1000');await p.check('#monthly');await p.click('#txForm > button.btn');await A.wait();
  T('marcar "todo mês" no cadastro',db.preferencias[0].dados.incomes.length===2&&!await A.count('[data-gotincome]'));
  await A.go('lancamentos');await p.click('#lista tr:has-text("Bolsa") [data-del]');await A.ok();await A.wait();T('excluído sai da lista',!live('lancamentos').some(x=>x.descricao==='Bolsa'));
  await p.click('[data-act=trash]');await A.wait(800);await p.screenshot({path:S+SEP+name+'-lixeira.png'});await p.check('#modal label:has-text("Bolsa") input');await A.ok();await A.wait(2500);
  T('recuperar traz de volta',live('lancamentos').some(x=>x.descricao==='Bolsa')&&await A.count('#lista tr:has-text("Bolsa")')===1);await A.fits('lançamentos após recuperar');
  await A.go('config');T('sem botão de apagar tudo',!await A.count('[data-act=clear]'));
  if(w>760)await p.click('#logout');else{await A.go('mais');await p.click('#view [data-act=logout]')}if(await p.isVisible('#modal'))await A.ok();await A.wait(2500);
  T('sair volta ao login e limpa o aparelho',await p.isVisible('#auth')&&!(await p.evaluate(()=>Object.keys(localStorage))).length&&db.assinaturas.length===0,await p.evaluate(()=>Object.keys(localStorage)));
  await A.c.close();
}
{
  // o navegador reduzido não mostra notificações, então este teste usa o Chromium completo
  const c=await chromium.launchPersistentContext('',{channel:'chromium'}),origin='http://localhost:8766';await c.grantPermissions(['notifications'],{origin});
  const p=await c.newPage(),cdp=await c.newCDPSession(p);let reg;cdp.on('ServiceWorker.workerRegistrationUpdated',e=>{reg=e.registrations[0]?.registrationId||reg});await cdp.send('ServiceWorker.enable');
  await p.goto(origin+'/');await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForTimeout(1500);
  await cdp.send('ServiceWorker.deliverPushMessage',{origin,registrationId:reg,data:JSON.stringify({title:'1 conta para pagar',body:'Luz'})});await p.waitForTimeout(2000);
  const n=await p.evaluate(async()=>(await (await navigator.serviceWorker.ready).getNotifications()).map(x=>x.title+' | '+x.body));
  ok('notificação recebida aparece',n[0]==='1 conta para pagar | Luz',JSON.stringify(n));await c.close();
}
ok('nenhum erro de JavaScript ou de CSP',!err.length,JSON.stringify(err.slice(0,5)));
console.log(results.join('\n'));console.log(results.filter(x=>x[0]==='F').length,'falhas de',results.length);await b.close();srv.closeAllConnections();srv.close();process.exitCode=results.some(x=>x[0]==='F')?1:0})().catch(e=>{console.log(results.join('\n'));console.log(e.message.slice(0,900),JSON.stringify(err));process.exit(1)});
