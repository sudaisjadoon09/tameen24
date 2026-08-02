/** EstateFlow AI -> Google Sheets lead connector
 * 1. Create a Google Sheet and open Extensions > Apps Script.
 * 2. Replace Code.gs with this file, set SPREADSHEET_ID, then deploy as Web App.
 * 3. Execute as: Me. Access: Anyone (or the access policy that suits the client).
 * 4. Put the Web App URL in GOOGLE_SHEETS_WEBHOOK_URL in .env.
 */
const SPREADSHEET_ID = 'PASTE_YOUR_GOOGLE_SHEET_ID_HERE';
const SHEET_NAME = 'EstateFlow Leads';
const HEADERS = ['Created at','Name','Email','Phone','Intent','Budget','Location','Summary','Consent','Source'];

function doPost(e) {
  try {
    const lead = JSON.parse(e.postData.contents || '{}');
    const sheet = getLeadSheet_();
    sheet.appendRow([
      lead.createdAt || new Date().toISOString(), lead.name || '', lead.email || '', lead.phone || '',
      lead.intent || '', lead.budget || '', lead.location || '', lead.summary || '',
      lead.consent ? 'Yes' : 'No', lead.source || 'EstateFlow AI'
    ]);
    return response_({ok:true, message:'Lead saved'});
  } catch (error) {
    return response_({ok:false, error:error.message});
  }
}
function doGet() { return response_({ok:true, service:'EstateFlow Google Sheets lead connector'}); }
function getLeadSheet_() {
  if (SPREADSHEET_ID === 'PASTE_YOUR_GOOGLE_SHEET_ID_HERE') throw new Error('Set SPREADSHEET_ID before deploying.');
  const book = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheet = book.getSheetByName(SHEET_NAME) || book.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) { sheet.appendRow(HEADERS); sheet.setFrozenRows(1); sheet.getRange(1,1,1,HEADERS.length).setFontWeight('bold'); }
  return sheet;
}
function response_(data) { return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON); }
