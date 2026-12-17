const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const scenes = [
  ['office', 'Office', 'Go2', 9],
  ['chairs', 'Chairs', 'Go2', 14],
  ['plant', 'Plant', 'Go2', 44],
  ['towers', 'PC tower', 'Go2', 39]
];
let selected = 0;
const panel = $('#comparison'), split = $('#split');
const dialog = $('dialog'), zoom = $('#zoom');
const video = $('video');
const sceneButtons = scenes.map(([key,name,dataset],i) => {
  const b = document.createElement('button');
  b.innerHTML = '<img alt="" src="assets/'+key+'-relit.webp"><span>'+name+'<small>'+dataset+'</small></span>';
  b.onclick = () => { selected=i; update(); };
  $('#scenes').append(b);
  return b;
});
function update() {
  const [key,title,dataset,frame] = scenes[selected];
  sceneButtons.forEach((b,i) => b.setAttribute('aria-pressed', i === selected));
  const path='assets/'+key+'-';
  $('#before').src=path+'input.webp';
  $('#after').src=path+'relit.webp';
  $('#before').alt=title+' in low light';
  $('#after').alt=title+' · Relit';
  $('#caption').textContent=dataset+' · Frame '+frame+' — Drag to compare the original frame with the same frame plus light rendered from the Gaussian map (0.75×).';
  setSplit();
}
update();
function setSplit() {
  panel.style.setProperty('--split', split.value+'%');
  split.setAttribute('aria-valuetext', split.value + '% input');
  const leftWidth = panel.clientWidth * Number(split.value) / 100;
  $('.left').style.visibility = leftWidth < $('.left').offsetWidth + 24 ? 'hidden' : 'visible';
  $('.right').style.visibility = panel.clientWidth-leftWidth < $('.right').offsetWidth+24 ? 'hidden' : 'visible';
}
split.oninput = setSplit;
new ResizeObserver(setSplit).observe(panel);
$('#expand').onclick = () => {
  const image = $('#after');
  panel.style.setProperty('--ratio',image.naturalWidth/image.naturalHeight || 1);
  const space = document.createElement('div');
  space.id = 'space';
  space.style.height = panel.clientHeight+'px';
  panel.before(space);
  zoom.append(panel);
  dialog.showModal();
  split.focus();
};
$('.diagram').onclick = () => {
  const diagram = $('.diagram img').cloneNode();
  diagram.loading = 'eager';
  zoom.classList.add('diagram-zoom');
  zoom.append(diagram);
  dialog.showModal();
};
$('#close').onclick = () => dialog.close();
dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
dialog.onclose = () => {
  if (zoom.contains(panel)) {
    $('#space').replaceWith(panel);
    $('#expand').focus({preventScroll:true});
  }
  zoom.classList.remove('diagram-zoom');
  zoom.replaceChildren();
};
$('#watch').onclick = () => { video.play().catch(() => video.controls = true); };
function toggleMenu(show) {
  $('nav').classList.toggle('open', show);
  $('#menu').setAttribute('aria-expanded',show);
}
$('#menu').onclick = () => toggleMenu(!$('nav').classList.contains('open'));
document.addEventListener('click', e => { if (!e.target.closest('#menu')) toggleMenu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') toggleMenu(false); });
const navLinks = $$('nav a');
function currentSection() {
  let active = navLinks.filter(a => $(a.hash).getBoundingClientRect().top < Math.min(innerHeight*.32,120)).pop();
  if (innerHeight+scrollY>=document.documentElement.scrollHeight-2) active = navLinks.at(-1);
  navLinks.forEach(a => a === active ? a.setAttribute('aria-current','location') : a.removeAttribute('aria-current'));
}
addEventListener('scroll',currentSection,{passive:true});
addEventListener('resize',currentSection);
currentSection();
