const dialog = document.querySelector('#courses-dialog');
const search = document.querySelector('#course-search');
const statusLine = document.querySelector('.search-status');
const empty = document.querySelector('.empty');
const mobileMenu = document.querySelector('.mobile-nav');
const reader = dialog.querySelector('.reader-page');
const baseTitle = document.title;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
let opener = null;
let lastCourse = null;

function normalize(text) {
  return text.toLocaleLowerCase('ru').replaceAll('ё', 'е').replaceAll('1c', '1с').trim();
}

const topics = [...document.querySelectorAll('.program')].map(program => {
  const summary = program.querySelector('.card');
  const title = summary.querySelector('.card-title').textContent;
  const count = summary.querySelector('.card-count');
  const courses = [...program.querySelectorAll('.course')].map(element => ({
    element,
    hash: '#' + element.id,
    title: element.querySelector('.course-name').textContent,
    time: element.querySelector('.duration').textContent,
    keywords: normalize([title, element.querySelector('.course-name').textContent,
      element.querySelector('.course-lead').textContent, element.querySelector('.curriculum').textContent].join(' '))
  }));
  return {program, summary, title, count, courses, hash: '#dir-' + program.id.slice(10),
    intro: summary.querySelector('.card-desc').textContent, image: summary.querySelector('img')};
});

function courseCount(n) {
  return n + ' ' + ({one:'курс', few:'курса', many:'курсов'}[new Intl.PluralRules('ru').select(n)] || 'курса');
}

function filterCourses() {
  const words = normalize(search.value).split(/\s+/).filter(Boolean);
  let found = 0;
  for (const topic of topics) {
    let matches = 0;
    for (const c of topic.courses) {
      c.element.hidden = !words.every(w => c.keywords.includes(w));
      if (!c.element.hidden) matches++;
    }
    topic.program.hidden = !matches;
    topic.count.textContent = courseCount(matches);
    found += matches;
  }
  empty.hidden = found > 0;
  statusLine.textContent = words.length && found ? 'Найдено: ' + courseCount(found) : '';
}

function element(tag, cls, label) {
  const node = document.createElement(tag);
  node.className = cls;
  if (label) node.textContent = label;
  return node;
}

function renderRoute() {
  const hash = location.hash;
  const topic = topics.find(t => t.hash === hash || t.courses.some(c => c.hash === hash));
  if (!topic) {
    document.title = baseTitle;
    if (dialog.open) dialog.close();
    return;
  }
  const course = topic.courses.find(c => c.hash === hash);
  const title = course ? course.title : topic.title;
  document.title = title + ' — Учебный центр «Перспектива»';
  const panel = element('div', course ? 'reader-view sheet' : 'reader-view index-view');
  const back = dialog.querySelector('.reader-back');
  back.querySelector('span').textContent = course ? 'К списку курсов' : 'К направлениям';
  back.dataset.topic = course ? topic.hash : '';
  const heading = element('h2', 'reader-title', title);
  heading.id = 'dialog-title';
  heading.tabIndex = -1;
  if (course) {
    lastCourse = course.hash;
    const head = element('header', 'sheet-head');
    head.append(element('p','section-name', topic.title), heading);
    const text = course.element.querySelector('.course-body').cloneNode(true);
    head.append(text.querySelector('.course-lead'));
    const aside = text.querySelector('.enrol');
    const price = aside.querySelector('.fee strong').textContent;
    const quick = element('div','quick-facts');
    quick.append(element('span','',course.time));
    if (price.includes('₽')) quick.append(element('span','',price));
    const contact = element('a','quick-ask','Запись на курс');
    contact.href = aside.querySelector('.button').href;
    quick.append(contact);
    head.append(quick);
    if (price.includes('₽')) aside.append(element('p','tariff-note','Цена по материалам центра на 9 декабря 2026 года. Даты и условия уточняйте при записи.'));
    panel.append(head, text);
  } else {
    const items = topic.courses.filter(c => !c.element.hidden);
    const header = element('header','index-head');
    const intro = element('div','index-intro');
    intro.append(element('p','section-name',courseCount(items.length)),heading,element('p','index-description',topic.intro));
    const img = topic.image.cloneNode();
    img.loading = 'eager';
    img.alt = '';
    header.append(intro, img);
    const nav = element('nav','course-index');
    nav.setAttribute('aria-label', 'Курсы направления');
    for (const c of items) {
      const a = element('a','course-entry');
      a.href = c.hash;
      a.append(element('span','entry-title',c.title),element('span','entry-time',c.time));
      a.append(c.element.querySelector('summary .icon').cloneNode(true));
      nav.append(a);
    }
    panel.append(header, nav);
  }
  reader.replaceChildren(panel);
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  const previous = !course && lastCourse && [...panel.querySelectorAll('.course-entry')].find(a => a.hash === lastCourse);
  (previous || heading).focus({preventScroll:true});
  if (previous) previous.scrollIntoView({block:'nearest',behavior:'instant'});
}

