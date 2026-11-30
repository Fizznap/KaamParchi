const paths = {
 receipt:'M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2z M8 7h8 M8 11h8 M8 15h4',
 work:'M3 7h18v13H3z M8 7V4h8v3 M3 12h18 M10 12v2h4v-2',
 history:'M3 10a9 9 0 1 1 1 7 M3 4v6h6 M12 7v5l3 2',
 globe:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M3 12h18 M12 3c5 5 5 13 0 18-5-5-5-13 0-18',
 mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 1 1-6 0z M5 11v1a7 7 0 0 0 14 0v-1 M12 19v3 M9 22h6',
 conversation:'M3 4h14v10H8l-4 3v-3H3z M9 18h7l4 3v-4h1V8',
 speech:'M3 5h18v12H9l-5 4v-4H3z M8 10h8',
 switch:'M3 8h16l-3-3 M21 16H5l3 3',volume:'M3 9h4l5-4v14l-5-4H3z M16 8c3 2 3 6 0 8 M19 5c5 4 5 10 0 14',
 settings:'M3 7h8m5 0h5 M3 17h3m5 0h10 M11 4h5v6h-5z M6 14h5v6H6z',
 tools:'M14 5a5 5 0 0 0-6 6l-5 5a2 2 0 0 0 3 3l6-6a5 5 0 0 0 6-6l-3 3-3-3 3-3',
 play:'M8 4l11 8-11 8z',close:'M5 5l14 14 M19 5L5 19',stop:'M6 6h12v12H6z'
};
export function icon(name){return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+(paths[name]||'')+'"/></svg>';}
export function paintIcons(){document.querySelectorAll('[data-i]').forEach(e=>e.innerHTML=icon(e.dataset.i));}

