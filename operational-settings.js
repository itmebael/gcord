(function () {
  function textCell(row,value) {var td=document.createElement('td');td.textContent=value==null?'':String(value);row.appendChild(td);}
  async function rpc(name,args) {var result=await GcordAPI.client().rpc(name,args||{});if(result.error)throw result.error;return result.data;}
  function panel(title) {
    var section=document.createElement('section');section.className='panel operational-panel';
    var heading=document.createElement('h2');heading.textContent=title;section.appendChild(heading);
    return section;
  }
  async function settings() {
    ['loginAlerts','duplicateAlerts'].forEach(function(id){var input=document.getElementById(id);if(input)input.closest('.toggle-row').hidden=true;});
    var host=document.querySelector('main');if(!host)return;
    var section=panel('Archiving and log retention');host.appendChild(section);
    section.innerHTML+='<form id="operationalPolicyForm"><label class="policy-checkbox"><input name="monthly" type="checkbox"> Automatically archive previous months’ transactions</label><label>Log cleanup schedule<select name="schedule"><option value="monthly">Monthly</option><option value="yearly">Yearly</option></select></label><label>Keep operational logs for (months)<input name="months" type="number" min="1" max="120" value="12" required></label><label>Eligible old operational logs<select name="action"><option value="archive">Archive</option><option value="delete">Delete</option></select></label><p>Transaction records and protected accountability logs are retained. Scheduled cleanup runs daily and follows this policy.</p><div class="txn-dialog-actions"><button type="submit" class="btn btn-primary">Save</button><button type="button" data-policy-cancel>Cancel</button></div><p role="status" aria-live="polite" data-policy-status></p></form><button type="button" class="btn" data-maintenance>Run scheduled policy now</button>';
    var form=section.querySelector('form'),status=section.querySelector('[data-policy-status]');var saved;
    function fill(policy) {form.elements.monthly.checked=policy.monthly_archive;form.elements.schedule.value=policy.retention_schedule;form.elements.months.value=policy.retention_months;form.elements.action.value=policy.retention_action;}
    section.querySelector('[data-policy-cancel]').onclick=function(){if(saved)fill(saved);status.textContent='';};
    try {saved=await rpc('app_get_operational_policy');fill(saved);}catch(error){status.textContent='Could not load policy: '+error.message;form.querySelector('[type=submit]').disabled=true;return;}
    form.onsubmit=async function(event){event.preventDefault();var button=form.querySelector('[type=submit]');if(button.disabled||!form.reportValidity())return;button.disabled=true;
      try{await rpc('app_set_operational_policy',{p_monthly_archive:form.elements.monthly.checked,p_schedule:form.elements.schedule.value,p_months:Number(form.elements.months.value),p_action:form.elements.action.value});saved=await rpc('app_get_operational_policy');status.textContent='Policy saved.';}catch(error){status.textContent=error.message;}finally{button.disabled=false;}};
    section.querySelector('[data-maintenance]').onclick=async function(){if(!confirm('Apply the configured archive and operational log retention policy now?'))return;this.disabled=true;try{var result=await rpc('app_run_maintenance');status.textContent=result.archived_transactions+' transactions archived; '+result.cleaned_logs+' operational logs cleaned.';}catch(error){status.textContent=error.message;}finally{this.disabled=false;}};
  }
  async function staffRecords() {
    var host=document.querySelector('main');if(!host)return;
    var section=panel('Staff transactions');host.appendChild(section);
    var status=document.createElement('p');status.setAttribute('role','status');status.textContent='Loading staff records…';section.appendChild(status);
    try{
      var results=await Promise.all([GcordAPI.getAdminReport({type:'all',includeArchived:true}),GcordAPI.listUsers({role:'staff'})]);
      var report=results[0],staff=results[1];
      var summary=document.createElement('table');summary.innerHTML='<thead><tr><th>Staff name</th><th>Total processed</th><th>Verified</th><th>Duplicates</th><th>Cash-out amount</th></tr></thead><tbody></tbody>';
      staff.forEach(function(user){var stats=report.usage.find(function(item){return String(item.userId)===String(user.id);})||{total:0,verified:0,duplicate:0,cashOut:0};var row=document.createElement('tr');[user.full_name||user.username,stats.total,stats.verified,stats.duplicate,GcordAPI.formatAmount(stats.cashOut)].forEach(function(value){textCell(row,value);});summary.tBodies[0].appendChild(row);});
      var wrap=document.createElement('div');wrap.className='table-wrap';wrap.appendChild(summary);section.appendChild(wrap);
      var heading=document.createElement('h3');heading.textContent='Cash-out records by staff';section.appendChild(heading);
      var filter=document.createElement('select');filter.setAttribute('aria-label','Filter cash-out records by staff');filter.innerHTML='<option value="">All Staff</option>';
      staff.forEach(function(user){var option=document.createElement('option');option.value=user.id;option.textContent=user.full_name||user.username;filter.appendChild(option);});section.appendChild(filter);
      var table=document.createElement('table');table.innerHTML='<thead><tr><th>Staff name</th><th>Reference number</th><th>Transaction date</th><th>Amount</th><th>Status</th><th>Date Claimed</th></tr></thead><tbody></tbody>';
      var scroll=document.createElement('div');scroll.className='table-wrap';scroll.appendChild(table);section.appendChild(scroll);
      function render(){var body=table.tBodies[0];body.replaceChildren();var ids=new Set(staff.map(function(user){return String(user.id);}));var rows=report.transactions.filter(function(tx){return tx.status==='verified'&&ids.has(String(tx.createdBy))&&(!filter.value||String(tx.createdBy)===filter.value);});rows.forEach(function(tx){var row=document.createElement('tr');[tx.staffName,tx.ref,tx.txnDate,tx.amountLabel,'Verified',tx.dateClaimed||''].forEach(function(value){textCell(row,value);});body.appendChild(row);});status.textContent=rows.length+' matching cash-out transactions (including archives).';if(!rows.length)body.innerHTML='<tr><td colspan="6">No cash-out records.</td></tr>';}
      filter.onchange=render;render();
      // Tables are created after DOMContentLoaded; use the shared paginator's discovery event.
      document.dispatchEvent(new Event('gcord:tables-updated'));
    }catch(error){status.textContent='Could not load staff records: '+error.message;}
  }
  function init(){if(!window.GcordAPI||!GcordAPI.isAdmin())return;var page=location.pathname.split('/').pop();if(page==='admin-settings.html')settings();if(page==='admin-dashboard.html')staffRecords();}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
