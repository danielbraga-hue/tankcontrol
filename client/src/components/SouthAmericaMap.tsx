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

type SouthAmericaMapProps = {
  portos: PortoMarker[];
  onPortoClick: (portoNome: string) => void;
};

export default function SouthAmericaMap({ portos, onPortoClick }: SouthAmericaMapProps) {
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

  // Extrair nome curto do porto (sem "Porto de")
  const getShortName = (nome: string) => {
    return nome.replace('Porto de ', '').replace('Porto do ', '');
  };

  return (
    <div className="relative w-full h-full" style={{ background: 'linear-gradient(135deg, #c7d9f0 0%, #a8c4e8 100%)' }}>
      <svg
        viewBox="0 0 800 900"
        className="w-full h-full"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          {/* Gradiente para terra */}
          <linearGradient id="landGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#e8e8e8" />
            <stop offset="100%" stopColor="#d4d4d4" />
          </linearGradient>
          
          {/* Gradiente para Brasil destacado */}
          <linearGradient id="brazilGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f0f0f0" />
            <stop offset="100%" stopColor="#e0e0e0" />
          </linearGradient>
          
          {/* Sombra */}
          <filter id="countryShadow" x="-5%" y="-5%" width="110%" height="110%">
            <feDropShadow dx="2" dy="2" stdDeviation="2" floodOpacity="0.15"/>
          </filter>
        </defs>

        {/* Fundo do oceano */}
        <rect width="800" height="900" fill="transparent" />

        {/* Países da América do Sul */}
        <g filter="url(#countryShadow)">
          {/* Venezuela */}
          <path
            d="M 280 80 L 350 60 L 420 70 L 480 90 L 500 120 L 480 150 L 440 160 L 400 150 L 360 160 L 320 150 L 280 130 Z"
            fill="url(#landGradient)"
            stroke="#a0a0a0"
            strokeWidth="1"
          />
          <text x="380" y="110" textAnchor="middle" fontSize="14" fontWeight="500" fill="#555" letterSpacing="3">
            VENEZUELA
          </text>
          <circle cx="360" cy="95" r="3" fill="#666" />
          <text x="360" y="85" textAnchor="middle" fontSize="10" fill="#666">Caracas</text>

          {/* Guiana */}
          <path
            d="M 500 90 L 540 80 L 560 100 L 550 140 L 520 150 L 500 120 Z"
            fill="url(#landGradient)"
            stroke="#a0a0a0"
            strokeWidth="1"
          />
          <text x="530" y="115" textAnchor="middle" fontSize="8" fill="#666">Guiana</text>
          <circle cx="540" cy="100" r="2" fill="#666" />
          <text x="555" y="95" textAnchor="start" fontSize="7" fill="#777">Georgetown</text>

          {/* Suriname */}
          <path
            d="M 560 100 L 590 95 L 600 120 L 585 145 L 560 140 L 550 140 Z"
            fill="url(#landGradient)"
            stroke="#a0a0a0"
            strokeWidth="1"
          />
          <text x="575" y="125" textAnchor="middle" fontSize="7" fill="#666">Suriname</text>

          {/* Guiana Francesa */}
          <path
            d="M 600 120 L 630 110 L 640 130 L 620 155 L 600 150 L 585 145 Z"
            fill="url(#landGradient)"
            stroke="#a0a0a0"
            strokeWidth="1"
          />

          {/* Colômbia */}
          <path
            d="M 200 100 L 280 80 L 280 130 L 320 150 L 320 200 L 280 230 L 240 220 L 200 180 L 180 140 Z"
            fill="url(#landGradient)"
            stroke="#a0a0a0"
            strokeWidth="1"
          />
          <text x="250" y="165" textAnchor="middle" fontSize="10" fill="#666">Colômbia</text>

          {/* Equador */}
          <path
            d="M 140 180 L 200 180 L 200 230 L 160 250 L 130 230 Z"
            fill="url(#landGradient)"
            stroke="#a0a0a0"
            strokeWidth="1"
          />
          <text x="165" y="220" textAnchor="middle" fontSize="9" fill="#666">Equador</text>
          <circle cx="145" cy="195" r="2" fill="#666" />
          <text x="145" y="185" textAnchor="middle" fontSize="8" fill="#666">Quito</text>

          {/* Peru */}
          <path
            d="M 130 230 L 160 250 L 200 230 L 240 260 L 260 320 L 240 400 L 200 450 L 140 420 L 100 350 L 100 280 Z"
            fill="url(#landGradient)"
            stroke="#a0a0a0"
            strokeWidth="1"
          />
          <text x="170" y="340" textAnchor="middle" fontSize="12" fill="#555">Peru</text>
          <circle cx="130" cy="310" r="3" fill="#666" />
          <text x="130" y="295" textAnchor="middle" fontSize="9" fill="#666">Lima</text>

          {/* Bolivia */}
          <path
            d="M 240 400 L 260 320 L 320 340 L 360 380 L 340 460 L 280 480 L 240 450 Z"
            fill="url(#landGradient)"
            stroke="#a0a0a0"
            strokeWidth="1"
          />
          <text x="300" y="410" textAnchor="middle" fontSize="11" fill="#555">Bolivia</text>

          {/* Paraguai */}
          <path
            d="M 340 460 L 400 450 L 420 500 L 400 550 L 340 540 L 320 500 Z"
            fill="url(#landGradient)"
            stroke="#a0a0a0"
            strokeWidth="1"
          />
          <text x="370" y="505" textAnchor="middle" fontSize="9" fill="#666">Paraguai</text>
          <circle cx="385" cy="485" r="2" fill="#666" />
          <text x="385" y="475" textAnchor="middle" fontSize="8" fill="#666">Asunción</text>

          {/* Uruguai */}
          <path
            d="M 420 620 L 460 600 L 480 640 L 460 680 L 420 680 L 400 650 Z"
            fill="url(#landGradient)"
            stroke="#a0a0a0"
            strokeWidth="1"
          />
          <text x="440" y="650" textAnchor="middle" fontSize="8" fill="#666">Uruguai</text>

          {/* Chile */}
          <path
            d="M 200 450 L 240 450 L 280 480 L 280 540 L 260 600 L 240 680 L 220 760 L 200 820 L 180 850 L 160 830 L 170 750 L 180 680 L 190 600 L 200 520 Z"
            fill="url(#landGradient)"
            stroke="#a0a0a0"
            strokeWidth="1"
          />
          <text x="220" y="620" textAnchor="middle" fontSize="11" fill="#555" transform="rotate(-80, 220, 620)">Chile</text>

          {/* Argentina */}
          <path
            d="M 280 540 L 340 540 L 400 550 L 420 620 L 400 650 L 420 680 L 400 750 L 360 820 L 300 850 L 260 820 L 240 760 L 240 680 L 260 600 Z"
            fill="url(#landGradient)"
            stroke="#a0a0a0"
            strokeWidth="1"
          />
          <text x="340" y="700" textAnchor="middle" fontSize="12" fill="#555">Argentina</text>
          <circle cx="400" cy="630" r="3" fill="#666" />
          <text x="400" y="615" textAnchor="middle" fontSize="9" fill="#666">Buenos Aires</text>

          {/* Brasil - Destacado */}
          <path
            d="M 320 150 L 360 160 L 400 150 L 440 160 L 480 150 L 520 150 L 550 140 L 585 145 L 620 155 
               L 650 180 L 670 220 L 680 280 L 670 340 L 660 400 L 640 450 L 600 500 L 560 540 L 520 560 
               L 480 580 L 460 600 L 420 620 L 400 550 L 340 540 L 340 460 L 360 380 L 320 340 L 260 320 
               L 240 260 L 280 230 L 320 200 Z"
            fill="url(#brazilGradient)"
            stroke="#888"
            strokeWidth="1.5"
          />
          <text x="480" y="350" textAnchor="middle" fontSize="28" fontWeight="300" fill="#444" letterSpacing="8">
            BRAZIL
          </text>
        </g>

        {/* Oceano Atlântico */}
        <text x="720" y="420" textAnchor="middle" fontSize="16" fill="#6b9bd1" fontStyle="italic" letterSpacing="2">
          Atlantico
        </text>
        <text x="720" y="445" textAnchor="middle" fontSize="16" fill="#6b9bd1" fontStyle="italic" letterSpacing="2">
          Ocean
        </text>

        {/* Marcadores dos portos */}
        {portos.map((porto) => {
          const isHovered = hoveredPorto === porto.id;
          const color = getStatusColor(porto.status);
          const shortName = getShortName(porto.nome);
          
          return (
            <g
              key={porto.id}
              transform={`translate(${porto.x}, ${porto.y})`}
              onClick={() => onPortoClick(porto.nome)}
              onMouseEnter={() => setHoveredPorto(porto.id)}
              onMouseLeave={() => setHoveredPorto(null)}
              className="cursor-pointer"
            >
              {/* Pulso para status crítico */}
              {porto.status === 'red' && (
                <circle
                  r="18"
                  fill={color}
                  opacity="0.3"
                  className="animate-ping"
                />
              )}
              
              {/* Pin do marcador */}
              <g transform={isHovered ? "scale(1.15)" : "scale(1)"} style={{ transition: 'transform 0.2s' }}>
                {/* Sombra do pin */}
                <ellipse
                  cx="0"
                  cy="22"
                  rx="6"
                  ry="3"
                  fill="rgba(0,0,0,0.2)"
                />
                
                {/* Corpo do pin */}
                <path
                  d={`M 0 -14 
                      C -10 -14, -14 -6, -14 2 
                      C -14 10, -6 18, 0 24 
                      C 6 18, 14 10, 14 2 
                      C 14 -6, 10 -14, 0 -14 Z`}
                  fill={color}
                  stroke="white"
                  strokeWidth="2"
                />
                
                {/* Círculo interno */}
                <circle
                  cy="0"
                  r="6"
                  fill="white"
                />
                
                {/* Ícone do contrato */}
                <text
                  y="4"
                  textAnchor="middle"
                  fontSize="8"
                  fill={color}
                >
                  {porto.takeOrPayCount > 0 ? '🧱' : '🔁'}
                </text>
              </g>

              {/* Label do porto (nome e UF) */}
              <g transform="translate(18, 0)">
                <text
                  y="-2"
                  textAnchor="start"
                  fontSize="13"
                  fontWeight="600"
                  fill="#333"
                  style={{ textShadow: '1px 1px 2px rgba(255,255,255,0.8)' }}
                >
                  {shortName}
                </text>
                <text
                  y="12"
                  textAnchor="start"
                  fontSize="11"
                  fontWeight="500"
                  fill="#666"
                >
                  {porto.uf}
                </text>
              </g>

              {/* Tooltip ao hover */}
              {isHovered && (
                <g transform="translate(0, -55)">
                  <rect
                    x="-65"
                    y="-25"
                    width="130"
                    height="50"
                    rx="6"
                    fill="white"
                    stroke="#e0e0e0"
                    strokeWidth="1"
                    filter="url(#countryShadow)"
                  />
                  <path
                    d="M -6 25 L 0 32 L 6 25 Z"
                    fill="white"
                  />
                  <text
                    y="-8"
                    textAnchor="middle"
                    fontSize="10"
                    fill="#333"
                  >
                    🧱 {porto.takeOrPayCount} Take-or-Pay
                  </text>
                  <text
                    y="8"
                    textAnchor="middle"
                    fontSize="10"
                    fill="#333"
                  >
                    🔁 {porto.movimentacaoCount} Movimentação
                  </text>
                  <rect
                    x="-30"
                    y="14"
                    width="60"
                    height="16"
                    rx="4"
                    fill={color}
                  />
                  <text
                    y="25"
                    textAnchor="middle"
                    fontSize="9"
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

        {/* Bússola */}
        <g transform="translate(750, 60)">
          <circle r="28" fill="white" fillOpacity="0.95" stroke="#ccc" strokeWidth="1" />
          <circle r="22" fill="white" stroke="#ddd" strokeWidth="0.5" />
          
          {/* Marcações cardeais */}
          <line x1="0" y1="-18" x2="0" y2="-12" stroke="#999" strokeWidth="1" />
          <line x1="0" y1="12" x2="0" y2="18" stroke="#999" strokeWidth="1" />
          <line x1="-18" y1="0" x2="-12" y2="0" stroke="#999" strokeWidth="1" />
          <line x1="12" y1="0" x2="18" y2="0" stroke="#999" strokeWidth="1" />
          
          {/* Seta norte (vermelha) */}
          <path d="M 0 -16 L 4 0 L 0 -4 L -4 0 Z" fill="#dc2626" />
          {/* Seta sul */}
          <path d="M 0 16 L 4 0 L 0 4 L -4 0 Z" fill="#374151" />
          
          {/* Letras */}
          <text y="-6" textAnchor="middle" fontSize="8" fontWeight="bold" fill="#dc2626">N</text>
          <text y="12" textAnchor="middle" fontSize="6" fill="#666">S</text>
          <text x="-8" y="2" textAnchor="middle" fontSize="6" fill="#666">O</text>
          <text x="8" y="2" textAnchor="middle" fontSize="6" fill="#666">L</text>
        </g>

        {/* Legenda */}
        <g transform="translate(30, 680)">
          <rect
            x="0"
            y="0"
            width="180"
            height="140"
            rx="8"
            fill="white"
            fillOpacity="0.95"
            stroke="#e0e0e0"
            strokeWidth="1"
          />
          
          <text x="90" y="24" textAnchor="middle" fontSize="13" fontWeight="600" fill="#333">
            Legenda
          </text>
          
          <line x1="15" y1="35" x2="165" y2="35" stroke="#e5e7eb" strokeWidth="1" />
          
          {/* Status */}
          <text x="15" y="55" fontSize="10" fontWeight="500" fill="#666">
            Status:
          </text>
          
          <g transform="translate(15, 65)">
            <circle cx="8" cy="0" r="6" fill="#22c55e" />
            <text x="22" y="4" fontSize="10" fill="#333">Saudável</text>
          </g>
          <g transform="translate(100, 65)">
            <circle cx="8" cy="0" r="6" fill="#eab308" />
            <text x="22" y="4" fontSize="10" fill="#333">Atenção</text>
          </g>
          <g transform="translate(15, 88)">
            <circle cx="8" cy="0" r="6" fill="#ef4444" />
            <text x="22" y="4" fontSize="10" fill="#333">Crítico</text>
          </g>
          
          {/* Tipos de contrato */}
          <text x="15" y="115" fontSize="10" fontWeight="500" fill="#666">
            Contratos:
          </text>
          <text x="15" y="132" fontSize="10" fill="#333">🧱 Take-or-Pay</text>
          <text x="100" y="132" fontSize="10" fill="#333">🔁 Movimentação</text>
        </g>
      </svg>
    </div>
  );
}
