// Поле «Код товару» в адмінці: код сам робиться з назви латиницею («Котик-неваляшка» → kotyk-nevaliashka).
// Код стає адресою сторінки (/product/kotyk-nevaliashka) і назвою файлу товару, тому:
//  - у новому товарі він заповнюється сам, поки власниця пише назву; його можна підправити вручну;
//  - якщо такий код уже є на сайті, додається номер: kotyk-nevaliashka-2;
//  - після першого збереження поле лише показує код і більше не змінюється.
// Те саме поле працює для добірок: у config.yml опції taken_url, url_prefix, noun (див. колекцію selections).
(function () {
  // Офіційна українська транслітерація (постанова КМУ № 55 від 27.01.2010)
  var MAP = {
    а: 'a', б: 'b', в: 'v', г: 'h', ґ: 'g', д: 'd', е: 'e', є: 'ie', ж: 'zh', з: 'z', и: 'y', і: 'i', ї: 'i', й: 'i',
    к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts',
    ч: 'ch', ш: 'sh', щ: 'shch', ь: '', ю: 'iu', я: 'ia',
    // інколи в назвах трапляються російські літери
    ё: 'e', ъ: '', ы: 'y', э: 'e',
  };
  // На початку слова є, ї, й, ю, я пишуться інакше
  var FIRST = { є: 'ye', ї: 'yi', й: 'y', ю: 'yu', я: 'ya' };
  var MAX = 60; // довгі назви обрізаємо по слову, щоб адреса не була кілометровою

  function translit(text) {
    var s = String(text || '').toLowerCase().replace(/[’'ʼ`]/g, '').replace(/зг/g, 'zgh');
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      var start = i === 0 || !/[a-zа-яґєіїё]/.test(s[i - 1]);
      if (start && FIRST[ch]) out += FIRST[ch];
      else if (MAP[ch] !== undefined) out += MAP[ch];
      else if (/[a-z0-9]/.test(ch)) out += ch;
      else out += '-';
    }
    out = out.replace(/-+/g, '-').replace(/^-|-$/g, '');
    if (out.length > MAX) out = out.slice(0, MAX).replace(/-[^-]*$/, '');
    return out;
  }

  // Коди, які вже є на сайті (щоб не повторитися): для товарів /products.json, для добірок /selections.json
  var taken = {};
  function loadTaken(url) {
    if (taken[url]) return taken[url];
    taken[url] = fetch(url, { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (list) { return list.map(function (p) { return p.id; }); })
      .catch(function () { return []; });
    return taken[url];
  }

  function unique(base, ids) {
    if (!base || ids.indexOf(base) === -1) return base;
    for (var n = 2; ; n++) if (ids.indexOf(base + '-' + n) === -1) return base + '-' + n;
  }

  // Коди, збережені в цій вкладці адмінки, але ще не опубліковані на сайті
  var created = [];

  var SkuControl = createClass({
    getInitialState: function () { return { ids: [], manual: false }; },
    // Налаштування з config.yml (для товарів нічого вказувати не треба)
    opt: function (name, def) {
      var f = this.props.field;
      var v = f && f.get && f.get(name);
      return v || def;
    },
    // Новий запис визначаємо за адресою (#/collections/products/new): Decap не передає полю свіжі дані,
    // коли після «Опублікувати та створити нову» відкривається наступна форма, і без цього поле
    // лишалося «заблокованим» від попереднього товару, а товар зберігався без коду.
    isNew: function () {
      return /\/collections\/[^/]+\/new(\/|\?|$)/.test(location.hash);
    },
    // Назва з самого поля «Назва» на сторінці (дані Decap у цьому полі можуть бути застарілі)
    title: function () {
      var input = document.querySelector('input[id^="title-field"]');
      if (input) return input.value;
      if (this.liveTitle != null) return this.liveTitle;
      var e = this.props.entry;
      return (e && e.getIn(['data', 'title'])) || '';
    },
    auto: function () { return unique(translit(this.title()), this.state.ids.concat(created)); },
    componentDidMount: function () {
      var self = this;
      // Decap не перемальовує це поле, коли змінюється інше, тому слухаємо введення в полі «Назва» самі
      this.onTitle = function (e) {
        var t = e.target;
        if (self.isNew() && t && t.id && t.id.indexOf('title-field') === 0) { self.liveTitle = t.value; self.sync(); self.forceUpdate(); }
      };
      document.addEventListener('input', this.onTitle, true);
      // Перехід до іншого запису без перезавантаження поля (наприклад, «Опублікувати та створити нову»)
      this.lastHash = location.hash;
      this.onRoute = function () {
        var wasNew = /\/new(\/|\?|$)/.test(self.lastHash);
        // щойно збережений код ще не опублікований (його немає в /products.json): пам'ятаємо його, щоб не повторити
        if (wasNew && self.props.value && created.indexOf(self.props.value) === -1) created.push(self.props.value);
        self.lastHash = location.hash;
        self.liveTitle = null;
        self.setState({ manual: false }, function () {
          // Decap очищає форму трохи пізніше, тому синхронізуємо після паузи
          setTimeout(function () { self.sync(); self.forceUpdate(); }, 300);
        });
      };
      window.addEventListener('hashchange', this.onRoute);
      if (!this.isNew()) return;
      // Якщо код уже був (наприклад, чернетку відкрили знову) і він не з назви, вважаємо його ручним
      if (this.props.value && this.props.value !== translit(this.title())) this.setState({ manual: true });
      loadTaken(this.opt('taken_url', '/products.json')).then(function (ids) { self.setState({ ids: ids }, function () { self.sync(); }); });
    },
    componentWillUnmount: function () {
      document.removeEventListener('input', this.onTitle, true);
      window.removeEventListener('hashchange', this.onRoute);
    },
    componentDidUpdate: function () { this.sync(); },
    // Поки код не правили вручну, він іде слідом за назвою
    sync: function () {
      if (!this.isNew() || this.state.manual) return;
      var v = this.auto();
      if (v !== (this.props.value || '')) this.props.onChange(v);
    },
    onInput: function (e) {
      var v = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '');
      this.setState({ manual: true });
      this.props.onChange(v);
    },
    // Decap викликає це перед збереженням
    isValid: function () {
      var v = this.props.value || '';
      if (!v) return { error: { message: 'Немає коду ' + this.opt('noun', 'товару') + '. Напишіть назву, і код заповниться сам.' } };
      if (this.isNew() && this.state.ids.concat(created).indexOf(v) !== -1) return { error: { message: 'Такий код ' + this.opt('noun', 'товару') + ' вже є на сайті' } };
      return true;
    },
    reset: function () {
      var self = this;
      this.setState({ manual: false }, function () { self.sync(); });
    },
    render: function () {
      var v = this.props.value || '';
      var url = this.opt('url_prefix', '3dshelf.com.ua/product/') + (v || '…');
      if (!this.isNew()) {
        return h('div', { id: this.props.forID, className: this.props.classNameWrapper + ' sku-locked' },
          h('strong', null, v || '—'),
          h('div', { className: 'sku-note' }, '🔒 Адреса сторінки: ' + url + '. Код не змінюється після створення.'));
      }
      var dup = v && this.state.manual && this.state.ids.concat(created).indexOf(v) !== -1;
      return h('div', null,
        h('input', {
          id: this.props.forID,
          className: this.props.classNameWrapper,
          type: 'text',
          value: v,
          placeholder: 'Заповниться сам, коли напишете назву',
          autoCapitalize: 'off',
          autoCorrect: 'off',
          spellCheck: false,
          onChange: this.onInput,
          onFocus: this.props.setActiveStyle,
          onBlur: this.props.setInactiveStyle,
        }),
        h('div', { className: 'sku-note' },
          dup ? h('span', { className: 'sku-err' }, '✕ Такий код уже є на сайті, змініть його. ') : null,
          'Адреса сторінки: ' + url + '. ',
          this.state.manual && this.title()
            ? h('button', { type: 'button', className: 'sku-reset', onClick: this.reset }, '↺ Зробити з назви')
            : null));
    },
  });

  var SkuPreview = createClass({
    render: function () { return h('code', null, this.props.value || ''); },
  });

  CMS.registerWidget('sku', SkuControl, SkuPreview);
})();
