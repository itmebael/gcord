(function () {
  'use strict';
  var nameCharacters = /[^\p{L}\p{M} .’'\-\u2010\u2011*•·]/gu;
  var validName = /^[\p{L}\p{M} .’'\-\u2010\u2011*•·]+$/u;

  function bind(input, isName) {
    var container = input.closest('.field') || input.parentElement;
    var error = document.createElement('small');
    error.id = input.id + 'CharacterError';
    error.className = 'entry-validation-message';
    error.style.color = '#b42318';
    error.setAttribute('aria-live', 'polite');
    error.hidden = true;
    container.appendChild(error);
    input.setAttribute('aria-describedby', [input.getAttribute('aria-describedby'), error.id].filter(Boolean).join(' '));
    if (!isName) input.setAttribute('inputmode', 'numeric');

    function message(value) {
      if (!value.trim()) return 'Enter ' + (isName ? 'the owner name.' : input.name === 'ref' ? 'the reference number.' : 'the phone number.');
      if (isName && (!validName.test(value) || !/\p{L}/u.test(value))) return 'Owner name must contain letters; spaces, apostrophes, periods, hyphens and name masks are allowed. Numbers are not allowed.';
      if (!isName && !/^[0-9]+$/.test(value)) return (input.name === 'ref' ? 'Reference number' : 'Phone number') + ' must contain digits only (0–9).';
      return '';
    }
    function show(text) {
      error.textContent = text;
      error.hidden = !text;
    }
    function filter(value) { return value.replace(isName ? nameCharacters : /[^0-9]/g, ''); }
    input.addEventListener('beforeinput', function (event) {
      if (event.isComposing || !event.data || event.inputType.indexOf('insert') !== 0) return;
      if (filter(event.data) !== event.data) {
        event.preventDefault();
        show(isName ? 'Numbers and unsupported symbols are not allowed in the owner name.' : 'Only digits (0–9) are allowed.');
      }
    });
    function clean() {
      var original = input.value;
      var start = input.selectionStart;
      var end = input.selectionEnd;
      input.value = filter(original);
      if (original !== input.value && start !== null && end !== null) input.setSelectionRange(filter(original.slice(0, start)).length, filter(original.slice(0, end)).length);
      show(original !== input.value ? (isName ? 'Invalid characters removed. Owner names cannot contain numbers.' : 'Invalid characters removed. Only digits (0–9) are allowed.') : message(input.value));
    }
    input.addEventListener('input', function (event) { if (!event.isComposing) clean(); });
    input.addEventListener('compositionend', clean);
    input.addEventListener('blur', function () { show(message(input.value)); });
    input.form.addEventListener('reset', function () { show(''); });
    input.form.addEventListener('submit', function (event) {
      if (input.disabled) return;
      var text = message(input.value);
      show(text);
      input.setAttribute('aria-invalid', String(!!text));
      if (text) {
        event.preventDefault();
        event.stopImmediatePropagation();
        input.focus();
      }
    }, true);
  }
  function init() {
    ['manualName', 'manualNumber', 'manualRef', 'editRecipient', 'editNumber', 'editRef'].forEach(function (id) {
      var input = document.getElementById(id);
      if (input) bind(input, input.name === 'recipient');
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
