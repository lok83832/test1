const toTop = document.querySelector('.to-top');
function updateTopLink() {
  document.querySelector('header').classList.toggle('scrolled', scrollY > 12);
  const x = window.innerWidth - 32;
  const y = window.innerHeight - 34;
  const overlaps = document.elementsFromPoint(x, y).some(el =>
    el !== toTop && el.closest('button, input, select, textarea, summary, footer, #team p, #request form, .services a, .primary, .line'));
  const services = document.querySelector('.services').getBoundingClientRect();
  const overServices = innerWidth <= 960 && services.top < innerHeight && services.bottom > innerHeight - 70;
  const portrait = innerWidth <= 800 && document.querySelector('.owner-photo').getBoundingClientRect();
  const overPortrait = portrait && portrait.top < innerHeight && portrait.bottom > innerHeight - 60;
  const brief = document.querySelector('.brief');
  const reading = window.innerWidth <= 880 &&
    brief.querySelector('h3').getBoundingClientRect().top < y + 36 &&
    brief.querySelector('.primary').getBoundingClientRect().bottom > y - 36;
  toTop.hidden = window.scrollY < 280 || overlaps || overServices || overPortrait || reading;
}
window.addEventListener('scroll', updateTopLink, {passive:true});
window.addEventListener('pageshow', updateTopLink);
window.addEventListener('resize', updateTopLink);
updateTopLink();

const menu = document.querySelector('#menu');
const nav = document.querySelector('nav');

function setMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.textContent = open ? '×' : '☰';
}
menu.onclick = () => {
  const open = !nav.classList.contains('open');
  setMenu(open);
  if (open) nav.querySelector('a').focus({preventScroll:true});
};
nav.addEventListener('focusout', event => {
  if (event.relatedTarget && !nav.contains(event.relatedTarget) && event.relatedTarget !== menu) setMenu(false);
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});

const imagePath = 'images/';
for (const link of document.querySelectorAll('.direct')) {
  link.href = 'tel:' + settings.phone.replace(/[^+0-9]/g,'');
  link.textContent = settings.phone;
  link.hidden = false;
}
const viewer = document.querySelector('.gallery-view');
const prevCase = viewer.querySelector('.prev-case');
const nextCase = viewer.querySelector('.next-case');
const photo = document.querySelector('.photo');
const companion = document.querySelector('.companion');
const thumbs = document.querySelector('.thumbs');
const title = document.querySelector('.brief h3');
let project = 0;
let viewed = 0;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

// Keep the previous frame visible until the next image can be painted.
function changeImage(img, src, alt, duration) {
  const parent = img.parentElement;
  parent.querySelector('.old-frame')?.remove();
  let layer;
  if (duration && !reducedMotion.matches && img.complete && img.naturalWidth && img.src !== new URL(src, document.baseURI).href) {
    layer = document.createElement('i');
    layer.className = 'old-frame';
    layer.setAttribute('aria-hidden', 'true');
    layer.style.backgroundImage = 'url("' + img.src + '")';
    if (parent === viewer) layer.style.height = img.offsetHeight + 'px';
    img.after(layer);
  }
  img.alt = alt;
  img.src = src;
  if (!layer) return;
  img.decode().then(() => {
    if (!layer.isConnected || reducedMotion.matches) return;
    return layer.animate([{opacity:1},{opacity:0}], {duration,easing:'ease-in-out'}).finished;
  }).catch(() => {}).finally(() => layer.remove());
}

