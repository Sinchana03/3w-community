export function CommunityArt() {
  return (
    <svg className="community-art" viewBox="0 0 260 150" fill="none" aria-hidden="true">
      <circle cx="130" cy="76" r="65" stroke="#78a78a" strokeOpacity=".45" strokeDasharray="3 5" />
      <circle cx="130" cy="76" r="48" stroke="#78a78a" strokeOpacity=".35" />
      <path d="M33 102c22-29 43-42 63-50M174 107c22-6 42-21 55-42" stroke="#8cba90" strokeOpacity=".65" />
      <g transform="rotate(-12 94 73)">
        <path d="M63 44h57a11 11 0 0 1 11 11v31a11 11 0 0 1-11 11H91l-15 12 2-12H63a11 11 0 0 1-11-11V55a11 11 0 0 1 11-11Z" fill="#D4EF88" stroke="#163e30" strokeWidth="2.5" />
        <circle cx="76" cy="70" r="4" fill="#285c42" /><circle cx="92" cy="70" r="4" fill="#285c42" /><circle cx="108" cy="70" r="4" fill="#285c42" />
      </g>
      <g transform="rotate(12 166 91)">
        <path d="M140 66h47a10 10 0 0 1 10 10v25a10 10 0 0 1-10 10h-8l2 11-16-11h-25a10 10 0 0 1-10-10V76a10 10 0 0 1 10-10Z" fill="#f5c58b" stroke="#163e30" strokeWidth="2.5" />
        <path d="M149 88h29m-29 8h19" stroke="#68472e" strokeWidth="3" strokeLinecap="round" />
      </g>
      <path d="m43 42 2.5 6.5L52 51l-6.5 2.5L43 60l-2.5-6.5L34 51l6.5-2.5L43 42Zm169-12 2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5Z" fill="#d4ef88" />
      <circle cx="218" cy="100" r="3" fill="#f5c58b" /><circle cx="58" cy="117" r="2.5" fill="#d4ef88" />
    </svg>
  );
}

export function EmptyArt() {
  return (
    <svg className="empty-art" viewBox="0 0 240 130" fill="none" aria-hidden="true">
      <ellipse cx="120" cy="111" rx="71" ry="8" fill="#dce8d5" />
      <circle cx="120" cy="63" r="54" fill="#e8f1dd" />
      <path d="M41 62h11m-5-5v10m145-39h10m-5-5v10" stroke="#80a578" strokeWidth="2" strokeLinecap="round" />
      <circle cx="63" cy="33" r="3" fill="#afc995" /><circle cx="182" cy="87" r="3" fill="#afc995" />
      <g transform="rotate(-9 107 58)">
        <rect x="76" y="23" width="73" height="62" rx="11" fill="#cde88c" stroke="#315d41" strokeWidth="2.5" />
        <path d="M90 42h42M90 51h33" stroke="#315d41" strokeWidth="3" strokeLinecap="round" />
      </g>
      <g transform="rotate(8 142 82)">
        <path d="M119 59h40a9 9 0 0 1 9 9v23a9 9 0 0 1-9 9h-13l-12 10 1-10h-16a9 9 0 0 1-9-9V68a9 9 0 0 1 9-9Z" fill="#fff9ec" stroke="#315d41" strokeWidth="2.5" />
        <circle cx="126" cy="79" r="3" fill="#54805b" /><circle cx="139" cy="79" r="3" fill="#54805b" /><circle cx="152" cy="79" r="3" fill="#54805b" />
      </g>
    </svg>
  );
}
