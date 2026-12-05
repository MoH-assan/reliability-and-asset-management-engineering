(() => {
  const route = location.hash.slice(1);
  const {week, stem} = document.body.dataset;
  const slide = route.match(/^slide-([1-9]\d*)$/);
  if (slide) {
    location.replace('../Slides/'+stem+'.pdf#page='+slide[1]);
    return;
  }
  if (week==='1' && /^notes(?:-\d+)?$/.test(route)) {
    location.replace('../Slides/01_Quality_Lecture_Notes.pdf');
    return;
  }
  if (week==='2') {
    const target = /^lab-/.test(route) ? '#'+route : '';
    location.replace('reliability-activities.html'+target);
    return;
  }
  location.replace(week==='1' && route==='lab-brake-case' ? 'brake-costs.html' : 'index.html');
})();