function showPhoto(index, duration = 240) {
  const {type: name, photos} = projects[project];
  viewed = (index + photos.length) % photos.length;
  const [file, label] = photos[viewed];
  const img = photo.querySelector('img');
  changeImage(img, imagePath + 'projects/' + file + '.webp', name + ', ' + label, viewer.open ? 0 : duration);
  if (projects[project].portrait) {
    const [nextFile, nextLabel] = photos[(viewed + 1) % photos.length];
    const second = companion.querySelector('img');
    second.src = imagePath + 'projects/' + nextFile + '.webp';
    second.alt = name + ', ' + nextLabel;
    companion.setAttribute('aria-label', 'Увеличить фото · ' + nextLabel);
  }
  const text = label + ' · ' + String(viewed + 1).padStart(2,'0') + ' / ' + String(photos.length).padStart(2,'0');
  photo.querySelector('span').textContent = text;
  [...thumbs.children].forEach((button, i) => button.setAttribute('aria-pressed', i === viewed));
  photo.setAttribute('aria-label', 'Увеличить фото · ' + text);
  const active = thumbs.children[viewed];
  thumbs.scrollLeft = active.offsetLeft - (thumbs.clientWidth - active.offsetWidth) / 2;
  if (viewer.open) {
    changeImage(viewer.querySelector('img'), img.src, img.alt, duration);
    viewer.querySelector('strong').textContent = name + ' · ' + text;
  }
}
const storyToggle = document.querySelector('.case-toggle');
storyToggle.onclick = () => {
  storyToggle.setAttribute('aria-expanded', storyToggle.getAttribute('aria-expanded') !== 'true');
  updateTopLink();
};
function showProject(index) {
  const switching = !!title.textContent;
  storyToggle.setAttribute('aria-expanded', 'false');
  project = (index + projects.length) % projects.length;
  const item = projects[project];
  title.textContent = item.type;
  const pricePerMetre = Number(item.price.replace(/[^0-9]/g,'')) / Number(item.area.match(/[0-9]+/)[0]);
  const tier = settings.repairs.find(t => pricePerMetre >= t.min && pricePerMetre < t.max);
  document.querySelector('.flat').textContent = item.concept
    ? 'Ремонт «Стандарт»'
    : 'Краснодар' + (tier ? ' · Ориентир — «' + tier.name + '»' : '');
  document.querySelector('.materials-note').textContent = item.concept
    ? 'Пример расчёта без материалов. Название ЖК условное.'
    : 'Без учёта стоимости материалов';
  prevCase.querySelector('span').textContent = projects[(project + projects.length - 1) % projects.length].type;
  nextCase.querySelector('span').textContent = projects[(project + 1) % projects.length].type;
  photo.closest('.album').classList.toggle('portrait', !!item.portrait);
  document.querySelector('.brief dl').hidden = !item.area;
  document.querySelector('.project-nav span').dataset.short = (project + 1) + ' / ' + projects.length;
  document.querySelector('.project-nav span').textContent = 'Проект ' + (project + 1) + ' из ' + projects.length;

  document.querySelectorAll('.brief dd').forEach((dd,i) => {
    const value = [item.area,item.days,item.price][i];
    dd.parentElement.hidden = !value;
    dd.textContent = value ?? '';
  });
  document.querySelector('.task').textContent = item.task;
  document.querySelector('.solution').textContent = item.solution;
  thumbs.style.setProperty('--count',item.photos.length);
  thumbs.replaceChildren(...item.photos.map(([file,label],i) => {
    const button = document.createElement('button');
    const img = new Image();
    img.loading = 'lazy';
    img.alt = label;
    button.setAttribute('aria-label', label + ', фото ' + (i+1));
    img.src = projectThumbs[file] ? 'data:image/webp;base64,' + projectThumbs[file] : imagePath + 'projects/' + file + '.webp';
    button.append(img);
    button.onclick = () => showPhoto(i);
    return button;
  }));
  showPhoto(0, switching ? 360 : 0);
  if (switching && !viewer.open && !reducedMotion.matches) {
    for (const el of document.querySelectorAll('.brief h3,.brief dl,.flat,.case-story,.thumbs')) {
      el.getAnimations().forEach(animation => animation.cancel());
      el.animate([{opacity:0},{opacity:1}], {duration:340,easing:'ease-out'});
    }
  }
}
document.querySelector('.project-nav button:first-child').onclick = () => showProject(project - 1);
document.querySelector('.project-nav button:last-child').onclick = () => showProject(project + 1);
document.querySelector('.slide.prev').onclick = () => showPhoto(viewed - 1);
document.querySelector('.slide.next').onclick = () => showPhoto(viewed + 1);
prevCase.onclick = () => showProject(project - 1);
nextCase.onclick = () => showProject(project + 1);
showProject(0);
photo.onclick = () => {
  viewer.prepend(photo.querySelector('img').cloneNode());
  viewer.querySelector('strong').textContent = projects[project].type + ' · ' + photo.querySelector('span').textContent;
  viewer.showModal();
};
companion.onclick = () => {
  showPhoto(viewed + 1);
  photo.click();
};
for (const el of [viewer, photo, companion]) {
  el.onkeydown = event => {
    if (event.key === 'ArrowLeft') showPhoto(viewed - 1);
    if (event.key === 'ArrowRight') showPhoto(viewed + 1);
  };
  let origin;
  el.ontouchstart = e => { origin = e.touches[0]; };
  el.ontouchend = e => {
    if (!origin) return;
    const dx = e.changedTouches[0].clientX - origin.clientX;
    const dy = e.changedTouches[0].clientY - origin.clientY;
    if (Math.abs(dx) > Math.max(45, Math.abs(dy)*1.5)) showPhoto(viewed - Math.sign(dx));
    origin = null;
  };
}
viewer.querySelector('.close').onclick = () => viewer.close();
viewer.onclick = event => { if (event.target === viewer) viewer.close(); };
viewer.querySelector('.viewer-bar button:first-child').onclick = () => showPhoto(viewed - 1);
viewer.querySelector('.viewer-bar button:last-child').onclick = () => showPhoto(viewed + 1);
viewer.onclose = () => {
  viewer.querySelector('.old-frame')?.remove();
  viewer.querySelector('img')?.remove();
};

