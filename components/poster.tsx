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
  run: {
    label: "Night run",
    art: (
      <>
        <rect width="400" height="320" fill="#1b1464" />
        <circle cx="318" cy="62" r="30" fill="#ffe08a" />
        <path d="M0 150c80-40 150-30 220-14s120 6 180-20v204H0z" fill="#2c1f94" />
        <path d="M400 128C250 128 250 190 130 196S-20 240 0 320h300C240 250 300 176 400 170z" fill="#ff5d3b" />
        <path d="M400 142C280 146 270 200 160 210S30 250 60 320" fill="none" stroke="#fff" strokeWidth="4" strokeDasharray="18 14" />
        <g transform="translate(36 42)">
        <g stroke="#ffe08a" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M150 104l-22 40 26 20-14 34M128 144l-34 20-24-8M142 112l-34 4-14 24M148 112l20 26 26-8" />
        </g>
        <circle cx="164" cy="80" r="16" fill="#ffe08a" />
        </g>
      </>
    ),
  },
  pitch: {
    label: "Football",
    art: (
      <>
        <rect width="400" height="320" fill="#12306b" />
        <path d="M0 60h400v90H0z" fill="#1f4a9e" />
        <path d="M0 84h400M0 108h400M0 130h400" stroke="#7fa8f0" strokeWidth="7" strokeDasharray="7 11" />
        <path d="M0 150h400v170H0z" fill="#1f9d55" />
        <path d="M0 150h400l0 34H0zM0 226h400v46H0z" fill="#27b364" />
        <path d="M110 190V92h180v98" fill="none" stroke="#fff" strokeWidth="8" />
        <path d="M130 96v92M155 96v92M180 96v92M205 96v92M230 96v92M255 96v92M114 118h172M114 142h172M114 166h172" stroke="#fff" strokeOpacity="0.45" strokeWidth="2" />
        <path d="M0 190h400M60 190 20 262h360l-40-72" fill="none" stroke="#fff" strokeWidth="5" />
        <circle cx="200" cy="232" r="32" fill="#fff" />
        <path d="M200 216l15 11-6 18h-18l-6-18z" fill="#14161f" />
        <path d="M200 216v-15M215 227l15-6M209 245l10 12M191 245l-10 12M185 227l-15-6" stroke="#14161f" strokeWidth="4" />
      </>
    ),
  },
  court: {
    label: "Match day",
    art: (
      <>
        <rect width="400" height="320" fill="#0b7a53" />
        <path d="M90 40h220l90 280H0z" fill="#10996a" />
        <path d="M90 40h220l90 280H0zM59 138h282M200 40v98M104 40 30 320M296 40l74 280" fill="none" stroke="#fff" strokeWidth="5" />
        <path d="M40 108h320v46H40z" fill="#fff" fillOpacity="0.28" />
        <path d="M34 106h332" stroke="#fff" strokeWidth="6" />
        <g transform="translate(30 78) rotate(28 262 76)">
          <path d="M240 20h44l-12 62h-20z" fill="#fff" />
          <path d="M251 22l4 58M262 22v58M273 22l-4 58" stroke="#b9c6d8" strokeWidth="3" />
          <path d="M250 80h24v8a12 12 0 0 1-24 0z" fill="#ffcf33" />
        </g>
      </>
    ),
  },
  strings: {
    label: "Concert hall",
    art: (
      <>
        <rect width="400" height="320" fill="#5a1220" />
        <path d="M0 0h70c0 130-20 210-70 260zM400 0h-70c0 130 20 210 70 260z" fill="#8f1d31" />
        <path d="M0 0h34c0 110-10 170-34 210zM400 0h-34c0 110 10 170 34 210z" fill="#b92c42" />
        <ellipse cx="200" cy="262" rx="190" ry="60" fill="#3c0a14" />
        <g transform="rotate(14 200 130)">
          <path d="M194-20h12v130h-12z" fill="#2a0a0c" />
          <path d="M200 84c34 0 50 20 44 46-3 14-14 18-14 30s20 18 22 46c2 36-22 54-52 54s-54-18-52-54c2-28 22-34 22-46s-11-16-14-30c-6-26 10-46 44-46z" fill="#e0893a" />
          <path d="M200 84c34 0 50 20 44 46-3 14-14 18-14 30s20 18 22 46c2 36-22 54-52 54z" fill="#c26d25" />
          <path d="M176 158c-8 8 6 22-2 32M224 158c8 8-6 22 2 32" stroke="#2a0a0c" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M196-10v226M200-10v226M204-10v226" stroke="#ffe9c4" strokeWidth="1.5" />
          <path d="M188 196h24v8h-24z" fill="#2a0a0c" />
        </g>
      </>
    ),
  },
  mic: {
    label: "Comedy night",
    art: (
      <>
        <rect width="400" height="320" fill="#f7b500" />
        <path d="M120-20h110l110 300H20z" fill="#ffd34d" />
        <ellipse cx="180" cy="270" rx="170" ry="34" fill="#ffe48c" />
        <path d="M176 166h10v100h-10zM146 262h70v10h-70z" fill="#23202b" />
        <g transform="translate(0 44) rotate(-24 196 84)">
          <path d="M180 90h34l-7 66h-20z" fill="#23202b" />
          <rect x="172" y="28" width="50" height="62" rx="25" fill="#8a8796" />
          <path d="M197 28a25 25 0 0 1 25 25v12a25 25 0 0 1-25 25z" fill="#6a6776" />
          <path d="M170 64h54v10h-54z" fill="#e5383b" />
        </g>
        <path d="M268 40h94a14 14 0 0 1 14 14v44a14 14 0 0 1-14 14h-58l-26 22 4-22h-14a14 14 0 0 1-14-14V54a14 14 0 0 1 14-14z" fill="#e5383b" />
        <path d="M282 66h66M282 86h44" stroke="#fff" strokeWidth="8" strokeLinecap="round" />
      </>
    ),
  },
  expo: {
    label: "Exhibition",
    art: (
      <>
        <rect width="400" height="320" fill="#ff7f50" />
        <circle cx="70" cy="60" r="90" fill="#ff9a70" />
        <path d="M0 210h400v110H0z" fill="#c4472a" />
        <path d="M52 110h120v110H52z" fill="#1f4e9c" />
        <path d="M52 110h60v110H52z" fill="#2b66c6" />
        <path d="M40 84h144l12 34H28z" fill="#fff" />
        <path d="M64 84h24l-6 34H54zM112 84h24l4 34h-28zM160 84h24l12 34h-28z" fill="#ffd23f" />
        <circle cx="290" cy="150" r="58" fill="#ffd23f" />
        <path d="M290 92a58 58 0 0 1 0 116z" fill="#f0b400" />
        <circle cx="270" cy="140" r="7" fill="#23202b" /><circle cx="310" cy="140" r="7" fill="#23202b" />
        <path d="M264 166c16 18 36 18 52 0" stroke="#23202b" strokeWidth="7" fill="none" strokeLinecap="round" />
        <path d="M240 92l14-34 24 30zM340 92l-14-34-24 30z" fill="#ffd23f" />
      </>
    ),
  },
  summit: {
    label: "Talks and ideas",
    art: (
      <>
        <rect width="400" height="320" fill="#dfe7ff" />
        <circle cx="288" cy="86" r="48" fill="#ff8552" />
        <path d="M0 240 120 90l90 110 60-66 130 126v60H0z" fill="#5b78e8" />
        <path d="M120 90l90 110-46 60-44-60z" fill="#3f59c4" />
        <path d="M120 90l-34 42 20 12 16-10 18 12 12-16zM270 134l-24 26 16 8 12-8 16 10 10-8z" fill="#fff" />
        <path d="M116 30h8v62h-8z" fill="#23202b" />
        <path d="M124 30h56l-14 16 14 16h-56z" fill="#ff8552" />
        <path d="M0 262c90-30 170-10 240-16s110-10 160 6v68H0z" fill="#1d2b70" />
      </>
    ),
  },
};

export type PosterKey = keyof typeof POSTERS;

// art is an artwork name with an optional colour shift in degrees, such as "pulse:150".
export function Poster({ art, className = "" }: { art: string; className?: string }) {
  const [name, hue] = art.split(":");
  return (
    <svg viewBox="0 0 400 320" preserveAspectRatio="xMidYMid slice" aria-hidden className={`block size-full ${className}`} style={hue ? { filter: `hue-rotate(${Number(hue)}deg)` } : undefined}>
      {(POSTERS[name as PosterKey] ?? POSTERS.skyline).art}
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
