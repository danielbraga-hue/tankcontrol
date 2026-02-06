import { useState } from "react";

type PortoMarker = {
  id: string;
  nome: string;
  uf: string;
  x: number;
  y: number;
  status: 'green' | 'yellow' | 'red';
  takeOrPayCount: number;
  movimentacaoCount: number;
};

type BrazilMapProps = {
  portos: PortoMarker[];
  onPortoClick: (portoNome: string) => void;
};

export default function BrazilMap({ portos, onPortoClick }: BrazilMapProps) {
  const [hoveredPorto, setHoveredPorto] = useState<string | null>(null);

  const getStatusColor = (status: 'green' | 'yellow' | 'red') => {
    switch (status) {
      case 'green': return '#22c55e';
      case 'yellow': return '#eab308';
      case 'red': return '#ef4444';
    }
  };

  const getStatusLabel = (status: 'green' | 'yellow' | 'red') => {
    switch (status) {
      case 'green': return 'Saudável';
      case 'yellow': return 'Atenção';
      case 'red': return 'Crítico';
    }
  };

  return (
    <div className="relative w-full h-full bg-gradient-to-br from-sky-50 to-blue-100 rounded-lg overflow-hidden">
      <svg
        viewBox="0 0 700 700"
        className="w-full h-full"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          {/* Gradiente para o oceano */}
          <linearGradient id="oceanGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#bfdbfe" />
            <stop offset="100%" stopColor="#93c5fd" />
          </linearGradient>
          
          {/* Gradiente para a terra */}
          <linearGradient id="landGradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#d4d4d8" />
            <stop offset="100%" stopColor="#a1a1aa" />
          </linearGradient>
          
          {/* Sombra */}
          <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="2" dy="3" stdDeviation="3" floodOpacity="0.2"/>
          </filter>
          
          {/* Glow para marcadores */}
          <filter id="glow">
            <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
            <feMerge>
              <feMergeNode in="coloredBlur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>

        {/* Fundo do oceano */}
        <rect width="700" height="700" fill="url(#oceanGradient)" />
        
        {/* Texto do oceano */}
        <text
          x="600"
          y="350"
          className="fill-blue-300/60 text-sm italic"
          textAnchor="middle"
          transform="rotate(-30, 600, 350)"
        >
          Oceano Atlântico
        </text>

        {/* Mapa do Brasil - Contorno realista */}
        <g filter="url(#shadow)">
          <path
            d="M 180 120
               C 200 100, 240 90, 280 85
               C 320 80, 360 75, 400 80
               C 440 85, 480 90, 500 100
               L 520 95 L 540 100 L 560 95
               C 580 100, 600 110, 610 130
               C 620 150, 625 170, 620 190
               L 625 210 L 630 230 L 625 250
               C 620 270, 615 290, 605 310
               L 610 330 L 605 350 L 610 370
               C 605 390, 595 410, 580 430
               C 565 450, 545 465, 530 480
               L 540 500 L 530 520 L 520 540
               C 500 560, 475 575, 450 585
               C 425 595, 400 600, 380 610
               L 370 625 L 355 640 L 340 650
               C 320 660, 295 665, 275 660
               C 255 655, 240 645, 230 630
               L 220 615 L 210 600 L 205 585
               C 200 565, 200 545, 210 525
               L 205 505 L 210 485 L 200 465
               C 185 445, 170 425, 160 400
               C 150 375, 145 350, 140 325
               L 130 300 L 125 275 L 120 250
               C 115 225, 120 200, 130 180
               C 140 160, 155 145, 180 120
               Z"
            fill="url(#landGradient)"
            stroke="#71717a"
            strokeWidth="2"
          />
          
          {/* Divisões dos estados - simplificadas mas visíveis */}
          <g stroke="#a1a1aa" strokeWidth="0.8" fill="none" opacity="0.6">
            {/* Norte */}
            <path d="M 180 180 Q 250 170, 320 175 Q 380 180, 400 200" />
            <path d="M 320 175 L 340 250 L 380 280" />
            <path d="M 400 200 L 420 250 L 450 280" />
            
            {/* Nordeste */}
            <path d="M 450 280 Q 500 260, 540 250" />
            <path d="M 540 250 L 560 290 L 580 320" />
            <path d="M 500 300 L 530 350 L 560 380" />
            <path d="M 480 320 L 500 380 L 520 420" />
            
            {/* Centro-Oeste */}
            <path d="M 250 300 Q 300 320, 350 340" />
            <path d="M 350 340 Q 400 360, 420 400" />
            <path d="M 280 380 Q 320 420, 350 460" />
            
            {/* Sudeste */}
            <path d="M 420 400 Q 460 430, 490 460" />
            <path d="M 400 480 Q 440 500, 480 510" />
            <path d="M 450 520 L 490 540 L 520 550" />
            
            {/* Sul */}
            <path d="M 350 520 Q 380 550, 400 580" />
            <path d="M 320 580 Q 350 610, 370 630" />
          </g>
        </g>

        {/* Marcadores dos portos */}
        {portos.map((porto) => {
          const isHovered = hoveredPorto === porto.id;
          const color = getStatusColor(porto.status);
          
          return (
            <g
              key={porto.id}
              transform={`translate(${porto.x}, ${porto.y})`}
              onClick={() => onPortoClick(porto.nome)}
              onMouseEnter={() => setHoveredPorto(porto.id)}
              onMouseLeave={() => setHoveredPorto(null)}
              className="cursor-pointer"
              style={{ transition: 'transform 0.2s' }}
            >
              {/* Pulso para status crítico */}
              {porto.status === 'red' && (
                <circle
                  r="20"
                  fill={color}
                  opacity="0.3"
                  className="animate-ping"
                />
              )}
              
              {/* Círculo de fundo (glow) */}
              <circle
                r={isHovered ? 18 : 14}
                fill={color}
                opacity="0.3"
                filter="url(#glow)"
              />
              
              {/* Marcador principal - estilo pin de mapa */}
              <g transform={isHovered ? "scale(1.2)" : "scale(1)"} style={{ transition: 'transform 0.2s' }}>
                {/* Sombra do pin */}
                <ellipse
                  cx="0"
                  cy="18"
                  rx="6"
                  ry="3"
                  fill="rgba(0,0,0,0.2)"
                />
                
                {/* Corpo do pin */}
                <path
                  d={`M 0 -12 
                      C -8 -12, -12 -6, -12 0 
                      C -12 6, -6 12, 0 18 
                      C 6 12, 12 6, 12 0 
                      C 12 -6, 8 -12, 0 -12 Z`}
                  fill={color}
                  stroke="white"
                  strokeWidth="2"
                />
                
                {/* Círculo interno branco */}
                <circle
                  cy="-2"
                  r="5"
                  fill="white"
                />
                
                {/* Número de contratos */}
                <text
                  y="1"
                  textAnchor="middle"
                  fontSize="7"
                  fontWeight="bold"
                  fill={color}
                >
                  {porto.takeOrPayCount + porto.movimentacaoCount}
                </text>
              </g>

              {/* Tooltip */}
              {isHovered && (
                <g transform="translate(0, -50)">
                  <rect
                    x="-75"
                    y="-35"
                    width="150"
                    height="65"
                    rx="8"
                    fill="white"
                    stroke="#e5e7eb"
                    strokeWidth="1"
                    filter="url(#shadow)"
                  />
                  {/* Seta do tooltip */}
                  <path
                    d="M -8 30 L 0 40 L 8 30 Z"
                    fill="white"
                    stroke="#e5e7eb"
                    strokeWidth="1"
                  />
                  <rect
                    x="-7"
                    y="28"
                    width="14"
                    height="4"
                    fill="white"
                  />
                  
                  {/* Conteúdo do tooltip */}
                  <text
                    y="-18"
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="bold"
                    fill="#1f2937"
                  >
                    {porto.nome}
                  </text>
                  <text
                    y="-4"
                    textAnchor="middle"
                    fontSize="9"
                    fill="#6b7280"
                  >
                    {porto.uf}
                  </text>
                  <text
                    y="12"
                    textAnchor="middle"
                    fontSize="9"
                    fill="#374151"
                  >
                    🧱 {porto.takeOrPayCount} · 🔁 {porto.movimentacaoCount}
                  </text>
                  <rect
                    x="-25"
                    y="18"
                    width="50"
                    height="14"
                    rx="4"
                    fill={color}
                  />
                  <text
                    y="28"
                    textAnchor="middle"
                    fontSize="8"
                    fontWeight="500"
                    fill="white"
                  >
                    {getStatusLabel(porto.status)}
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* Legenda */}
        <g transform="translate(30, 540)">
          <rect
            x="0"
            y="0"
            width="160"
            height="130"
            rx="10"
            fill="white"
            fillOpacity="0.95"
            stroke="#e5e7eb"
            strokeWidth="1"
          />
          
          <text x="80" y="22" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#1f2937">
            Legenda
          </text>
          
          <line x1="15" y1="32" x2="145" y2="32" stroke="#e5e7eb" strokeWidth="1" />
          
          {/* Status */}
          <text x="15" y="50" fontSize="9" fontWeight="600" fill="#6b7280">
            Status:
          </text>
          
          <g transform="translate(15, 58)">
            <circle cx="8" cy="8" r="6" fill="#22c55e" />
            <text x="22" y="11" fontSize="9" fill="#374151">Saudável</text>
          </g>
          <g transform="translate(85, 58)">
            <circle cx="8" cy="8" r="6" fill="#eab308" />
            <text x="22" y="11" fontSize="9" fill="#374151">Atenção</text>
          </g>
          <g transform="translate(15, 78)">
            <circle cx="8" cy="8" r="6" fill="#ef4444" />
            <text x="22" y="11" fontSize="9" fill="#374151">Crítico</text>
          </g>
          
          {/* Tipos de contrato */}
          <text x="15" y="105" fontSize="9" fontWeight="600" fill="#6b7280">
            Contratos:
          </text>
          <text x="15" y="120" fontSize="9" fill="#374151">🧱 Take-or-Pay</text>
          <text x="90" y="120" fontSize="9" fill="#374151">🔁 Movimentação</text>
        </g>

        {/* Bússola decorativa */}
        <g transform="translate(640, 80)">
          <circle r="25" fill="white" fillOpacity="0.9" stroke="#d1d5db" strokeWidth="1" />
          <path d="M 0 -20 L 4 0 L 0 -8 L -4 0 Z" fill="#ef4444" />
          <path d="M 0 20 L 4 0 L 0 8 L -4 0 Z" fill="#374151" />
          <text y="-10" textAnchor="middle" fontSize="8" fontWeight="bold" fill="#ef4444">N</text>
          <text y="16" textAnchor="middle" fontSize="6" fill="#6b7280">S</text>
          <text x="-12" y="3" textAnchor="middle" fontSize="6" fill="#6b7280">O</text>
          <text x="12" y="3" textAnchor="middle" fontSize="6" fill="#6b7280">L</text>
        </g>
      </svg>
    </div>
  );
}