const form = document.forms.remont;
const output = form.querySelector('output');
const copyButton = document.querySelector('#copy');
const submit = document.querySelector('#submit');
const contacts = document.querySelector('#contacts');

const phone = form.elements.phone;
const preview = location.protocol !== 'https:' || ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
const error = document.querySelector('#phone-error');


function clearResult() {
  output.textContent = '';
  copyButton.hidden = true;
  copyButton.textContent = 'Скопировать заявку';
}

if (preview) {
  submit.textContent = 'Создать черновик';
  document.querySelector('#mode').textContent = 'Предпросмотр. Заявку можно скопировать, отправка отключена.';
}
const steps = [...form.querySelectorAll('fieldset')];
const back = form.querySelector('#back');
const next = form.querySelector('#next');
const meter = form.querySelector('progress');
const recap = document.querySelector('#recap');
let step = 0;
let quick = false;
let flow = 'standard';
const timing = form.elements.preferredStart;
for (const radio of form.elements.start) timing.add(new Option(radio.value, radio.value));
function refreshAnswers() {
  const answers = [
    ['Объект', [form.elements.kind.value, form.elements.area.value && form.elements.area.value + ' м²'].filter(Boolean).join(', ')],
    ['Работы', form.elements.scope.value],
    ['Тип ремонта', form.elements.repairType.value],
    ['Ориентир', form.elements.estimate.value],
    ['Начало', flow === 'estimate' ? timing.value : form.elements.start.value]
  ];
  recap.replaceChildren();
  if (quick) return;
  for (const [key, value] of answers) {
    if (!value) continue;
    const term = document.createElement('dt');
    const info = document.createElement('dd');
    term.textContent = key;
    info.textContent = value;
    recap.append(term,info);
  }
}
let leavingStep;
function switchQuestion(index) {
  if (leavingStep) return;
  if (reducedMotion.matches) return renderStep(index);
  const direction = index > step ? 1 : -1;
  leavingStep = steps[step].animate(
    [{opacity:1},{opacity:0,transform:'translateX(' + (-8 * direction) + 'px)'}],
    {duration:130,easing:'ease-in',fill:'forwards'}
  );
  leavingStep.onfinish = () => {
    renderStep(index);
    steps[index].animate([{opacity:0,transform:'translateX(' + (10 * direction) + 'px)'},{opacity:1,transform:'none'}],
      {duration:240,easing:'ease-out'});
  };
}
function renderStep(index, focus = true) {
  if (leavingStep) {
    leavingStep.onfinish = null;
    leavingStep.cancel();
    leavingStep = null;
  }
  step = index;
  clearResult();
  steps.forEach((panel,i) => {
    panel.hidden = i !== step;
    panel.disabled = quick && panel !== contacts;
  });
  const last = step === steps.length - 1;
  const calculated = flow === 'estimate';
  const designRequest = flow === 'design';
  steps[2].disabled = quick || calculated;
  timing.disabled = !calculated;
  timing.parentElement.hidden = !calculated;
  meter.hidden = quick || calculated;
  meter.max = steps.length;
  meter.value = step + 1;
  form.querySelector('.meter strong').textContent = designRequest ? 'Дизайн-проект' : quick ? 'Обратная связь' : 'Шаг ' + (step+1) + ' из ' + steps.length;
  document.querySelector('.quiz-intro h2').textContent = designRequest ? 'Обсудить дизайн-проект' : quick ? 'Связаться с Вячеславом' : 'Узнайте стоимость вашего ремонта';
  document.querySelector('.quiz-intro p').textContent = designRequest ? 'Вячеслав свяжется с вами, чтобы обсудить планировку, стиль и сроки проекта.' : quick ? 'Оставьте телефон и напишите, что хотите обсудить.' : 'Ответьте на четыре вопроса. Мы уточним детали и согласуем удобное время для бесплатного замера.';
  if (calculated) {
    form.querySelector('.meter strong').textContent = 'Расчёт готов';
    document.querySelector('.quiz-intro h2').textContent = 'Получите подробную смету';
    document.querySelector('.quiz-intro p').textContent = 'Оставьте контакты. Мы уточним детали ремонта и согласуем время бесплатного замера.';
  }
  back.hidden = step === 0;
  back.textContent = quick ? 'К смете' : '← Назад';
  if (calculated) back.textContent = 'Изменить расчёт';
  next.hidden = last;
  next.textContent = step === steps.length - 2 ? 'К контактам →' : 'Далее →';
  submit.hidden = !last;
  document.querySelector('#mode').hidden = !preview;
  if (!preview) submit.textContent = flow === 'call' ? 'Заказать звонок' : 'Отправить заявку';
  refreshAnswers();
  updateTopLink();
  if (focus) {
    steps[step].querySelector('legend').focus({preventScroll:true});
    form.scrollIntoView({block:'nearest'});
  }
}
function resetFlow(mode = 'standard') {
  form.reset();
  for (const name of ['interior','repairType','estimate']) form.elements[name].value = '';
  phone.setCustomValidity('');
  phone.removeAttribute('aria-invalid');
  error.textContent = '';
  document.querySelector('#choice').textContent = '';
  flow = mode;
  quick = ['call','design'].includes(mode);
  form.elements.interior.disabled = quick;
  document.querySelector('#choice').hidden = quick;
  renderStep(mode === 'standard' ? 0 : steps.length - 1, false);
}
next.onclick = () => {
  for (const input of steps[step].elements) if (!input.reportValidity()) return;
  switchQuestion(step + 1);
};
back.onclick = () => {
  if (flow === 'estimate') { openCalculator(); return; }
  const index = quick ? 0 : step - 1;
  if (quick) { resetFlow(); return; }
  switchQuestion(index);
};
form.onkeydown = event => {
  if (!next.hidden && event.key === 'Enter' && event.target.tagName === 'INPUT') {
    event.preventDefault();
    next.click();
  }
};
renderStep(0,false);
function checkPhone(show) {
  const valid = validPhone(phone.value);
  const message = valid ? '' : 'Проверьте номер. Например, +7 928 123-45-67.';
  phone.setCustomValidity(message);
  if (show || valid) {
    error.textContent = message;
    phone.setAttribute('aria-invalid', String(!valid));
  }
  return valid;
}
phone.oninput = () => checkPhone(false);
phone.onblur = () => checkPhone(true);
phone.oninvalid = () => checkPhone(true);
form.oninput = () => {
  if (form.elements.scope.value !== 'Ремонт под ключ') form.elements.repairType.value = '';
  clearResult();
  refreshAnswers();
};
function draft(data) {
  return [
    data.scope === 'Дизайн-проект' ? 'Вячеслав, здравствуйте! Хочу обсудить дизайн-проект.' : 'Вячеслав, здравствуйте! Хочу обсудить ремонт.',
    data.area && data.kind + ', ' + data.area + ' м².',
    data.scope === 'Бесплатный замер' ? 'Хочу записаться на бесплатный замер.' : data.area && data.scope,
    data.estimate && 'Ориентир за работы без материалов — ' + data.estimate,
    data.repairType && 'Тип ремонта — ' + data.repairType,
    data.start && 'Начало работ — ' + data.start,
    data.interior && 'Примеры отделки — ' + data.interior,
    data.note.trim(),
    data.client.trim() + ', ' + data.phone
  ].filter(Boolean).join('\n');
}
copyButton.onclick = async () => {
  try {
    await navigator.clipboard.writeText(output.textContent);
    copyButton.textContent = 'Скопировано';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(output);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    copyButton.textContent = 'Выберите «Копировать»';
  }
};
function confirmRequest(target, message) {
  const icon = document.querySelector('.stage-check').cloneNode(true);
  icon.setAttribute('class','sent-check');
  target.replaceChildren(icon, message);
}
async function sendRequest(data) {
    const response = await fetch('/.netlify/functions/request', {
      method:'POST', body:new URLSearchParams(data), signal:AbortSignal.timeout(14000)
    });
    if (!response.ok || (await response.json()).accepted !== true) throw new Error('Request failed');
}

