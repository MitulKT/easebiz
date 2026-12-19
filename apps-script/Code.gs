/**
 * EaseBiz website forms -> email + Google Sheet.
 * Deploy from mitul@ease.biz: Deploy > New deployment > Web app,
 *   Execute as: Me (mitul@ease.biz) · Who has access: Anyone.
 * Paste the /exec URL into config.js -> endpoint (site and jobs).
 *
 * Routing (agreed rules):
 *   recruitment  -> grow@ease.biz
 *   HR consulting -> hrbp@ease.biz
 *   careers / job applications -> hr@ease.biz
 *   CC mitul@ease.biz on everything, nobody else.
 *   Auto-reply to the sender from grow@ or hrbp@ (needs those addresses added
 *   as "Send mail as" aliases in mitul@ease.biz Gmail; otherwise sent from mitul@).
 *
 * Optional Script Properties (Project Settings > Script properties):
 *   TURNSTILE_SECRET  Cloudflare Turnstile secret key (turns on the spam check)
 *   SHEET_ID          a Google Sheet to log leads in (created automatically if empty)
 *   FOLDER_ID         a Drive folder for CVs / JDs (created automatically if empty)
 */

var CC = 'mitul@ease.biz';
var ROUTES = {
  call_booking:    { to: 'grow@ease.biz', from: 'grow@ease.biz', label: 'Call booking' },
  callback:        { to: 'grow@ease.biz', from: 'grow@ease.biz', label: 'Call-back request' },
  role_brief:      { to: 'grow@ease.biz', from: 'grow@ease.biz', label: 'Role brief' },
  checklist:       { to: 'grow@ease.biz', from: 'grow@ease.biz', label: 'CXO checklist download' },
  hr_consulting:   { to: 'hrbp@ease.biz', from: 'hrbp@ease.biz', label: 'HR consulting enquiry' },
  hr_health_check: { to: 'hrbp@ease.biz', from: 'hrbp@ease.biz', label: 'HR health check' },
  careers:         { to: 'hr@ease.biz',   from: 'grow@ease.biz', label: 'Careers application' },
  job_application: { to: 'hr@ease.biz',   from: 'grow@ease.biz', label: 'Job application' },
  job_alert:       { to: 'hr@ease.biz',   from: 'grow@ease.biz', label: 'Job alert sign-up' }
};
var REPLY = {
  'grow@ease.biz': 'Thank you for getting in touch with EaseBiz. A partner will review your request and get back to you within one business day.',
  'hrbp@ease.biz': 'Thank you for reaching out to EaseBiz HR Consulting. A partner will review your request and get back to you within one business day.'
};
var CANDIDATE_REPLY = 'Thank you for your interest in EaseBiz. Our HR team will review your profile and be in touch if there is a fit.';
var SKIP = ['website', 'cf-turnstile-response', 'file', 'form', 'page', 'site', 'consent'];

function doPost(e) {
  try {
    var d = JSON.parse(e.postData.contents);
    if (d.website) return out({ ok: true });                       // honeypot
    var props = PropertiesService.getScriptProperties();
    var secret = props.getProperty('TURNSTILE_SECRET');
    if (secret && !turnstileOk(secret, d['cf-turnstile-response'])) return out({ ok: false, error: 'captcha' });

    var r = ROUTES[d.form] || { to: 'grow@ease.biz', from: 'grow@ease.biz', label: 'Website enquiry (' + d.form + ')' };
    var fileUrl = d.file ? saveFile(props, d) : '';
    logRow(props, d, r, fileUrl);

    var rows = Object.keys(d).filter(function (k) { return SKIP.indexOf(k) < 0 && d[k]; }).map(function (k) {
      return '<tr><td style="padding:6px 12px;color:#6b6f8e;vertical-align:top">' + esc(k.replace(/_/g, ' ')) +
             '</td><td style="padding:6px 12px">' + esc(d[k]).replace(/\n/g, '<br>') + '</td></tr>';
    }).join('');
    if (fileUrl) rows += '<tr><td style="padding:6px 12px;color:#6b6f8e">attachment</td><td style="padding:6px 12px"><a href="' + fileUrl + '">' + esc(d.file.name) + '</a></td></tr>';
    var who = d.name || d.email || 'website visitor';
    GmailApp.sendEmail(r.to, r.label + ': ' + who + (d.company ? ' (' + d.company + ')' : ''), '', {
      cc: CC, replyTo: d.email || r.to, name: 'EaseBiz Website',
      htmlBody: '<p><b>' + esc(r.label) + '</b> from ' + esc(d.site || '') + esc(d.page || '') + '</p><table style="border-collapse:collapse;font:14px Arial">' + rows + '</table>'
    });

    if (d.email && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) {
      var candidate = r.to === 'hr@ease.biz';
      var opts = { name: 'EaseBiz', replyTo: r.to };
      if (GmailApp.getAliases().indexOf(r.from) > -1) opts.from = r.from;
      GmailApp.sendEmail(d.email, 'We have received your message | EaseBiz',
        'Hi ' + (d.name || 'there') + ',\n\n' + (candidate ? CANDIDATE_REPLY : (REPLY[r.from] || REPLY['grow@ease.biz'])) +
        '\n\nEaseBiz HR Solutions Pvt. Ltd.\n+91 81411 65000 · www.ease.biz', opts);
    }
    return out({ ok: true });
  } catch (err) {
    console.error(err);
    return out({ ok: false, error: 'server' });
  }
}

function doGet() { return out({ ok: true, service: 'EaseBiz website forms' }); }

function turnstileOk(secret, token) {
  if (!token) return false;
  var res = UrlFetchApp.fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'post', payload: { secret: secret, response: token }, muteHttpExceptions: true });
  return JSON.parse(res.getContentText()).success === true;
}

function saveFile(props, d) {
  var id = props.getProperty('FOLDER_ID'), folder;
  if (id) folder = DriveApp.getFolderById(id);
  else { folder = DriveApp.createFolder('EaseBiz website uploads'); props.setProperty('FOLDER_ID', folder.getId()); }
  var blob = Utilities.newBlob(Utilities.base64Decode(d.file.data), d.file.type || 'application/octet-stream',
    new Date().toISOString().slice(0, 10) + ' ' + (d.name || 'upload') + ' - ' + d.file.name);
  return folder.createFile(blob).getUrl();
}

function logRow(props, d, r, fileUrl) {
  var id = props.getProperty('SHEET_ID'), ss;
  if (id) ss = SpreadsheetApp.openById(id);
  else { ss = SpreadsheetApp.create('EaseBiz website leads'); props.setProperty('SHEET_ID', ss.getId()); }
  var sh = ss.getSheets()[0];
  if (sh.getLastRow() === 0) sh.appendRow(['Received', 'Form', 'Routed to', 'Name', 'Email', 'Phone', 'Company', 'Page', 'Attachment', 'All fields']);
  var rest = {};
  Object.keys(d).forEach(function (k) { if (['file', 'cf-turnstile-response', 'website'].indexOf(k) < 0) rest[k] = d[k]; });
  sh.appendRow([new Date(), r.label, r.to, d.name || '', d.email || '', d.phone || '', d.company || '', (d.site || '') + (d.page || ''), fileUrl, JSON.stringify(rest)]);
}

function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
