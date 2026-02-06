type TankGaugeProps = {
  label: string;
  value: number;
  maxValue: number;
  unit?: string;
  showPercentage?: boolean;
  size?: 'sm' | 'md' | 'lg';
  colorScheme?: 'utilization' | 'risk' | 'cost';
  subtitle?: string;
};

export default function TankGauge({
  label,
  value,
  maxValue,
  unit = '',
  showPercentage = true,
  size = 'md',
  colorScheme = 'utilization',
  subtitle,
}: TankGaugeProps) {
  const percentage = Math.min(100, Math.max(0, (value / maxValue) * 100));
  
  // Dimensões baseadas no tamanho
  const dimensions = {
    sm: { width: 80, height: 120, tankHeight: 70 },
    md: { width: 100, height: 150, tankHeight: 90 },
    lg: { width: 140, height: 200, tankHeight: 130 },
  };
  
  const { width, height, tankHeight } = dimensions[size];
  const tankWidth = width * 0.7;
  const tankX = (width - tankWidth) / 2;
  const tankY = 25;
  
  // Cores baseadas no esquema e percentual
  const getColor = () => {
    if (colorScheme === 'utilization') {
      // Verde = bom (alto uso), Vermelho = ruim (baixo uso)
      if (percentage >= 80) return { fill: '#22c55e', gradient: ['#22c55e', '#16a34a'] };
      if (percentage >= 60) return { fill: '#eab308', gradient: ['#eab308', '#ca8a04'] };
      return { fill: '#ef4444', gradient: ['#ef4444', '#dc2626'] };
    }
    if (colorScheme === 'risk') {
      // Vermelho = ruim (alto risco), Verde = bom (baixo risco)
      if (percentage >= 90) return { fill: '#ef4444', gradient: ['#ef4444', '#dc2626'] };
      if (percentage >= 75) return { fill: '#eab308', gradient: ['#eab308', '#ca8a04'] };
      return { fill: '#22c55e', gradient: ['#22c55e', '#16a34a'] };
    }
    // cost - neutro
    return { fill: '#3b82f6', gradient: ['#3b82f6', '#2563eb'] };
  };
  
  const colors = getColor();
  const fillHeight = (tankHeight * percentage) / 100;
  const fillY = tankY + tankHeight - fillHeight;
  
  // ID único para gradientes
  const gradientId = `tank-gradient-${label.replace(/\s/g, '-')}-${Math.random().toString(36).substr(2, 9)}`;
  const highlightId = `tank-highlight-${label.replace(/\s/g, '-')}-${Math.random().toString(36).substr(2, 9)}`;

  const formatValue = (val: number) => {
    if (val >= 1000000) return `${(val / 1000000).toFixed(1)}M`;
    if (val >= 1000) return `${(val / 1000).toFixed(0)}k`;
    return val.toFixed(0);
  };

  return (
    <div className="flex flex-col items-center">
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <defs>
          {/* Gradiente do líquido */}
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={colors.gradient[0]} stopOpacity="0.9" />
            <stop offset="50%" stopColor={colors.gradient[1]} stopOpacity="1" />
            <stop offset="100%" stopColor={colors.gradient[0]} stopOpacity="0.9" />
          </linearGradient>
          
          {/* Highlight do tanque */}
          <linearGradient id={highlightId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="white" stopOpacity="0.1" />
            <stop offset="30%" stopColor="white" stopOpacity="0.3" />
            <stop offset="50%" stopColor="white" stopOpacity="0.1" />
            <stop offset="100%" stopColor="black" stopOpacity="0.1" />
          </linearGradient>
          
          {/* Clip path para o líquido */}
          <clipPath id={`tank-clip-${gradientId}`}>
            <rect
              x={tankX + 2}
              y={tankY + 2}
              width={tankWidth - 4}
              height={tankHeight - 4}
              rx="4"
            />
          </clipPath>
        </defs>

        {/* Sombra do tanque */}
        <ellipse
          cx={width / 2}
          cy={tankY + tankHeight + 8}
          rx={tankWidth / 2 - 5}
          ry="4"
          fill="black"
          opacity="0.15"
        />

        {/* Corpo do tanque - fundo */}
        <rect
          x={tankX}
          y={tankY}
          width={tankWidth}
          height={tankHeight}
          rx="6"
          fill="hsl(var(--muted))"
          stroke="hsl(var(--border))"
          strokeWidth="2"
        />

        {/* Líquido */}
        <g clipPath={`url(#tank-clip-${gradientId})`}>
          {/* Líquido principal */}
          <rect
            x={tankX + 2}
            y={fillY}
            width={tankWidth - 4}
            height={fillHeight}
            fill={`url(#${gradientId})`}
          />
          
          {/* Ondulação no topo do líquido */}
          {percentage > 5 && percentage < 95 && (
            <path
              d={`M ${tankX + 2} ${fillY + 3} 
                  Q ${tankX + tankWidth * 0.25} ${fillY - 2}, ${tankX + tankWidth * 0.5} ${fillY + 3}
                  Q ${tankX + tankWidth * 0.75} ${fillY + 8}, ${tankX + tankWidth - 2} ${fillY + 3}
                  L ${tankX + tankWidth - 2} ${fillY + 10}
                  L ${tankX + 2} ${fillY + 10} Z`}
              fill={colors.gradient[0]}
              opacity="0.7"
            />
          )}
        </g>

        {/* Highlight do tanque (efeito 3D) */}
        <rect
          x={tankX}
          y={tankY}
          width={tankWidth}
          height={tankHeight}
          rx="6"
          fill={`url(#${highlightId})`}
          pointerEvents="none"
        />

        {/* Borda do tanque */}
        <rect
          x={tankX}
          y={tankY}
          width={tankWidth}
          height={tankHeight}
          rx="6"
          fill="none"
          stroke="hsl(var(--border))"
          strokeWidth="2"
        />

        {/* Tampa superior do tanque */}
        <rect
          x={tankX + tankWidth * 0.2}
          y={tankY - 8}
          width={tankWidth * 0.6}
          height="12"
          rx="3"
          fill="hsl(var(--muted))"
          stroke="hsl(var(--border))"
          strokeWidth="1.5"
        />
        
        {/* Válvula no topo */}
        <circle
          cx={width / 2}
          cy={tankY - 2}
          r="4"
          fill="hsl(var(--muted-foreground))"
          stroke="hsl(var(--border))"
          strokeWidth="1"
        />

        {/* Marcações de nível */}
        {[25, 50, 75].map((level) => (
          <g key={level}>
            <line
              x1={tankX - 3}
              y1={tankY + tankHeight - (tankHeight * level) / 100}
              x2={tankX + 3}
              y2={tankY + tankHeight - (tankHeight * level) / 100}
              stroke="hsl(var(--muted-foreground))"
              strokeWidth="1"
              opacity="0.5"
            />
            <text
              x={tankX - 8}
              y={tankY + tankHeight - (tankHeight * level) / 100 + 3}
              textAnchor="end"
              className="fill-muted-foreground"
              fontSize="8"
            >
              {level}%
            </text>
          </g>
        ))}

        {/* Valor no centro do tanque */}
        <text
          x={width / 2}
          y={tankY + tankHeight / 2}
          textAnchor="middle"
          dominantBaseline="middle"
          className="fill-foreground font-bold"
          fontSize={size === 'lg' ? '18' : size === 'md' ? '14' : '11'}
        >
          {showPercentage ? `${percentage.toFixed(0)}%` : formatValue(value)}
        </text>
        
        {/* Unidade abaixo do valor */}
        {unit && !showPercentage && (
          <text
            x={width / 2}
            y={tankY + tankHeight / 2 + 14}
            textAnchor="middle"
            className="fill-muted-foreground"
            fontSize="9"
          >
            {unit}
          </text>
        )}

        {/* Label abaixo do tanque */}
        <text
          x={width / 2}
          y={tankY + tankHeight + 22}
          textAnchor="middle"
          className="fill-foreground font-medium"
          fontSize={size === 'lg' ? '12' : '10'}
        >
          {label}
        </text>
        
        {/* Subtitle */}
        {subtitle && (
          <text
            x={width / 2}
            y={tankY + tankHeight + 36}
            textAnchor="middle"
            className="fill-muted-foreground"
            fontSize="9"
          >
            {subtitle}
          </text>
        )}
      </svg>
    </div>
  );
}

// Componente para grupo de tanques
type TankGroupProps = {
  tanks: Array<{
    label: string;
    value: number;
    maxValue: number;
    unit?: string;
    colorScheme?: 'utilization' | 'risk' | 'cost';
    subtitle?: string;
  }>;
  title?: string;
  size?: 'sm' | 'md' | 'lg';
};

export function TankGroup({ tanks, title, size = 'md' }: TankGroupProps) {
  return (
    <div className="flex flex-col items-center gap-4">
      {title && (
        <h3 className="text-sm font-semibold text-muted-foreground">{title}</h3>
      )}
      <div className="flex flex-wrap justify-center gap-4">
        {tanks.map((tank, index) => (
          <TankGauge
            key={index}
            label={tank.label}
            value={tank.value}
            maxValue={tank.maxValue}
            unit={tank.unit}
            colorScheme={tank.colorScheme}
            subtitle={tank.subtitle}
            size={size}
          />
        ))}
      </div>
    </div>
  );
}