form.onsubmit = async event => {
  event.preventDefault();
  if (submit.disabled || submit.hidden) return;
  if (!checkPhone(true) || !form.reportValidity()) return;
  const data = new FormData(form);
  if (flow === 'design') data.set('scope', 'Дизайн-проект');
  if (flow === 'estimate' && timing.value) data.set('start', timing.value);
  data.delete('preferredStart');
  if (preview) {
    output.textContent = draft(Object.fromEntries(data));
    copyButton.hidden = false;
    return;
  }
  submit.disabled = true;
  back.disabled = true;
  output.textContent = 'Отправляем заявку…';
  try {
    await sendRequest(data);
    contacts.hidden = true;
    submit.hidden = back.hidden = true;
    recap.replaceChildren();
    document.querySelector("#choice").textContent = "";
    confirmRequest(output, 'Спасибо! Заявка отправлена. Вячеслав свяжется с вами по указанному номеру.');
    form.reset();
    flow = 'standard';
    for (const name of ['interior','repairType','estimate']) form.elements[name].value = '';
    document.querySelector('.meter strong').textContent = 'Готово';
    meter.hidden = true;
    output.tabIndex = -1;
    output.focus();
    phone.setCustomValidity('');
  } catch {
    output.textContent = 'Не удалось подтвердить отправку. Ответы сохранены в форме. Повторите попытку или позвоните Вячеславу.';
  } finally {
    submit.disabled = false;
    back.disabled = false;
  }
};

