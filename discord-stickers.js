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

  // de bewoners van De Huiskamer op de bank (bovenaan de startpagina)
  const BANK = {
    vorm: `<rect x="66" y="104" width="428" height="130" rx="30"/><rect x="36" y="150" width="66" height="122" rx="26"/><rect x="458" y="150" width="66" height="122" rx="26"/><rect x="60" y="226" width="440" height="46" rx="14"/><path d="M82 268h20v20H82ZM458 268h20v20h-20Z"/>
      <path d="M112 204V92l20 22h34l20-22v112Z"/><path d="M240 110c22-7 42 8 39 28 13 15 4 42-18 46-17 17-42 9-49-10-19-9-19-36-3-45 3-12 16-19 31-19Z"/><path d="M314 180V78q0-20 20-20t20 20v22h16q14 0 14 16v22h-30v42Z"/><path d="M292 134V108h16v26ZM300 168h68l-8 40h-52Z"/><path d="M394 206V128a37 37 0 0 1 74 0v78Z"/>`,
    tek: `<path d="M84 262h16v24H84ZM460 262h16v24h-16Z" fill="${INKT}"/><rect x="66" y="104" width="428" height="130" rx="30" fill="#ff4fa3"/><path d="M280 108v84" stroke-width="4"/>
      <path d="M186 190q22 4 20-18t12-18" fill="none" stroke-width="15"/><path d="M186 190q22 4 20-18t12-18" fill="none" stroke="#ffc94a" stroke-width="5"/>
      <rect x="88" y="186" width="192" height="50" rx="14" fill="#ff86bf"/><rect x="280" y="186" width="192" height="50" rx="14" fill="#ff86bf"/>
      <path d="M112 204V92l20 22h34l20-22v112Z" fill="#ffc94a"/><path d="M122 110v12l9 0ZM176 110v12l-9 0Z" fill="#ff86bf" stroke-width="3"/><path d="M136 168h26v36h-26Z" fill="#ffe3a0" stroke="none"/><path d="M114 148h-18M114 157l-16 5M184 148h18M184 157l16 5" stroke-width="3.5"/><path d="M144 152q5 5 10 0" fill="none" stroke-width="4"/><path d="M132 204v26M166 204v26" stroke-width="13"/><path d="M132 206v21M166 206v21" stroke="#ffc94a" stroke-width="5"/>
      <path d="M232 182v46M256 182v46" stroke-width="6"/><path d="M226 230h10M256 230h10" stroke-width="7"/><path d="M240 110c22-7 42 8 39 28 13 15 4 42-18 46-17 17-42 9-49-10-19-9-19-36-3-45 3-12 16-19 31-19Z" fill="#fff"/><circle cx="244" cy="146" r="22" fill="#ffc94a"/><path d="M237 153q7 7 14 0" fill="none" stroke-width="4"/>
      <path d="M316 152h-6q-12 0-12-12v-18M350 134h8q12 0 12-12v-12" fill="none" stroke-width="25"/><path d="M316 152h-6q-12 0-12-12v-18M350 134h8q12 0 12-12v-12" fill="none" stroke="#4cc38a" stroke-width="14"/><path d="M314 180V78q0-20 20-20t20 20v102Z" fill="#4cc38a"/><path d="M314 178v-30M354 178v-60" stroke="none"/><path d="M334 72v10M324 150v9M344 160v8" stroke="#2e8f62" stroke-width="4"/><circle cx="334" cy="55" r="9" fill="#ff4fa3" stroke-width="4"/><path d="M328 121q6 5 12 0" fill="none" stroke-width="4"/>
      <path d="M302 178h64l-7 32h-50Z" fill="#d8954a"/><path d="M298 168h72v13h-72Z" fill="#f0b56a"/>
      <path d="M394 212V128a37 37 0 0 1 74 0v84l-12-10-12 10-13-10-13 10-12-10Z" fill="#fff"/><ellipse cx="431" cy="147" rx="5" ry="7" fill="${INKT}" stroke="none"/><path d="M405 168q-15 2-19-12" fill="none" stroke-width="5"/>
      <rect x="66" y="230" width="428" height="40" rx="12" fill="#dc2a80"/><rect x="38" y="152" width="62" height="118" rx="24" fill="#ff4fa3"/><rect x="460" y="152" width="62" height="118" rx="24" fill="#ff4fa3"/><path d="M52 180q16-14 33 0M475 180q16-14 33 0" fill="none" stroke-width="4"/>
      <g class="ogen" fill="${INKT}" stroke="none"><circle cx="136" cy="141" r="4.500"/><circle cx="162" cy="141" r="4.500"/><circle cx="237" cy="142" r="3.800"/><circle cx="251" cy="142" r="3.800"/><circle cx="326" cy="111" r="4"/><circle cx="342" cy="111" r="4"/><circle cx="420" cy="130" r="4.800"/><circle cx="442" cy="130" r="4.800"/></g>`,
  };
  window.glBank = () => {
    const t = document.createElement('template');
    t.innerHTML = `<svg class="bank" viewBox="22 28 516 274" role="img" aria-label="Een kat, een gebakken ei, een cactus en een spookje naast elkaar op een roze bank"><g fill="#fff" stroke="#fff" stroke-width="22" stroke-linejoin="round">${BANK.vorm}</g><g stroke="${INKT}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">${BANK.tek}</g></svg>`;
    return t.content.firstElementChild;
  };
})();
