/* Statistics use the existing staff-scoped active transaction query. */
function renderStaffOverview(transactions) {
  var verified = transactions.filter(function (tx) { return tx.status === 'verified'; });
  var cashOut = verified.reduce(function (total, tx) { return total + (Number(tx.amount) || 0); }, 0);
  document.getElementById('overviewAverage').textContent = GcordTransactions.formatAmount(verified.length ? cashOut / verified.length : 0);
  document.getElementById('staffTotalBar').style.width = transactions.length ? '100%' : '0%';

  var days = GcordAPI.dailyRecordedCounts(transactions);
  renderDailyTransactionGraph(document.getElementById('staffDailyGraph'), document.getElementById('staffDailyCounts'), days);
  document.getElementById('staffDailyTrend').hidden = false;
}