function go(hash) {
  if (location.hash === hash) return;
  const depth = dialog.open ? history.state?.readerDepth || 0 : 0;
  const fromLanding = !dialog.open || history.state?.fromLanding === true;
  history.pushState({readerDepth:depth + 1, previous:location.hash, fromLanding}, '', hash);
  renderRoute();
}

function closeReader() {
  const depth = history.state?.readerDepth || 0;
  if (depth && history.state?.fromLanding) {
    history.go(-depth);
  } else {
    history.replaceState(null,'','#programs');
    renderRoute();
    document.querySelector('#programs').scrollIntoView({behavior:'instant'});
  }
}

if (typeof dialog.showModal === 'function') {
  for (const topic of topics) {
    topic.summary.setAttribute('aria-haspopup','dialog');
    topic.summary.addEventListener('click', e => {
      e.preventDefault();
      opener = topic.summary;
      lastCourse = null;
      const visible = topic.courses.filter(c => !c.element.hidden);
      go(visible.length === 1 ? visible[0].hash : topic.hash);
    });
  }
  document.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return;
    const a = e.target.closest('a[href^="#kurs-"]');
    if (!a) return;
    e.preventDefault();
    if (!dialog.open) opener = a;
    go(a.hash);
  });
  dialog.querySelector('.close').addEventListener('click', closeReader);
  dialog.querySelector('.reader-back').addEventListener('click', e => {
    const topicHash = e.currentTarget.dataset.topic;
    if (!topicHash) return closeReader();
    if (history.state?.previous === topicHash) return history.back();
    history.replaceState(history.state, '', topicHash);
    renderRoute();
  });
  dialog.addEventListener('cancel', e => { e.preventDefault(); closeReader(); });
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeReader();
  });
  dialog.addEventListener('close', () => { opener?.focus({preventScroll:true}); lastCourse = null; });
  window.addEventListener('hashchange', renderRoute);
  renderRoute();
}

document.querySelector('.search').hidden = false;
search.addEventListener('input', filterCourses);
document.querySelector('#reset-search').addEventListener('click', () => {
  search.value = '';
  filterCourses();
  search.focus();
});
mobileMenu.addEventListener('click', e => { if (e.target.closest('a')) mobileMenu.open = false; });
document.addEventListener('click', e => { if (!mobileMenu.contains(e.target)) mobileMenu.open = false; });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && mobileMenu.open) {
    mobileMenu.open = false;
    mobileMenu.querySelector('summary').focus();
  }
});

const schedule = document.querySelector('.schedule');
const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Yekaterinburg',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
for (const group of schedule.querySelectorAll('.date-group')) group.hidden = group.dataset.day < today;
schedule.hidden = !schedule.querySelector('.date-group:not([hidden])');

function setupGallery() {
  const art = document.querySelector('.hero-art');
  const scenes = [...art.querySelectorAll('.scene')];
  const controls = art.querySelector('.scene-dock');
  const play = controls.querySelector('.play');
  const meter = [...controls.querySelectorAll('.scene-meter i')];
  let index = 0, timer = 0, onScreen = true, paused = reduceMotion.matches;
  controls.hidden = false;
  function scheduleNext() {
    clearTimeout(timer);
    const running = !paused && onScreen && !document.hidden && !dialog.open;
    art.classList.toggle('running', running);
    play.classList.toggle('paused', paused);
    play.setAttribute('aria-label', paused ? 'Включить смену иллюстраций' : 'Приостановить смену иллюстраций');
    if (running) timer = setTimeout(() => select(index + 1), 8000);
  }
  function select(i) {
    index = (i + scenes.length) % scenes.length;
    scenes.forEach((s,n) => {
      s.classList.toggle('current',n === index);
      s.setAttribute('aria-hidden', String(n !== index));
      meter[n].classList.toggle('selected', n === index);
    });
    controls.querySelector('.scene-label').textContent = scenes[index].dataset.label;
    scheduleNext();
  }
  function step(n) { paused = true; select(index+n); }
  controls.querySelector('.next').addEventListener('click', () => step(1));
  controls.querySelector('.prev').addEventListener('click', () => step(-1));
  play.addEventListener('click', () => { paused = !paused; scheduleNext(); });
  reduceMotion.addEventListener('change', () => { paused = reduceMotion.matches; scheduleNext(); });
  document.addEventListener('visibilitychange', scheduleNext);
  new MutationObserver(scheduleNext).observe(dialog, {attributes:true, attributeFilter:['open']});
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => {
    onScreen = e.isIntersecting; scheduleNext();
  }).observe(art);
  select(0);
}
setupGallery();

if ('IntersectionObserver' in window && !reduceMotion.matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('entered');
        observer.unobserve(entry.target);
      }
    }
  }, {threshold:.12});
  for (const topic of topics) observer.observe(topic.program);
}
