(function(){var r=[].slice.call(document.querySelectorAll('.rv'));
if(!('IntersectionObserver' in window)){r.forEach(function(e){e.classList.add('in')});return}
var o=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');o.unobserve(e.target)}})},{threshold:.12});r.forEach(function(e){o.observe(e)})})();
