function renderDailyTransactionGraph(graph, counts, days) {
    counts.replaceChildren();
    var context = graph.getContext('2d');
    var max = Math.max(1, ...days.map(function (day) { return day.count; }));
    var dateLabel = new Intl.DateTimeFormat('en-PH', { month: 'numeric', day: 'numeric', timeZone: 'UTC' });
    days.forEach(function (day) {
      var item = document.createElement('li');
      var time = document.createElement('time');
      time.dateTime = day.txnDate;
      time.textContent = dateLabel.format(new Date(day.txnDate + 'T00:00:00Z'));
      var value = document.createElement('strong');
      value.textContent = day.count.toLocaleString();
      item.append(time, value);
      counts.appendChild(item);
    });

    if (context) {
      context.clearRect(0, 0, graph.width, graph.height);
      context.strokeStyle = '#dce5ef';
      [10, 100, 190].forEach(function (y) {
        context.beginPath();
        context.moveTo(0, y);
        context.lineTo(graph.width, y);
        context.stroke();
      });
      var slot = graph.width / days.length;
      var barWidth = slot * .56;
      context.fillStyle = '#1765d5';
      days.forEach(function (day, index) {
        var height = day.count / max * 180;
        var left = (index + .5) * slot - barWidth / 2;
        context.fillRect(left, 190 - height, barWidth, height);
      });
    }
}
