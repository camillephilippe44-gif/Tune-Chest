/* iPhone : pas de zoom automatique quand on touche un champ de texte (le zoom à deux doigts reste possible) */
(function(){const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);if(!ios)return;const m=document.querySelector('meta[name=viewport]');if(m)m.setAttribute("content","width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover")})();

/* (amis : déplacé dans js/features/friends/friends.js) */

document.addEventListener("click",e=>{const sc=e.target.closest('[id^="p4_"]');if(!sc||e.target.closest(".abcsw"))return;const card=sc.closest(".card");const b=card&&card.querySelector('[data-ra="pv"]');if(b)b.click()});
