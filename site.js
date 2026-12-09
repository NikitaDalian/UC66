const dialog = document.querySelector('#courses-dialog');
const programs = [...document.querySelectorAll('.program')];
const search = document.querySelector('#course-search');
const empty = document.querySelector('.empty');
const status = document.querySelector('.search-status');
const mobileMenu = document.querySelector('.mobile-nav');
let opener = null;

function normalize(text) {
  return text.toLocaleLowerCase('ru').replaceAll('ё', 'е').replaceAll('1c', '1с').trim();
}

const topics = programs.map(program => {
  const summary = program.querySelector('.card');
  const title = summary.querySelector('.card-title').textContent;
  const description = summary.querySelector('.card-desc').textContent;
  const count = summary.querySelector('.card-count');
  const courses = [...program.querySelectorAll('.course')].map(element => ({
    element,
    label: normalize(element.querySelector('.course-name').textContent)
  }));
  return { program, summary, title, description, count, originalCount: count.textContent, courses };
});

function courseCount(number) {
  const index = new Intl.PluralRules('ru').select(number);
  return number + ' ' + ({ one: 'курс', few: 'курса', many: 'курсов' }[index] || 'курса');
}

function filterCourses() {
  const words = normalize(search.value).split(/\s+/).filter(Boolean);
  let found = 0;
  for (const topic of topics) {
    let matches = 0;
    for (const course of topic.courses) {
      const haystack = normalize(topic.title) + ' ' + course.label;
      course.element.hidden = !words.every(word => haystack.includes(word));
      if (!course.element.hidden) matches++;
    }
    topic.program.hidden = !matches;
    topic.count.textContent = words.length ? courseCount(matches) : topic.originalCount;
    found += matches;
  }
  empty.hidden = found > 0;
  status.textContent = words.length && found ? 'В выборке ' + courseCount(found) : '';
}

function showTopic(topic) {
  opener = topic.summary;
  document.querySelector('#dialog-title').textContent = topic.title;
  dialog.querySelector('.dialog-count').textContent = topic.count.textContent;
  dialog.querySelector('.dialog-description').textContent = topic.description;
  const items = topic.courses.filter(course => !course.element.hidden).map(course => {
    const copy = course.element.cloneNode(true);
    copy.open = false;
    return copy;
  });
  if (items.length === 1) items[0].open = true;
  dialog.querySelector('.dialog-courses').replaceChildren(...items);
  dialog.showModal();
  dialog.scrollTop = 0;
  dialog.querySelector('.close').focus({ preventScroll: true });
}

if (typeof dialog.showModal === 'function') {
  for (const topic of topics) {
    topic.summary.setAttribute('aria-haspopup', 'dialog');
    topic.summary.addEventListener('click', event => {
      event.preventDefault();
      showTopic(topic);
    });
  }
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => opener?.focus({ preventScroll: true }));
}

document.querySelector('.search').hidden = false;
search.addEventListener('input', filterCourses);
document.querySelector('#reset-search').addEventListener('click', () => {
  search.value = '';
  filterCourses();
  search.focus();
});
mobileMenu.addEventListener('click', event => {
  if (event.target.closest('a')) mobileMenu.open = false;
});
document.addEventListener('click', event => {
  if (!mobileMenu.contains(event.target)) mobileMenu.open = false;
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && mobileMenu.open) {
    mobileMenu.open = false;
    mobileMenu.querySelector('summary').focus();
  }
});
