// Project Plaza account registration form (talks to the local revival API).
(function () {
  var form = document.getElementById('register-form');
  if (!form) return;

  var button = document.getElementById('register-button');
  var errorBox = document.getElementById('register-error');

  function showError(message) {
    errorBox.textContent = message;
    errorBox.classList.add('show');
  }

  function clearError() {
    errorBox.textContent = '';
    errorBox.classList.remove('show');
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    clearError();

    var email = form.email.value.trim();
    var username = form.username.value.trim();
    var password = form.password.value;

    if (!email || email.indexOf('@') < 0) {
      showError('Enter a valid email address.');
      return;
    }
    if (username.length < 2) {
      showError('Username must be at least 2 characters.');
      return;
    }
    if (password.length < 8) {
      showError('Password must be at least 8 characters.');
      return;
    }

    button.disabled = true;
    button.textContent = 'Creating account...';

    fetch('/api/v6/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({
        username: username,
        email: email,
        password: password,
        consent: true,
        fingerprint: '',
        captcha_key: null,
      }),
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          return { ok: res.ok, data: data };
        });
      })
      .then(function (result) {
        if (!result.ok) {
          var data = result.data || {};
          showError(data.email || data.username || data.password || data.message || data.captcha_key || 'Could not create the account.');
          button.disabled = false;
          button.textContent = 'Register';
          return;
        }
        document.getElementById('register-panel').style.display = 'none';
        var done = document.getElementById('register-done');
        done.style.display = 'block';
        var emailOut = document.getElementById('register-done-email');
        if (emailOut) emailOut.textContent = email;
      })
      .catch(function () {
        showError('Could not reach the Project Plaza server. Try again.');
        button.disabled = false;
        button.textContent = 'Register';
      });
  });
})();
