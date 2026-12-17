/* Zelfgetekende stickers voor het Discord-dashboard, in de stijl van het GL-logo: donkere lijn, witte snijrand.
   vorm = de buitenkant (voor de witte rand en voor de lege plek op het stickervel), tek = de tekening. */
(() => {
  const INKT = '#140b24';
  const S = {
    // deurmat
    welkom: {
      vorm: '<path d="M14 42 102 32 108 80 20 90Z"/>',
      tek: `<path d="M14 42 102 32 108 80 20 90Z" fill="#d8954a"/><path d="M24 48 95 40 99 73 28 81Z" fill="#f0b56a" stroke-width="3"/>
        <path d="M14 52 8 53M16 64 9 65M18 76 11 77M105 42 111 41M106 54 113 53M108 66 114 65" stroke-width="4"/>
        <text x="62" y="72" transform="rotate(-6.5 62 62)" font-size="31" text-anchor="middle" fill="${INKT}" stroke="none">HOI</text>`,
    },
    // koffer
    afscheid: {
      vorm: '<rect x="16" y="40" width="88" height="60" rx="10"/><path d="M42 42V30q0-8 8-8h20q8 0 8 8v12Z"/>',
      tek: `<path d="M44 42V31q0-6 6-6h20q6 0 6 6v11" fill="none" stroke-width="9"/><path d="M44 42V31q0-6 6-6h20q6 0 6 6v11" fill="none" stroke="#c4a6ff" stroke-width="2.5"/>
        <rect x="16" y="40" width="88" height="60" rx="10" fill="#ff4fa3"/><path d="M30 41h12v58H30ZM78 41h12v58H78Z" fill="#b32268" stroke-width="3.5"/>
        <path d="M31 62h10v10H31ZM79 62h10v10H79Z" fill="#ffc94a" stroke-width="3"/><circle cx="60" cy="72" r="10" fill="#fff" stroke-width="3"/><path d="M55 73q5 5 10 0" fill="none" stroke-width="3"/><path d="M56 68v1M64 68v1" stroke-width="3.5"/>`,
    },
    // naambadge
    autorol: {
      vorm: '<path d="M36 10h14l10 18 10-18h14L70 40H50Z"/><rect x="26" y="36" width="68" height="68" rx="9"/>',
      tek: `<path d="M36 10h14l18 30H54Z" fill="#7a4be0"/><path d="M84 10H70L52 40h14Z" fill="#9a72ee"/><rect x="26" y="38" width="68" height="66" rx="9" fill="#fff"/>
        <path d="M26 62V47q0-9 9-9h50q9 0 9 9v15Z" fill="#ff4fa3"/><rect x="51" y="32" width="18" height="11" rx="3" fill="#c9c3d8" stroke-width="3.5"/>
        <text x="60" y="58" font-size="13" text-anchor="middle" fill="#fff" stroke="none">IK BEN</text><path d="M37 86q5-14 9-3t8-2 8 1 7-3 13 2" fill="none" stroke="#7a4be0" stroke-width="4.5"/>`,
    },
    // pet met embleem
    rolmenu: {
      vorm: '<path d="M18 72Q16 28 58 26Q98 26 98 68L112 78Q116 88 100 90L26 88Q16 86 18 72Z"/><circle cx="58" cy="24" r="6"/>',
      tek: `<path d="M18 74Q16 28 58 26Q98 26 98 70Z" fill="#4a9bf0"/><path d="M58 26Q40 44 40 73M58 26Q78 42 78 71" fill="none" stroke-width="3.5"/><path d="M62 70 98 66 112 78Q116 88 100 90L60 88Z" fill="#2f74bd"/><path d="M18 73 62 70 60 88 26 88Q17 86 18 73Z" fill="#4a9bf0"/>
        <circle cx="58" cy="24" r="5" fill="#ffc94a" stroke-width="3.5"/><circle cx="59" cy="54" r="13" fill="#fff" stroke-width="3.5"/><text x="59" y="61" font-size="20" text-anchor="middle" fill="${INKT}" stroke="none">?</text>`,
    },
    // megafoon
    socials: {
      vorm: '<path d="M20 48 44 44 94 18V92L44 72 20 68Z"/><path d="M34 70H52L58 100H42Z"/><path d="M94 42q14 2 14 13t-14 13Z"/>',
      tek: `<path d="M34 68H52L58 100H42Z" fill="#b32268"/><path d="M94 44q12 1 12 11t-12 11Z" fill="#c9c3d8"/><path d="M42 44 94 18V92L42 72Z" fill="#ff4fa3"/><path d="M18 46H42V72H18Q12 59 18 46Z" fill="#fff"/><path d="M82 24V86" stroke-width="4"/><path d="M54 52 70 45M54 63 70 68" stroke-width="3.5"/>`,
    },
    // cadeau
    giveaways: {
      vorm: '<rect x="20" y="52" width="80" height="50" rx="5"/><rect x="14" y="36" width="92" height="22" rx="5"/><path d="M60 36Q30 34 34 18Q42 6 60 34Q78 6 86 18Q90 34 60 36Z"/>',
      tek: `<rect x="20" y="54" width="80" height="48" rx="4" fill="#7a4be0"/><path d="M52 54h16v48H52Z" fill="#ffc94a" stroke-width="3.5"/><path d="M60 36Q30 34 34 18Q42 6 60 34Q78 6 86 18Q90 34 60 36Z" fill="#ffc94a"/><path d="M44 22q8 2 12 10M76 22q-8 2-12 10" fill="none" stroke-width="3.5"/><rect x="14" y="36" width="92" height="20" rx="4" fill="#9a72ee"/><path d="M50 36h20v20H50Z" fill="#ffc94a" stroke-width="3.5"/>`,
    },
    // stuk taart met kaarsje
    verjaardagen: {
      vorm: '<path d="M14 62 84 40Q106 46 106 66V98H14Z"/><path d="M58 18h12v34H58Z"/><circle cx="64" cy="13" r="8"/>',
      tek: `<path d="M59 22h10v30H59Z" fill="#4a9bf0" stroke-width="4"/><path d="M60 34l8-5M60 44l8-5" stroke-width="3"/><path d="M64 4q9 9 0 15q-9-6 0-15Z" fill="#ffc94a" stroke-width="3.5"/><path d="M14 62 84 40Q106 46 106 64Z" fill="#fff"/><path d="M14 64H106V98H14Z" fill="#f0b56a"/><path d="M14 64H106V74q-6 8-12 0-6 9-13 0-6 9-13 0-6 8-12 0-7 9-13 0-6 8-12 0-7 8-13 0-5 6-4 0Z" fill="#ff4fa3" stroke-width="3.5"/><path d="M15 87H105" stroke-width="4" stroke="#dc2a80"/>`,
    },
    // cassettebandje
    radio: {
      vorm: '<rect x="10" y="28" width="100" height="66" rx="8"/>',
      tek: `<rect x="10" y="28" width="100" height="66" rx="8" fill="#ffc94a"/><rect x="19" y="36" width="82" height="36" rx="4" fill="#fff" stroke-width="3.5"/><path d="M20 48H100" stroke="#ff4fa3" stroke-width="5"/><rect x="32" y="52" width="56" height="17" rx="8" fill="#7a4be0" stroke-width="3.5"/><circle cx="42" cy="60.500" r="5.500" fill="#fff" stroke-width="3"/><circle cx="78" cy="60.500" r="5.500" fill="#fff" stroke-width="3"/><path d="M30 94 36 79H84L90 94Z" fill="#e0a92c" stroke-width="4"/><path d="M46 87v.1M74 87v.1" stroke-width="6"/>`,
    },
    // reddingsboei
    tickets: {
      vorm: '<circle cx="60" cy="60" r="46"/>',
      tek: `<path fill-rule="evenodd" d="M60 14a46 46 0 1 0 .1 0ZM60 41a19 19 0 1 1-.1 0Z" fill="#fff"/><path d="M44 17Q60 11 76 17L68 43Q60 40 52 43ZM44 103Q60 109 76 103L68 77Q60 80 52 77ZM17 44Q11 60 17 76L43 68Q40 60 43 52ZM103 44Q109 60 103 76L77 68Q80 60 77 52Z" fill="#ff4fa3" stroke-width="4"/>`,
    },
    // schrift met potlood
    logboek: {
      vorm: '<rect x="22" y="16" width="66" height="88" rx="8"/><path d="M98 34 110 42 78 96 64 102 66 88Z"/>',
      tek: `<rect x="26" y="16" width="62" height="88" rx="7" fill="#7a4be0"/><path d="M26 23q0-7 7-7h7v88h-7q-7 0-7-7Z" fill="#5630b3" stroke-width="3"/>
        <path d="M20 30h13M20 46h13M20 62h13M20 78h13M20 94h13" stroke-width="5"/><rect x="48" y="28" width="32" height="24" rx="3" fill="#fff" stroke-width="3"/><path d="M54 36h20M54 44h12" stroke-width="3"/>
        <path d="M98 34 110 42 78 96 64 102 66 88Z" fill="#ffc94a"/><path d="M98 34 110 42 104 52 92 44Z" fill="#ff4fa3" stroke-width="3.5"/><path d="M66 88 78 96 64 102Z" fill="#f6dcc0" stroke-width="3.5"/>`,
    },
    // scheidsrechtersfluit
    moderatie: {
      vorm: '<path d="M44 40H108V62H74A30 30 0 1 1 44 40Z"/><circle cx="26" cy="34" r="13"/>',
      tek: `<circle cx="27" cy="35" r="10" fill="none" stroke-width="9"/><circle cx="27" cy="35" r="10" fill="none" stroke="#c9c3d8" stroke-width="3"/>
        <path d="M44 40H108V62H74A30 30 0 1 1 44 40Z" fill="#4cc38a"/><path d="M92 40h16v22H92Z" fill="#2e8f62" stroke-width="3.5"/><path d="M60 40h18v13H66Z" fill="${INKT}" stroke-width="3"/>
        <circle cx="45" cy="70" r="15" fill="#2e8f62" stroke-width="3.5"/><circle cx="49" cy="74" r="7" fill="#ffc94a" stroke-width="3"/>`,
    },
    // medaille
    levels: {
      vorm: '<path d="M30 10h24l8 24 8-24h24L76 52H48Z"/><circle cx="62" cy="74" r="31"/>',
      tek: `<path d="M30 10h24l20 42H54Z" fill="#ff4fa3"/><path d="M94 10H70L50 52h20Z" fill="#7a4be0"/><circle cx="62" cy="74" r="31" fill="#ffc94a"/><circle cx="62" cy="74" r="22" fill="#ffdc85" stroke-width="3"/>
        <text x="62" y="86" font-size="33" text-anchor="middle" fill="${INKT}" stroke="none">1</text>`,
    },
    // portofoon
    eigenkanaal: {
      vorm: '<rect x="34" y="34" width="54" height="72" rx="9"/><rect x="38" y="6" width="13" height="34" rx="5"/><rect x="66" y="24" width="16" height="14" rx="3"/>',
      tek: `<rect x="39" y="7" width="11" height="34" rx="5" fill="${INKT}"/><rect x="67" y="25" width="14" height="13" rx="3" fill="#ff4fa3" stroke-width="3.5"/>
        <rect x="34" y="34" width="54" height="72" rx="9" fill="#4a9bf0"/><rect x="42" y="43" width="38" height="20" rx="3" fill="#c9f2d4" stroke-width="3.5"/><text x="61" y="58" font-size="13" text-anchor="middle" fill="${INKT}" stroke="none">SAM</text>
        <path d="M47 74h28M47 83h28M47 92h28" stroke-width="4.5"/><path d="M34 66h-3v18h3" fill="#ffc94a" stroke-width="3.5"/>`,
    },
  };
  window.glSticker = (naam, leeg = false) => {
    const { vorm, tek } = S[naam], t = document.createElement('template');
    t.innerHTML = `<svg class="sticker${leeg ? ' leeg' : ''}" viewBox="-2 -4 126 122" aria-hidden="true" focusable="false"><g class="snij" stroke-width="${leeg ? 12 : 15}" stroke-linejoin="round" stroke-linecap="round">${vorm}</g>${leeg ? '' : `<g stroke="${INKT}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${tek}</g>`}</svg>`;
    return t.content.firstElementChild;
  };
})();