document.querySelectorAll('.services a').forEach(link => {
  link.addEventListener('click', () => {
    if (link.hasAttribute('data-design')) return resetFlow('design');
    resetFlow();
    const kind = link.dataset.kind;
    if (kind !== 'Квартира') form.elements.kind.value = kind === 'Коммерция' ? 'Коммерческое помещение' : kind;
    form.elements.scope.value = 'Ремонт под ключ';
    refreshAnswers();
  });
});
document.querySelectorAll('[data-call]').forEach(link => {
  link.onclick = () => resetFlow('call');
});

const measurement = document.querySelector('#measurement');
const bookingForm = measurement.querySelector('form');
const bookingResult = measurement.querySelector('output');
const bookingButton = bookingForm.querySelector('[type=submit]');
let bookingProject = '';
document.querySelectorAll('[data-measure]').forEach(button => button.addEventListener('click', () => {
  bookingProject = button.closest('.brief') ? projects[project].type : '';
  measurement.showModal();
  measurement.scrollTop = 0;
}));
measurement.querySelector('.close').onclick = () => measurement.close();
measurement.addEventListener('click', event => {
  if (event.target !== measurement) return;
  const box = measurement.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) measurement.close();
});
measurement.onclose = () => {
  if (bookingForm.hidden) {
    bookingForm.hidden = false;
    bookingResult.textContent = '';
  }
};
bookingForm.oninput = () => {
  bookingForm.elements.phone.setCustomValidity('');
  bookingResult.textContent = '';
};
if (preview) bookingButton.textContent = 'Создать черновик';
bookingForm.onsubmit = async event => {
  event.preventDefault();
  if (bookingButton.disabled) return;
  const number = bookingForm.elements.phone;
  if (!validPhone(number.value)) {
    number.setCustomValidity('Проверьте номер. Например, +7 928 123-45-67.');
    number.reportValidity();
    return;
  }
  const data = new FormData(bookingForm);
  if (bookingProject) data.set('interior', bookingProject);
  if (preview) {
    bookingResult.textContent = 'Черновик. Отправка отключена.\n' + draft(Object.fromEntries(data));
    bookingResult.scrollIntoView({block:'nearest'});
    return;
  }
  bookingButton.disabled = true;
  bookingResult.textContent = 'Отправляем заявку…';
  try {
    await sendRequest(data);
    bookingForm.reset();
    bookingForm.hidden = true;
    confirmRequest(bookingResult, 'Спасибо! Мы перезвоним и согласуем время бесплатного замера.');
    if (measurement.open) measurement.querySelector('.close').focus();
  } catch {
    bookingResult.textContent = 'Не удалось подтвердить отправку. Повторите попытку или позвоните по номеру ' + settings.phone + '.';
  } finally {
    bookingButton.disabled = false;
  }
};
const calc = document.querySelector('#calculator');
const metres = calc.querySelector('#metres');
const slider = document.querySelector('#area-slider');
slider.oninput = () => {
  metres.value = slider.value;
  calculate();
};
const money = n => Math.round(n).toLocaleString('ru-RU') + ' ₽';
const kindSelect = calc.querySelector('#calc-kind');
const preparation = {
  'Новостройка': 'Подготовка стен и пола под отделку',
  'Вторичное жильё': 'Демонтаж старой отделки и подготовка поверхностей',
  'Частный дом': 'Подготовка поверхностей на каждом этаже',
  'Коммерческое помещение': 'Подготовка помещения под рабочие зоны'
};
for (const input of form.elements.kind) kindSelect.add(new Option(input.value, input.value));
const repairTypes = calc.querySelector('#repair-types');
const selectedRepair = () => settings.repairs[repairTypes.querySelector('input:checked').value];
settings.repairs.forEach((repair, index) => {
  const label = document.createElement('label');
  const radio = document.createElement('input');
  radio.type = 'radio';
  radio.name = 'repair';
  radio.value = index;
  radio.checked = repair.name === 'Комфорт';
  const title = document.createElement('strong');
  title.textContent = repair.name;
  const description = document.createElement('small');
  description.textContent = repair.description;
  label.append(radio, title, description);
  repairTypes.append(label);
});
repairTypes.onchange = calculate;
kindSelect.onchange = calculate;
function calculate() {
  const area = metres.valueAsNumber;
  const valid = metres.validity.valid && area > 0;
  if (valid) {
    if (document.activeElement !== slider || area > Number(slider.max)) slider.max = Math.max(300, Math.ceil(area/100)*100);
    slider.value = area;
    document.querySelector('#area-limit').textContent = slider.max + ' м²';
  }
  calc.querySelector('#use-area').disabled = !valid;
  const kind = kindSelect.value;
  const repair = selectedRepair();
  const total = calc.querySelector('#total');
  const estimate = valid ? money(area * repair.min) + ' – ' + money(area * repair.max) : 'Введите площадь от 1 до 10 000 м²';
  if (total.textContent !== estimate) {
    total.textContent = estimate;
    if (calc.open && !slider.matches(':active') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      total.animate([{opacity:.55,transform:'translateY(3px)'},{opacity:1,transform:'none'}], {duration:180});
    }
  }
  calc.querySelector('#price-note').textContent = repair.name + ' · ' + money(repair.min) + ' – ' + money(repair.max) + ' за м²';
  const works = [preparation[kind], ...repair.works, 'Установка сантехники и освещения'];
  calc.querySelector('#repair-works').replaceChildren(...works.map(work => {
    const li = document.createElement('li');
    li.textContent = work;
    return li;
  }));
  calc.querySelector('#formula').textContent = kind === 'Вторичное жильё'
    ? 'Объём и стоимость демонтажа уточним после осмотра. Отдельная надбавка в расчёт не включена.'
    : 'Стоимость зависит от площади, состояния объекта и сложности работ.';
}
metres.oninput = calculate;
function openCalculator() {
  metres.value = form.elements.area.value || '60';
  kindSelect.value = form.elements.kind.value || 'Новостройка';
  const name = form.elements.repairType.value || 'Комфорт';
  repairTypes.querySelectorAll('input').forEach(input => input.checked = settings.repairs[input.value].name === name);
  calc.querySelector('details').open = false;
  calculate();
  calc.showModal();
  calc.scrollTop = 0;
}
document.querySelectorAll('[data-calc]').forEach(button => button.onclick = openCalculator);
calc.querySelector('.close').onclick = () => calc.close();
calc.querySelector('#use-area').onclick = () => {
  calc.close();
  if (flow !== 'estimate') resetFlow('estimate');
  form.elements.area.value = metres.value;
  form.elements.kind.value = kindSelect.value;
  form.elements.scope.value = 'Ремонт под ключ';
  form.elements.repairType.value = selectedRepair().name;
  form.elements.estimate.value = calc.querySelector('#total').textContent;
  renderStep(steps.length - 1, false);
  document.querySelector('#request').scrollIntoView();
  contacts.querySelector('legend').focus({preventScroll:true});
};

