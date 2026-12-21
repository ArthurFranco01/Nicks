/**
 * Ponte de login do Nicks (Google Apps Script, na sua própria conta Google).
 * Guarda a chave secreta do app e troca/renova o login do Google, para o Nicks
 * nunca desconectar sozinho. A chave fica em "Propriedades do script", nunca no código.
 *
 * Propriedades do script necessárias:
 *   CLIENT_ID      = o ID do cliente (termina em .apps.googleusercontent.com)
 *   CLIENT_SECRET  = a chave secreta do cliente
 */
var REDIRECT = 'https://arthurfranco01.github.io/Nicks/auth.html';

function doPost(e) {
  var p = {};
  try { p = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { return out({ error: 'pedido_invalido' }); }
  var P = PropertiesService.getScriptProperties();
  var form = { client_id: P.getProperty('CLIENT_ID'), client_secret: P.getProperty('CLIENT_SECRET') };
  if (!form.client_id || !form.client_secret) return out({ error: 'ponte_sem_chave' });
  if (p.op === 'code' && p.code && p.redirect_uri === REDIRECT) {
    form.grant_type = 'authorization_code'; form.code = p.code; form.redirect_uri = REDIRECT;
  } else if (p.op === 'refresh' && p.refresh_token) {
    form.grant_type = 'refresh_token'; form.refresh_token = p.refresh_token;
  } else {
    return out({ error: 'pedido_invalido' });
  }
  var r = UrlFetchApp.fetch('https://oauth2.googleapis.com/token', { method: 'post', payload: form, muteHttpExceptions: true });
  var j = {};
  try { j = JSON.parse(r.getContentText()); } catch (err) { j = { error: 'resposta_invalida' }; }
  // devolve só o necessário para o app
  return out({ access_token: j.access_token, expires_in: j.expires_in, refresh_token: j.refresh_token, error: j.error });
}

function doGet() { return out({ ok: true, app: 'Nicks' }); }

function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
