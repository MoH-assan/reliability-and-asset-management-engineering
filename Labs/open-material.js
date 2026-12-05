(() => {
  const {week, stem, activities} = document.body.dataset;
  const route = location.hash.slice(1);
  const slide = route.match(/^slide-([1-9]\d*)$/);
  if (slide) {
    location.replace('../Slides/'+stem+'.pdf#page='+slide[1]);
    return;
  }
  if (week==='1' && /^notes(?:-\d+)?$/.test(route)) {
    location.replace('../Slides/01_Quality_Lecture_Notes.pdf');
    return;
  }
  const lab = route==='lab-data' && week==='2' ? 'lab-edit' : route;
  location.replace(activities+(/^lab-[a-z0-9-]+$/.test(lab)?'#'+lab:''));
})();