const report = document.querySelector('#report');
document.querySelector('#show-report').onclick = () => report.showModal();
report.querySelector('.close').onclick = () => report.close();

// Mirror the open guarantee on the illustrative contract.
const promises = [...document.querySelectorAll('.promises details')];
const clauses = document.querySelector('.clauses');
function highlightClause() {
  const active = promises.findIndex(item => item.open);
  clauses.classList.toggle('highlighted', active >= 0);
  if (active >= 0) clauses.style.setProperty('--row', active);
}
promises.forEach(item => item.addEventListener('toggle', highlightClause));
highlightClause();

// Count only visible time. Store no contact details or gift preference.
(() => {
  const dialog = document.querySelector('#measure-offer');
  const booking = document.querySelector('#measure-form');
  const result = dialog.querySelector('output');
  const button = booking.querySelector('[type=submit]');
  const number = booking.elements.phone;
  const key = 'etalon.measure.shown';
  let remaining = 60000;
  let sawProjects = false;
  const projectsObserver = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) {
      sawProjects = true;
      projectsObserver.disconnect();
      if (remaining === 0 && !document.hidden) schedule();
    }
  });
  projectsObserver.observe(document.querySelector('.album'));
  let started;
  let timer;
  let finished = false;
  try { finished = sessionStorage.getItem(key) === '1'; } catch {}
  function finish() {
    clearTimeout(timer);
    finished = true;
    try { sessionStorage.setItem(key, '1'); } catch {}
  }
  function schedule() {
    clearTimeout(timer);
    if (finished || document.hidden) return;
    clearTimeout(timer);
    started = performance.now();
    timer = setTimeout(() => {
      if (finished || document.hidden) return;
      remaining = 0;
      if (!sawProjects) return;
      if (document.querySelector('dialog[open]') || nav.classList.contains('open')) {
        remaining = 3000;
        schedule();
        return;
      }
      if (form.contains(document.activeElement) || phone.value || form.elements.client.value) {
        finish();
        return;
      }
      dialog.showModal();
      finish();
    }, remaining);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      clearTimeout(timer);
      if (started !== undefined) remaining = Math.max(0, remaining - (performance.now() - started));
    } else schedule();
  });
  form.addEventListener('input', finish, {once:true});
  form.addEventListener('submit', finish, {once:true});
  document.addEventListener('click', event => {
    if (event.target.closest('a[href="#request"], a[href^="tel:"], [data-measure], #use-area, #request form button')) finish();
  });
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
  booking.oninput = () => {
    result.textContent = '';
    number.setCustomValidity('');
  };
  if (preview) button.textContent = 'Создать черновик';
  booking.onsubmit = async event => {
    event.preventDefault();
    if (button.disabled) return;
    if (!validPhone(number.value)) {
      number.setCustomValidity('Проверьте номер. Например, +7 928 123-45-67.');
      number.reportValidity();
      return;
    }
    const data = new FormData(booking);
    const gift = data.get('gift');
    data.delete('gift');
    data.set('scope', 'Бесплатный замер');
    data.set('note', 'Подарок на выбор — ' + gift);
    if (preview) {
      result.textContent = 'Черновик. Отправка отключена.\nБесплатный замер · ' + gift +
        '\n' + data.get('client').trim() + ', ' + data.get('phone');
      result.scrollIntoView({block:'nearest'});
      return;
    }
    button.disabled = true;
    result.textContent = 'Отправляем заявку…';
    try {
      await sendRequest(data);
      booking.hidden = true;
      document.querySelector('#offer-title').textContent = 'Заявка на замер отправлена';
      document.querySelector('#offer-info').textContent = 'Ваш выбор — ' + gift + '.';
      confirmRequest(result, 'Спасибо! Мы перезвоним, чтобы согласовать время замера.');
      booking.reset();
      dialog.querySelector('.close').focus();
    } catch {
      result.textContent = 'Не удалось подтвердить отправку. Данные остались в форме. Позвоните нам по номеру ' + settings.phone + '.';
      result.scrollIntoView({block:'nearest'});
    } finally {
      button.disabled = false;
    }
  };
  schedule();
})();

