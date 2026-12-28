// Keep the same navigation and keyboard behaviour on every page.
(() => {
 const toggle = document.querySelector('.menuToggle');
 const menu = document.querySelector('#navigation');
 const close = () => toggle.setAttribute('aria-expanded', 'false');
 toggle.addEventListener('click', () => {
   toggle.setAttribute('aria-expanded', toggle.getAttribute('aria-expanded') !== 'true');
 });
 document.addEventListener('click', e => {
   if (!toggle.contains(e.target)) close();
 });
 document.addEventListener('focusin', e => {
   if (!menu.contains(e.target) && e.target !== toggle) close();
 });
 document.addEventListener('keydown', e => {
   if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
     close();
     toggle.focus();
   }
 });
 matchMedia('(max-width: 960px)').addEventListener('change', close);
})();
