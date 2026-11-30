const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

(async () => {
  const api = fs.readFileSync('supabase-api.js', 'utf8');
  const html = fs.readFileSync('dashboard.html', 'utf8');
  let response = { data: { id: 30, status: 'verified' } };
  let request;
  const context = { requireClient: () => ({ rpc: async (name, args) => {
    request = { name, args }; return response;
  } }) };
  vm.createContext(context);
  vm.runInContext(api.slice(api.indexOf('  async function updateTransaction(id,'), api.indexOf('  async function softDeleteTransaction(')), context);
  const elements = {};
  for (const id of ['editSender', 'editSenderNumber', 'editRef', 'editRecipient', 'editClaimantName', 'editNumber', 'editAmount', 'editDate', 'editTime', 'editStatus', 'editSource', 'editNotes', 'editTransactionError', 'editTransactionHelp', 'editClaimantDialog', 'editClaimantForm']) {
    elements[id] = { value: '', addEventListener(type, handler) { this[type] = handler; },
      showModal() { this.open = true; }, close() { this.open = false; } };
  }
  const original = { id: '30', ref: '0012345678901', recipient: 'Owner', claimant: 'Customer', number: '09123456789',
    amount: 1090.25, txnDate: '2026-10-05', txnTime: '20:30:00', status: 'verified', source: 'scan', notes: 'Original' };
  const row = { dataset: { transactionId: '30' } };
  let reloads = 0;
  Object.assign(context, {
    document: { getElementById: id => elements[id] },
    transactionTable: { addEventListener(type, handler) { this[type] = handler; } },
    allTransactionRows: [original], isAdminUser: true, selectedTransactionRow: null,
    GcordAPI: { updateTransaction: context.updateTransaction },
    renderTransactions: async () => { reloads++; }, showTransactionNotice() {}
  });
  const start = html.indexOf("    transactionTable.addEventListener('click', (event) => {", html.indexOf('function showTransactionNotice'));
  vm.runInContext(html.slice(start, html.indexOf("    const archiveDialog =", start)), context);
  function click() {
    context.transactionTable.click({ target: { closest: selector => selector.includes('transaction-row') ? row : selector === '.edit-transaction' ? {} : null } });
  }
  click();
  assert.equal(elements.editDate.value, '2026-10-05');
  assert.equal(elements.editTime.value, '20:30:00');
  assert.equal(elements.editAmount.value, 1090.25);
  assert.equal(elements.editNotes.value, 'Original');
  assert.equal(elements.editRef.readOnly, true);
  assert.equal(elements.editClaimantDialog.open, true);
  elements.editRef.value = '9999999999999';
  elements.editRecipient.value = 'Corrected owner';
  elements.editClaimantName.value = 'Corrected claimant';
  elements.editAmount.value = '1234.56';
  const button = { disabled: false };
  const event = { preventDefault() {}, currentTarget: { reportValidity: () => true, querySelector: () => button } };
  // Mock controls coerce values to strings like real HTML inputs.
  Object.values(elements).forEach(el => { el.value = String(el.value); });
  await elements.editClaimantForm.submit(event);
  assert.equal(request.name, 'app_edit_transaction_parties');
  assert.equal(request.args.p_details.ref, '0012345678901');
  assert.equal(request.args.p_details.recipient, 'Corrected owner');
  assert.equal(request.args.p_details.claimant, 'Corrected claimant');
  assert.equal(Number(request.args.p_details.amount), 1234.56);
  assert.equal(request.args.p_details.time, '20:30:00');
  assert.equal(reloads, 1);
  assert.equal(elements.editClaimantDialog.open, false);
  assert.equal(button.disabled, false);
  click();
  Object.values(elements).forEach(el => { el.value = String(el.value); });
  response = { error: { message: 'You are not authorized.' } };
  await elements.editClaimantForm.submit(event);
  assert.equal(elements.editClaimantDialog.open, true);
  assert.equal(elements.editTransactionError.textContent, 'You are not authorized.');
  assert.equal(reloads, 1);
  response = { error: { code: 'PGRST202' } };
  await assert.rejects(context.updateTransaction('30', {}), /edit_transaction_details.sql/);
  context.isAdminUser = false;
  click();
  assert.equal(elements.editRef.readOnly, true);
  assert.equal(elements.editDate.readOnly, true);
  assert.equal(elements.editAmount.disabled, true);
  assert.equal(elements.editStatus.disabled, true);
  for (const match of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)) new vm.Script(match[1]);
  console.log('Transaction edit: raw values, saving, errors, staff restrictions, and script syntax passed.');
})().catch(error => { console.error(error); process.exitCode = 1; });
