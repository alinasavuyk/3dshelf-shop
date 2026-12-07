// Поле «Фото» в адмінці: обрати фото → обрізати в рамці 3:4 → телефон зменшує його → завантаження в Cloudinary.
// У товар зберігається повна адреса фото в Cloudinary; сайт сам робить із неї потрібні розміри (src/data/site.ts).
//
// Завантаження йде через «unsigned upload preset» Cloudinary (Settings → Upload → Upload presets).
// Секретний ключ (API Secret) тут не потрібен і НІКОЛИ не вписується.
(function () {
  var CLOUD = 'te4ac0kn';
  var PRESET = 'shop_products'; // назва upload preset у Cloudinary
  var OUT_W = 1200; // розмір готового фото: 1200 × 1600 (рамка 3:4, як на сторінці товару)
  var OUT_H = 1600;
  var QUALITY = 0.86; // якість JPEG: ~200–400 КБ замість кількох МБ з камери

  // Маленька копія фото для адмінки
  function thumb(url) {
    if (!url) return '';
    if (url.indexOf('/image/upload/') > -1) return url.replace('/image/upload/', '/image/upload/f_auto,q_auto,w_240/');
    return url.charAt(0) === '/' ? url : '/images/products/' + url;
  }

  // Вікно обрізки на весь екран. Повертає готове фото (Blob) або null, якщо скасували.
  function cropFile(file) {
    return new Promise(function (resolve) {
      var src = URL.createObjectURL(file);
      var ov = document.createElement('div');
      ov.className = 'pw-overlay';
      ov.innerHTML =
        '<div class="pw-top">Рухайте й масштабуйте фото (двома пальцями або колесом миші). На сайті буде те, що в рамці.</div>' +
        '<div class="pw-stage"><img alt="" /></div>' +
        '<div class="pw-bar">' +
        '<button type="button" data-a="cancel">Скасувати</button>' +
        '<button type="button" data-a="rotate" class="pw-rot" aria-label="Повернути на 90°" title="Повернути">↻</button>' +
        '<button type="button" data-a="ok" class="pw-ok">Готово</button>' +
        '</div>';
      document.body.appendChild(ov);
      document.documentElement.style.overflow = 'hidden';
      var img = ov.querySelector('img');
      var cropper;
      img.onload = function () {
        cropper = new Cropper(img, {
          aspectRatio: OUT_W / OUT_H,
          viewMode: 0, // фото можна відсунути: порожні місця заповняться білим
          dragMode: 'move', // рамка стоїть, рухається фото
          autoCropArea: 0.92,
          cropBoxMovable: false,
          cropBoxResizable: false,
          toggleDragModeOnDblclick: false,
          background: false,
          guides: true,
        });
      };
      img.onerror = function () {
        alert('Не вдалося відкрити це фото. Спробуйте інше (JPG або PNG).');
        close(null);
      };
      img.src = src;

      function close(result) {
        if (cropper) cropper.destroy();
        URL.revokeObjectURL(src);
        ov.remove();
        document.documentElement.style.overflow = '';
        resolve(result);
      }
      ov.addEventListener('click', function (e) {
        var b = e.target.closest('[data-a]');
        if (!b || !cropper && b.dataset.a !== 'cancel') return;
        if (b.dataset.a === 'cancel') close(null);
        if (b.dataset.a === 'rotate') cropper.rotate(90);
        if (b.dataset.a === 'ok') {
          b.disabled = true;
          b.textContent = 'Готую…';
          var canvas = cropper.getCroppedCanvas({
            width: OUT_W,
            height: OUT_H,
            fillColor: '#fff',
            imageSmoothingEnabled: true,
            imageSmoothingQuality: 'high',
          });
          canvas.toBlob(function (blob) { close(blob); }, 'image/jpeg', QUALITY);
        }
      });
    });
  }

  // Завантаження в Cloudinary з відсотками
  function upload(blob, onProgress) {
    return new Promise(function (resolve, reject) {
      var fd = new FormData();
      fd.append('file', blob, 'photo.jpg');
      fd.append('upload_preset', PRESET);
      var x = new XMLHttpRequest();
      x.open('POST', 'https://api.cloudinary.com/v1_1/' + CLOUD + '/image/upload');
      x.upload.onprogress = function (e) {
        if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
      };
      x.onload = function () {
        var d = {};
        try { d = JSON.parse(x.responseText); } catch (err) {}
        if (x.status < 300 && d.secure_url) resolve(d.secure_url);
        else {
          var msg = (d.error && d.error.message) || 'Помилка ' + x.status;
          if (/preset/i.test(msg)) msg = 'Cloudinary не знайшов upload preset «' + PRESET + '». Перевірте його назву й режим Unsigned.';
          reject(new Error(msg));
        }
      };
      x.onerror = function () { reject(new Error("Немає зв'язку з Cloudinary. Перевірте інтернет.")); };
      x.send(fd);
    });
  }

  var PhotoControl = createClass({
    componentDidMount: function () {
      var self = this;
      var root = this.el;
      root.innerHTML =
        '<div class="pw">' +
        '<img class="pw-thumb" alt="" hidden />' +
        '<div class="pw-side">' +
        '<div class="pw-btns">' +
        '<label class="pw-pick"><input type="file" accept="image/*" hidden /><span></span></label>' +
        // capture: телефон одразу відкриває камеру (на комп'ютері кнопка схована)
        '<label class="pw-pick pw-cam"><input type="file" accept="image/*" capture="environment" hidden /><span>📸 Сфотографувати</span></label>' +
        '</div>' +
        '<div class="pw-status" role="status"></div>' +
        '</div></div>';
      this.thumbEl = root.querySelector('.pw-thumb');
      this.pickText = root.querySelector('.pw-pick span');
      this.status = root.querySelector('.pw-status');
      root.querySelectorAll('input[type=file]').forEach(function (input) {
        input.addEventListener('change', function () {
          var file = input.files && input.files[0];
          input.value = '';
          if (file) self.handle(file);
        });
      });
      this.show();
    },
    componentDidUpdate: function () { this.show(); },
    show: function () {
      var v = this.props.value || '';
      this.thumbEl.hidden = !v;
      if (v) this.thumbEl.src = thumb(v);
      this.pickText.textContent = v ? '🖼 Замінити з галереї' : '🖼 Обрати з галереї';
    },
    handle: async function (file) {
      var self = this;
      var blob = await cropFile(file);
      if (!blob) return;
      self.status.className = 'pw-status';
      self.status.textContent = 'Завантажую… 0%';
      try {
        var url = await upload(blob, function (p) { self.status.textContent = 'Завантажую… ' + p + '%'; });
        self.props.onChange(url);
        self.status.textContent = '✓ Готово. Не забудьте зберегти товар.';
      } catch (e) {
        self.status.className = 'pw-status pw-err';
        self.status.textContent = '✕ ' + e.message;
      }
    },
    render: function () {
      var self = this;
      return h('div', { id: this.props.forID, className: this.props.classNameWrapper, ref: function (el) { self.el = el; } });
    },
  });

  var PhotoPreview = createClass({
    render: function () {
      return this.props.value ? h('img', { src: thumb(this.props.value), style: { maxWidth: '240px', borderRadius: '8px' } }) : null;
    },
  });

  CMS.registerWidget('photo', PhotoControl, PhotoPreview);
})();
