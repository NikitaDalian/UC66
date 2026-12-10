const mobileMenu = document.querySelector('.mobile-nav');
const contentsMenu = document.querySelector('.org-contents details');

document.addEventListener('click', event => {
  if (!mobileMenu.contains(event.target) || event.target.closest('a')) mobileMenu.open = false;
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && mobileMenu.open) {
    mobileMenu.open = false;
    mobileMenu.querySelector('summary').focus();
  }
});

if (contentsMenu) {
  const narrowScreen = matchMedia('(max-width: 780px)');
  function setContentsLayout() {
    contentsMenu.open = !narrowScreen.matches;
  }
  setContentsLayout();
  narrowScreen.addEventListener('change', setContentsLayout);
  contentsMenu.addEventListener('click', event => {
    if (narrowScreen.matches && event.target.closest('a')) contentsMenu.open = false;
  });
}
