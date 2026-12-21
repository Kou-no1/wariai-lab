// Small illustrations for the transfer cards, in mission order.
export const cards = [
  '<path d="M35 45h90v55a45 45 0 0 1-90 0zm160 0h90v55a45 45 0 0 1-90 0z" fill="#efb642"/><text x="80" y="100">A</text><text x="240" y="100">B</text>',
  '<rect x="100" y="10" width="120" height="190" rx="18" fill="#234653"/><rect x="110" y="24" width="100" height="150" rx="10" fill="#ebffff"/><path d="M110 174h100v-45H110z" fill="#48bea4"/><text x="160" y="99">30%</text>',
  '<circle cx="160" cy="96" r="75" fill="white" stroke="#284a59"/><path d="M112 38q40 54 0 114m96-114q-40 54 0 114" stroke="#e75e52" stroke-dasharray="5 4" fill="none"/>',
  '<path d="M50 180V83h72v97m44 0V42h72v138" fill="#41b796"/><path d="M27 180h261M260 175V23l-9 12m9-12 9 12" fill="none" stroke="#243f4d"/>',
  '<path d="M80 20h160l-9 85 9 85H80l9-85z" fill="#fbb644"/><circle cx="160" cy="104" r="60" fill="#fff6df"/><text x="160" y="113">+20%</text>',
  '<path d="M37 49h76q25 66 130 70 32 2 36 42H36z" fill="#41b9ae"/><path d="M35 160h246" stroke="#284757"/><text x="214" y="69">−30%</text>',
  '<path d="M160 48Q88 16 28 40v132q62-20 132 8 70-28 132-8V40q-60-24-132 8" fill="#ffdc88"/><path d="M160 48v132" stroke="#936139"/><text x="90" y="117">40</text><text x="230" y="117">?</text>',
  '<path d="M26 42h96l32 60-32 60H26zm140 0h96l32 60-32 60h-96z" fill="#fcbd73"/><text x="83" y="112">−%</text><text x="223" y="112">−%</text>',
  '<ellipse cx="160" cy="104" rx="126" ry="84" fill="#fff8de"/><ellipse cx="183" cy="104" rx="88" ry="58" fill="#bd772e"/><circle cx="199" cy="89" r="17" fill="#ffb352"/>',
  '<path d="M17 76h113a56 56 0 0 1-113 0M148 76h157a78 78 0 0 1-157 0" fill="#55bdac"/><text x="70" y="61">4</text><text x="224" y="61">6</text>',
  Array.from(
    { length: 5 },
    (_, j) =>
      '<circle cx="' +
      (42 + j * 59) +
      '" cy="106" r="25" fill="' +
      (j < 2 ? "#f7bd52" : "#4bbba2") +
      '"/>',
  ).join(""),
  '<path d="M44 35h83v140H44zm149 0h83v140h-83z" fill="#ffe0a4"/><path d="M44 90h83v85H44zm149 20h83v65h-83z" fill="#ee8950"/>',
  '<path d="M44 40h177l54 65-54 65H44z" fill="#fed482"/><text x="151" y="115">? 円</text>',
  '<path d="M26 48l91-22 92 22 86-22v133l-86 22-92-22-91 22z" fill="#afe2c7"/><path d="M40 130l81-62 66 64 86-68" fill="none" stroke="#28749c"/>',
  '<path d="M131 20v57L64 181h192L189 77V20" fill="#cef1fb" stroke="#1e5965"/><path d="M114 108h92l43 68H71z" fill="#75c0ed"/>',
  '<path d="M35 44h77v57h92v59h79m-15-15 15 15-15 15" fill="none" stroke="#228a77" stroke-width="12"/>',
];
