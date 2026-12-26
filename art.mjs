// Original editable sample illustration. All label artwork is embedded at build time.
export const shoe = (
  color,
) => `<svg xmlns="http://www.w3.org/2000/svg" width="880" height="480" viewBox="0 0 440 240">
<defs>
 <linearGradient id="l" x2=".28" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#d5dded"/></linearGradient>
 <linearGradient id="b" x2=".4" y2="1"><stop stop-color="${color}"/><stop offset="1" stop-color="#0e2592"/></linearGradient>
 <pattern id="m" width="6" height="5" patternUnits="userSpaceOnUse"><path d="M1 1h2m1 3h2" stroke="#8291aa" stroke-width="1.25"/></pattern>
</defs>
<g transform="rotate(-7 200 130)" stroke="#132343" stroke-linejoin="round" stroke-linecap="round">
 <path fill="#101932" d="M21 162l12-27 252 6 127 14 2 22-12 9-27 10-13 9-19 2-4-4-12 7-21 1-3-5-7 6-16 1-6-4-7 5h-20l-5-5-7 5-18-1-5-6-6 4-23-4-10-10-35-5-14 3-7 5-23-1-4-5-7 4-19-2-2-5-5 3-22-5-4-5-12-3Z"/>
 <path fill="#17264b" d="M39 78L23 47l8-5 20 25zm42-15q20 23 61 10l32-43 20 4 25 36-124 37z" stroke-width="3"/>
 <path fill="url(#l)" stroke-width="3" d="M24 153q6-19 6-39l10-53q6-17 19-16 12 0 24 11 22 29 71 8l15-33q9-11 20-4l32 32 91 56q33 15 69 21 29 5 35 26l-15 17-205 11z"/>
 <path fill="url(#m)" stroke="none" d="M41 88l91 5 41-15 106 34 119 35-5 22-216 8-144-31z"/>
 <path fill="url(#b)" d="M40 77l42 19 45 4 72 61-30 6-59-33-83 8 4-25z" stroke-width="2.4"/>
 <path fill="#fcfdff" stroke-width="2.4" d="M33 95l13-32 19 15q30 23 73 9l21-20 23 15-46 33-56-2z"/>
 <path fill="url(#l)" stroke-width="2.5" d="M28 142l7-21 32-19 34 7 63 51-16 15-53-37-22-5-28 15z"/>
 <path fill="none" d="M32 138l40-29 26 6 59 47m-37-50l39-31 16 5" stroke-dasharray="3 4"/>
 <path fill="#f3f6fc" d="M80 107L44 83l6-18 17 13 52 15zM94 150l40-49 61-35 86 43-3 15-48-7-65 48-38-2 60-57-26 7-34 40z" stroke-width="2"/>
 <path fill="url(#b)" stroke-width="2" d="M115 154l31-44 54-22 33 8-53 21-40 39zm46 7 51-46 45-9 13 9-47 20-24 29z"/>
 <path fill="#fdfefe" d="M204 165l54-50 30 5-8 9-12 2-26 34z" stroke-width="2"/>
 <path fill="#0c1e49" d="M183 48l10-16 29 28 72 48 10 5 10 14-50-8-84-50z"/>
 <path fill="url(#l)" d="M160 66l12-21 33 11 101 65-10 12-36-14-19-2-14-14-18-5-11-14-22-2z" stroke-width="2"/>
 <g fill="#132343">${[0, 1, 2, 3, 4].map((i) => '<circle cx="' + (184 + i * 21) + '" cy="' + (69 + i * 12) + '" r="5"/>').join("")}</g>
 <g fill="white" stroke-width="2">${[0, 1, 2, 3, 4].map((i) => '<path transform="translate(' + (182 + i * 21) + " " + (68 + i * 12) + ')" d="M0 0l17-17q11-6 21 2l-5 5-9-1L6 4Z"/>').join("")}</g>
 <path fill="url(#l)" d="M286 161q31-31 70-28l31 4q26 6 29 24l-60 12z" stroke-width="2.3"/>
 <path fill="none" d="M302 157q33-27 93-13" stroke-dasharray="4 4"/>
 <path fill="url(#b)" stroke-width="2" d="M312 165l42-4 36-9 16-6 12 12-40 20zM30 133l51 3 35 17-13 15-80-17z"/>
 <path fill="url(#l)" stroke-width="3.3" d="M18 146q-1-10 15-9l74 10 66 8 106 6q111 8 135-10 10-2 9 10l-11 18q-54 30-140 28l-61-4q-42-15-97-11l-57-4q-42-11-39-42Z"/>
 <path fill="#fff" stroke-width="1.7" d="M19 150l106 10 78 9 98 3 63-2 54-11q-15 23-63 25l-91 4-44-4-60-6-71-1-64-11z"/>
 <path d="M24 153l29 6 68 4-20 10-74-7zM112 175l36-5 22 7zm64-3 61 5-24 6z" fill="#192953"/>
 <path fill="${color}" stroke-width="1.7" d="M25 168l90 11-27 6-51-7zm225 22q90 3 132-7-39 19-109 17z"/>
 <g stroke-width="2" fill="none"><path d="M185 197l12-11m2 14 10-11m16 14 8-12m-84-7-11 7m-6-7-12 7m-7-8-9 7M65 64l15 14 22 5m99 113 6-7"/></g>
</g></svg>`;