// Проигрываем цепочку этапов один раз, когда начало списка попадает в кадр.
(() => {
  const stages = document.querySelector('.process ol');
  if (!stages || !('IntersectionObserver' in window) ||
      matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const section = stages.closest('.process');
  [...stages.children].forEach((stage, index) => stage.style.setProperty('--step', index));
  section.classList.add('is-waiting');
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    section.classList.replace('is-waiting', 'is-playing');
  }, { threshold: 0.25 });
  observer.observe(stages);
})();

// Only animate an entrance once the section is actually in view.
(() => {
  if (!('IntersectionObserver' in window) || reducedMotion.matches) return;
  const facts = document.querySelector('.facts');
  const contract = document.querySelector('.contract-art');
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting || entry.intersectionRatio < .35) continue;
      observer.unobserve(entry.target);
      if (reducedMotion.matches) continue;
      if (entry.target === contract) {
        contract.classList.add('signing');
        continue;
      }
      const counters = [...facts.querySelectorAll('strong')].map(el => {
        const text = el.textContent;
        el.setAttribute('aria-label',text);
        el.style.minWidth = el.offsetWidth + 'px';
        return {el,text,limit:parseInt(text,10)};
      });
      const start = performance.now();
      function tick(now) {
        const t = reducedMotion.matches ? 1 : Math.min(1, Math.max(0,(now-start)/1650));
        for (const {el,text,limit} of counters) {
          const n = Math.floor(limit * (1 - (1-t)**2));
          const nextText = text.endsWith(' лет')
            ? n + (n === 1 ? ' год' : n >= 2 && n <= 4 ? ' года' : ' лет')
            : text.replace(/[0-9]+/,n);
          if (el.textContent !== nextText) el.textContent = nextText;
          if (t === 1) el.style.minWidth = '';
        }
        if (t < 1) requestAnimationFrame(tick);
      }
      tick(start);
    }
  }, {threshold:.35});
  observer.observe(facts);
  observer.observe(contract);
})();
