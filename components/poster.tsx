const TRACK = Array.from({ length: 9 }, (_, i) => i);

// Original artwork, drawn in a 400x320 frame with a calm lower half for the title.
export const POSTERS = {
  pulse: {
    label: "Night train",
    art: (
      <>
        <rect width="400" height="320" fill="#2b0636" />
        {TRACK.map((i) => (
          <circle key={i} cx="282" cy="120" r={270 - i * 28} fill={["#3d0a48", "#5a0f55", "#7f1560", "#a81d64", "#d02a5f", "#ec4755", "#f96f4d", "#ffa04f", "#ffe08a"][i]} />
        ))}
        <path d="M282 120 0 208v112h400v-44z" fill="#1c0326" />
        <path d="M282 120 40 320h52zM282 120 300 320h44z" fill="#ff7a4f" />
        <path d="M282 120 0 214v5zM282 120 400 262v7z" fill="#ffe08a" />
        <g fill="#1c0326">
          <rect x="246" y="66" width="72" height="66" rx="14" />
          <rect x="254" y="132" width="10" height="7" />
          <rect x="300" y="132" width="10" height="7" />
        </g>
        <rect x="254" y="75" width="56" height="28" rx="6" fill="#8be4ff" />
        <path d="M254 97V81a6 6 0 0 1 6-6h26z" fill="#d6f6ff" />
        <circle cx="260" cy="118" r="5" fill="#fff3c4" />
        <circle cx="304" cy="118" r="5" fill="#fff3c4" />
      </>
    ),
  },
  canopy: {
    label: "Forest festival",
    art: (
      <>
        <rect width="400" height="320" fill="#ffc629" />
        <circle cx="270" cy="118" r="74" fill="#ff7a2f" />
        <circle cx="258" cy="106" r="58" fill="#ff9a45" />
        <path d="M0 150c40-34 74-8 104-26s62-30 100 2 66-6 98 8 60-12 98 4v182H0z" fill="#2f9c74" />
        <path d="M0 186c34-26 60-4 96-14s58 14 92 6 60-26 104-4 70-8 108 6v140H0z" fill="#14715c" />
        <g fill="#0b4a45">
          <path d="M44 320V96h14v224zM350 320V70h16v250z" />
          <path d="M51 100C20 60-14 74-30 100c30-12 54-8 81 0zM51 100c-8-46 22-70 54-66-26 14-42 34-54 66zM51 100c36-26 66-14 78 14-26-14-48-18-78-14zM51 100C36 62 8 44-16 48c30 8 50 26 67 52z" />
          <path d="M358 74c-34-40-72-26-88 2 32-14 58-10 88-2zM358 74c-8-48 20-74 54-70-26 16-42 36-54 70zM358 74c-18-38-48-54-72-48 32 8 52 24 72 48zM358 74c30-24 56-16 70 4-24-10-44-10-70-4z" />
        </g>
        <path d="M0 226c60-24 110-8 170-14s150-18 230 6v102H0z" fill="#062f30" />
        <path d="M260 214v-44l34-20 34 20v44z" fill="#062f30" />
        <path d="M268 212v-36h52v36z" fill="#fff0b8" />
        <path d="M282 212v-20a4 4 0 0 1 8 0v20zM298 212v-20a4 4 0 0 1 8 0v20z" fill="#062f30" />
      </>
    ),
  },
  moon: {
    label: "Kite and moon",
    art: (
      <>
        <rect width="400" height="320" fill="#0c4a6e" />
        <circle cx="120" cy="100" r="132" fill="#125a80" />
        <circle cx="120" cy="100" r="84" fill="#f6ead2" />
        <path d="M120 16a84 84 0 1 0 0 168 84 84 0 0 1-50-84 84 84 0 0 1 50-84z" fill="#e2d0ab" />
        <circle cx="142" cy="70" r="11" fill="#e2d0ab" />
        <circle cx="164" cy="112" r="7" fill="#e2d0ab" />
        <path d="M262 170C250 220 300 240 236 320" fill="none" stroke="#f6ead2" strokeWidth="1.5" />
        <g transform="rotate(16 286 110)">
          <path d="M284 38h4v140h-4z" fill="#ffd166" />
          <path d="M286 58c30-24 72-20 104 6-30 32-70 40-104 34-34 6-74-2-104-34 32-26 74-30 104-6z" fill="#e5383b" />
          <path d="M286 58c30-24 72-20 104 6-30 32-70 40-104 34z" fill="#b5202b" />
          <path d="M230 122c-6 48 26 74 56 74s62-26 56-74c-10 32-32 44-56 44s-46-12-56-44z" fill="#e5383b" />
          <path d="M286 166c24 0 46-12 56-44 6 48-26 74-56 74z" fill="#b5202b" />
          <circle cx="286" cy="78" r="11" fill="#ffd166" />
          <circle cx="238" cy="68" r="6" fill="#f6ead2" />
          <circle cx="334" cy="68" r="6" fill="#f6ead2" />
          <circle cx="286" cy="181" r="6" fill="#ffd166" />
        </g>
        <path d="M0 236c70-34 130-6 190-18s130-22 210 8v94H0z" fill="#083349" />
        <path d="M0 270c80-26 150 0 220-10s120-12 180 4v56H0z" fill="#052534" />
      </>
    ),
  },
  skyline: {
    label: "City sunset",
    art: (
      <>
        <rect width="400" height="320" fill="#ff8f6b" />
        <rect width="400" height="96" fill="#ff6f61" />
        <circle cx="120" cy="150" r="70" fill="#ffd9a0" />
        <path d="M0 320V170h46v-34h40v52h34v-72h44v96h30v-60h52v44h34V96h30v110h36v-58h54v172z" fill="#c43d63" />
        <path d="M0 320V214h60v-30h38v44h56v-62l20-24 20 24v70h48v-44h46v36h52v-60h30v24h30v130z" fill="#701f57" />
        <path d="M0 320v-66h90v-20h64v26h90v-30h70v24h86v66z" fill="#3a0f3f" />
        <g fill="#ffd9a0">
          <path d="M70 196h8v8h-8zM84 196h8v8h-8zM166 180h8v8h-8zM182 180h8v8h-8zM166 198h8v8h-8zM252 200h8v8h-8zM268 200h8v8h-8zM350 190h8v8h-8z" />
        </g>
      </>
    ),
  },
  stadium: {
    label: "Stadium night",
    art: (
      <>
        <rect width="400" height="320" fill="#10194a" />
        <path d="M70 0 20 190h110zM330 0l50 190H270z" fill="#26358f" />
        <path d="M160 0l-40 190h90zM240 0l40 190h-90z" fill="#3a4cc4" />
        <path d="M0 110c60-34 130-50 200-50s140 16 200 50v90H0z" fill="#f0468a" />
        <path d="M0 128c60-32 130-46 200-46s140 14 200 46v72H0z" fill="#b92a78" />
        <path d="M0 148c60-28 130-40 200-40s140 12 200 40v60H0z" fill="#7c1d66" />
        <path d="M128 128h144v46H128z" fill="#10194a" />
        <path d="M138 134h124v34H138z" fill="#ffd24a" />
        <path d="M138 168l40-22 26 12 30-20 28 30z" fill="#ff8a3c" />
        <path d="M0 176c70-16 130-20 200-20s130 4 200 20v144H0z" fill="#0a0f30" />
        <g fill="#ffd24a">
          {TRACK.map((i) => <circle key={i} cx={24 + i * 44} cy={200 + ((i * 7) % 3) * 9} r="3" />)}
        </g>
      </>
    ),
  },
  arena: {
    label: "Arena lights",
    art: (
      <>
        <rect width="400" height="320" fill="#00606b" />
        <path d="M200-40 20 210h90zM200-40l180 250h-90z" fill="#0a8a92" />
        <path d="M200-40 130 210h140z" fill="#3cc4bd" />
        <g fill="none" strokeWidth="13">
          <ellipse cx="200" cy="62" rx="150" ry="34" stroke="#ffe9a8" />
          <ellipse cx="200" cy="96" rx="112" ry="25" stroke="#ff9d5c" />
          <ellipse cx="200" cy="124" rx="76" ry="17" stroke="#f2545b" />
        </g>
        <path d="M0 196c70-20 130-26 200-26s130 6 200 26v124H0z" fill="#013a44" />
        <path d="M140 176h120l14 20H126z" fill="#ffe9a8" />
        <path d="M0 226c40-12 60 6 100-2s60-10 100-2 60 12 100 2 70-8 100 4v92H0z" fill="#01242c" />
      </>
    ),
  },
};

export type PosterKey = keyof typeof POSTERS;

export function Poster({ art, className = "" }: { art: string; className?: string }) {
  return (
    <svg viewBox="0 0 400 320" preserveAspectRatio="xMidYMid slice" aria-hidden className={`block size-full ${className}`}>
      {(POSTERS[art as PosterKey] ?? POSTERS.skyline).art}
    </svg>
  );
}

export function TitledPoster({ event, as: Title }: { event: { poster: string; title: string; artist: string }; as: "h1" | "h2" }) {
  return (
    <div className="relative aspect-5/4 overflow-hidden rounded-2xl">
      <Poster art={event.poster} />
      <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/85 via-black/55 to-transparent p-5 pt-20 text-white">
        <Title className="text-3xl leading-none sm:text-4xl">{event.title}</Title>
        <p className="mt-1.5 font-semibold">{event.artist}</p>
      </div>
    </div>
  );
}
