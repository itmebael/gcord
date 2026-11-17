/* Statistics use the existing staff-scoped active transaction query. */
function renderStaffOverview(transactions) {
  var verified = transactions.filter(function (tx) { return tx.status === 'verified'; });
  var duplicates = transactions.filter(function (tx) { return tx.status === 'duplicate'; }).length;
  var cashOut = verified.reduce(function (total, tx) { return total + (Number(tx.amount) || 0); }, 0);
  document.getElementById('overviewRate').textContent = (transactions.length ? verified.length / transactions.length * 100 : 0).toFixed(1) + '%';
  document.getElementById('overviewAverage').textContent = GcordTransactions.formatAmount(verified.length ? cashOut / verified.length : 0);
  document.getElementById('staffTotalBar').style.width = transactions.length ? '100%' : '0%';
  document.getElementById('staffDuplicateBar').style.width = (transactions.length ? duplicates / transactions.length * 100 : 0) + '%';
}
