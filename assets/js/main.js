const navToggle = document.querySelector('[data-nav-toggle]');
const navMenu = document.querySelector('[data-nav-menu]');

if (navToggle && navMenu) {
  navToggle.addEventListener('click', () => {
    const isHidden = navMenu.classList.toggle('hidden');
    navToggle.setAttribute('aria-expanded', isHidden ? 'false' : 'true');
  });
}
